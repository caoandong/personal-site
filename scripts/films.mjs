// Gets the films of an essay ready for the web.
//
//   node scripts/films.mjs encode <essay> <folder> [film...]   make all films, or only those named
//   node scripts/films.mjs upload <essay>                      send Cloudflare what it lacks
//
// <folder> holds one original per film, as good as you have it, and a films.json such as
//
//   { "trial-01": { "start": 4.2 }, "recovery-film": { "start": 5.2, "every": 4 } }
//
// `start` is the second at which the film begins to play, and its poster shows that moment. The
// film is a loop, so the file begins right there and ends with what came before: it can play from
// its first bytes. `every` is for films that readers drag through, which find their place faster
// with a full picture every so many frames. `long` is for films of a minute or more. They run at
// four times their speed, so each second of them has to arrive in a quarter of one, and they take
// stronger compression. `poster` is false for films that only ever appear on top of another.
//
// src/components/<essay>/films.json lists what was made. Its `from` is the address of the films.
//
// Needs ffmpeg, cwebp and wrangler. A Cloudflare login that reaches several accounts also needs
// CLOUDFLARE_ACCOUNT_ID.

import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { promisify } from 'node:util'

const BUCKET = 'antoniocao-media'

/** Phones and ordinary screens get the small film, sharp screens the large one. */
const SMALL = 848
const LARGE = 1696

/**
 * AV1 looks the same in two thirds of the bytes. H.264 is for browsers that cannot play it, mostly
 * on iPhones before the 15 Pro, and looks back at few pictures so that old phones can keep up.
 *
 * Both carry the sRGB tag. Without it browsers shift the colours a little, and the paper of a
 * drawing no longer matches the page.
 */
const CODECS = {
  av1: (crf) =>
    words`-c:v libsvtav1 -preset 3 -crf ${crf.av1} -svtav1-params tune=0
      -bsf:v av1_metadata=color_primaries=1:transfer_characteristics=13:matrix_coefficients=1:color_range=tv`,
  h264: (crf) =>
    words`-c:v libx264 -preset slower -refs 4 -crf ${crf.h264}
      -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=13:matrix_coefficients=1:video_full_range_flag=0`,
}
const TAGS = words`-color_primaries bt709 -color_trc iec61966-2-1 -colorspace bt709 -color_range tv`

/** How strongly to compress. Drawings are flat, so they can take more of it than footage. */
const FOOTAGE = { av1: 24, h264: 20 }
const DRAWING = { av1: 36, h264: 22 }
const LONG = { av1: 40, h264: 27 }

const [command, essay, folder, ...only] = process.argv.slice(2)
const out = `.films/${essay}`
const posters = `public/writing/${essay}/figures`
const list = `src/components/${essay}/films.json`

async function encode() {
  const wanted = Object.entries(await readJson(`${folder}/films.json`)).filter(
    ([name]) => only.length === 0 || only.includes(name)
  )
  const originals = await readdir(folder)
  const { from, films } = await readJson(list)
  for (const made of [out, posters]) await mkdir(made, { recursive: true })

  const jobs = []
  for (const [name, { start, every, long, poster }] of wanted) {
    const file = originals.find((other) => path.parse(other).name === name)
    if (!file) throw new Error(`No original for ${name} in ${folder}`)
    const original = `${folder}/${file}`
    const { width, fps } = await measure(original)
    const first = Math.floor(start * fps + 0.01)
    if (poster !== false) jobs.push(() => makePoster(name, original, first))
    const crf = long ? LONG : /-(light|dark)$/.test(name) ? DRAWING : FOOTAGE
    const widest = Math.min(width, LARGE)
    const sizes = widest > SMALL * 1.25 ? [SMALL, widest] : [widest]
    const files = sizes.map((size) => ({ width: size }))
    films[name] = { begins: round(first / fps), files }
    for (const file of files)
      for (const codec of Object.keys(CODECS))
        jobs.push(async () => {
          const cut = { width: file.width, fps, first, every, crf }
          file[codec] = await encodeOne(name, original, codec, cut)
        })
  }
  await inParallel(4, jobs)

  const sorted = Object.fromEntries(
    Object.entries(films).sort(([a], [b]) => a.localeCompare(b))
  )
  await writeFile(list, `${JSON.stringify({ from, films: sorted }, null, 2)}\n`)
}

async function encodeOne(name, original, codec, cut) {
  const { width, fps, first, every, crf } = cut
  const draft = `${out}/${name}-${width}-${codec}.draft.mp4`
  const order = `split[a][b];[a]trim=start_frame=${first}[from];[b]trim=end_frame=${first}[to];[from][to]concat,setpts=N/${fps}/TB`
  const picture = `scale=${width}:-2:flags=lanczos+accurate_rnd+full_chroma_int:out_color_matrix=bt709:out_range=tv,format=yuv420p`
  // Full pictures cost the most, so there is one at the start and then one every five seconds.
  await run`ffmpeg -v error -y -i ${original} -an -filter_complex ${`${order},${picture}`} -r ${fps} -g ${every ?? Math.round(5 * fps)}
    ${CODECS[codec](crf)} ${TAGS} -movflags +faststart ${draft}`
  // Named after its content, a film can stay in every cache for good. A new cut gets a new name.
  const hash = createHash('sha256').update(await readFile(draft))
  const file = `${name}-${width}-${hash.digest('hex').slice(0, 8)}.mp4`
  await rename(draft, `${out}/${file}`)
  return file
}

async function makePoster(name, original, first) {
  const picture = `${out}/${name}.png`
  await run`ffmpeg -v error -y -i ${original} -vf ${`select=eq(n\\,${first})`} -frames:v 1 ${picture}`
  await run`cwebp -quiet -q 88 -sharp_yuv -m 6 ${picture} -o ${`${posters}/${name}.webp`}`
}

async function measure(original) {
  const found =
    await run`ffprobe -v error -select_streams v:0 -show_entries stream=width,r_frame_rate -of json ${original}`
  const [{ width, r_frame_rate }] = JSON.parse(found).streams
  const [frames, seconds] = r_frame_rate.split('/')
  return { width: width - (width % 2), fps: frames / seconds }
}

async function upload() {
  const { from, films } = await readJson(list)
  const names = Object.values(films).flatMap(({ files }) =>
    files.flatMap(({ av1, h264 }) => [av1, h264])
  )
  const jobs = names.map((file) => async () => {
    if ((await fetch(`${from}/${file}`, { method: 'HEAD' })).ok) return
    await run`wrangler r2 object put ${`${BUCKET}/${essay}/${file}`} --remote --file ${`${out}/${file}`}
      --content-type video/mp4 --cache-control ${'public, max-age=31536000, immutable'}`
    console.log(`sent ${file}`)
  })
  await inParallel(6, jobs)
}

async function inParallel(workers, jobs) {
  const queue = jobs.values()
  const work = async () => {
    for (const job of queue) await job()
  }
  await Promise.all(Array.from({ length: workers }, work))
}

function round(seconds) {
  return Math.round(seconds * 1000) / 1000
}

async function readJson(file) {
  return JSON.parse(await readFile(file, 'utf8'))
}

/** Splits the text at spaces. A value stays whole, and a list counts as many words. */
function words(texts, ...values) {
  return texts.flatMap((text, i) => [
    ...text.split(/\s+/).filter(Boolean),
    ...(i < values.length ? [values[i]].flat().map(String) : []),
  ])
}

async function run(texts, ...values) {
  const [tool, ...args] = words(texts, ...values)
  const { stdout } = await promisify(execFile)(tool, args)
  return stdout
}

if (command === 'encode' && folder) await encode()
else if (command === 'upload' && essay) await upload()
else {
  console.error('How to use it is at the top of scripts/films.mjs.')
  process.exit(1)
}
