import FILMS from './films.json'

/** What scripts/films.mjs wrote down about a film. */
interface Film {
  begins: number
  /** Films that were small to begin with come in H.264 alone. */
  files: { width: number; av1?: string; h264: string }[]
}

export interface FilmFile {
  src: string
  /** Plays everywhere, in case the browser refuses `src` after all. */
  spare: string
  /** The second of the original at which the file begins. It ends with what came before. */
  begins: number
}

/** The films live apart from the site, so that the site stays small. */
export const FILMS_FROM = FILMS.from

const films: Record<string, Film> = FILMS.films

/** The smallest file that still looks sharp in this box, in the lightest format the browser plays. */
export async function fileFor(
  video: HTMLVideoElement,
  name: string
): Promise<FilmFile> {
  const { begins, files } = films[name]
  // More than two pixels to a point cannot be told apart in a moving picture.
  const pixels = video.clientWidth * Math.min(devicePixelRatio, 2)
  const sharp = files.find(({ width }) => width >= pixels * 0.95)
  const file = onSlowNetwork() ? files[0] : (sharp ?? files[files.length - 1])
  const spare = `${FILMS_FROM}/${file.h264}`
  const light = file.av1 && (await playsAv1())
  return { src: light ? `${FILMS_FROM}/${file.av1}` : spare, spare, begins }
}

let answer: Promise<boolean> | undefined

function playsAv1() {
  return (answer ??= askForAv1())
}

/** Asks about the largest film. `canPlayType` won't do: Safari says yes and then refuses the file. */
async function askForAv1() {
  try {
    const { supported, smooth } =
      await navigator.mediaCapabilities.decodingInfo({
        type: 'file',
        video: {
          contentType: 'video/mp4; codecs="av01.0.08M.08"',
          width: 1696,
          height: 860,
          bitrate: 1_500_000,
          framerate: 30,
        },
      })
    return supported && smooth
  } catch {
    return false
  }
}

interface Connection {
  saveData?: boolean
  effectiveType?: string
}

/** Only Chrome and its relatives say. */
function connection(): Connection {
  return (navigator as Navigator & { connection?: Connection }).connection ?? {}
}

function onSlowNetwork() {
  return /2g|3g/.test(connection().effectiveType ?? '')
}

export function savesData() {
  return connection().saveData === true
}
