import { savesData, type FilmFile } from './files'

interface Film {
  video: HTMLVideoElement
  /** Films that name the same clock run frame for frame. The first of them leads. */
  clock: string
  /** Too long to load ahead. While it is off screen it gets no more than its first picture. */
  long: boolean
  src: string
  spare: string
  /** The second of the original at which the file begins. It ends with what came before. */
  begins: number
  /** Where to start, in seconds of the file. */
  start: number
  near: boolean
  seen: boolean
  /** Where to go once the browser has found the place it is looking for. */
  next: (() => number) | null
}

/** Drift, in seconds, at which a film jumps to its leader, starts to catch up, and is in step. */
const JUMP = 0.3
const DRIFT = 0.03
const IN_STEP = 0.01

/** Every figure with films on the page. They share the reader's connection. */
const players = new Set<Player>()

/**
 * Plays the films of one figure.
 *
 * A film downloads shortly before it scrolls into view, but only once the films on screen have what
 * they need. It plays while any film of its figure is on screen, and stays paused once the reader
 * has paused it. Readers who ask for less motion or less data start with the posters. Far off
 * screen a film lets go of its file, because a phone can only keep a handful of them open.
 */
export class Player {
  /** Whether the reader wants the figure to move. The play button shows this. */
  on: boolean
  private films: Film[] = []
  /** Whether films may download. Settled when the first film arrives, then up to the reader. */
  private live?: boolean
  private moving = false
  private held = false
  private speed = 1
  private frame = 0
  private switches = new Set<() => void>()
  private clocks = new Set<(time: number) => void>()

  /** A figure that does not play by itself is moved only by `seek`. */
  constructor(autoplay = true) {
    this.on = autoplay
  }

  add(video: HTMLVideoElement, clock: string, long: boolean) {
    if (this.live === undefined) {
      this.live = !wantsStill()
      if (!this.live && this.on) this.turn(false)
    }
    const film: Film = {
      video,
      clock,
      long,
      src: '',
      spare: '',
      begins: 0,
      start: 0,
      near: false,
      seen: false,
      next: null,
    }
    this.films.push(film)
    players.add(this)
    video.muted = true
    const events = new AbortController()
    const on = (type: string, listener: () => void) =>
      video.addEventListener(type, listener, { signal: events.signal })
    on('loadedmetadata', () => {
      video.playbackRate = this.speed
      const { video: lead } = this.leader(film)
      if (video === lead || lead.readyState === 0) this.show(film, film.start)
      else {
        // The leader plays on while the browser finds its place, so look for it twice.
        this.show(film, lead.currentTime)
        film.next = () => lead.currentTime
      }
      // Once asked to play, Chrome loads all of a film.
      if (!this.moving && (film.seen || !film.long)) this.prime(film)
    })
    on('seeked', () => {
      if (film.next) this.show(film, film.next())
      else video.style.opacity = '1'
    })
    on('canplaythrough', refresh)
    on('error', () => {
      film.src = film.spare
      refresh()
    })
    const unwatch = [
      watch(video, '150%', (inside) => {
        film.near = inside
        refresh()
      }),
      watch(video, '0%', (inside) => {
        film.seen = inside
        refresh()
      }),
    ]
    return () => {
      events.abort()
      unwatch.forEach((stop) => stop())
      this.films = this.films.filter((other) => other !== film)
      if (this.films.length === 0) players.delete(this)
      this.update()
    }
  }

  /** Puts a file in a film, to start at the second `at` of the original. */
  load(video: HTMLVideoElement, file: FilmFile, at: number) {
    const film = this.films.find((other) => other.video === video)
    if (!film) return
    if (!film.src) film.start = Math.max(0, at - file.begins)
    Object.assign(film, file)
    refresh()
  }

  toggle = () => {
    this.live = true
    this.turn(!this.on)
  }

  /** Lets films load for a reader who wanted stillness but then asked to see something. */
  wake() {
    this.live = true
    refresh()
  }

  /** Pauses while the reader is dragging, without changing what the play button says. */
  hold(held: boolean) {
    this.held = held
    this.update()
  }

  setSpeed(speed: number) {
    this.speed = speed
    for (const { video } of this.films) video.playbackRate = speed
  }

  /** Moves every film on the leading clock to the same second of the original. */
  seek(time: number) {
    this.live = true
    this.update()
    for (const film of this.films)
      if (film.clock === this.films[0].clock)
        this.show(film, time - film.begins)
    this.tell(time)
  }

  onSwitch = (listener: () => void) => {
    this.switches.add(listener)
    return () => {
      this.switches.delete(listener)
    }
  }

  /** Calls back with the leading film's time in the original, on every frame while it moves. */
  onTime(listener: (time: number) => void) {
    this.clocks.add(listener)
    return () => {
      this.clocks.delete(listener)
    }
  }

  private turn(on: boolean) {
    this.on = on
    this.update()
    for (const listener of this.switches) listener()
  }

  /** Whether a film on screen is still short of what it needs to play through. */
  get waiting() {
    return this.films.some(
      ({ seen, video }) =>
        seen &&
        video.hasAttribute('src') &&
        video.readyState < 4 &&
        !video.error
    )
  }

  update() {
    this.moving = this.on && !this.held && this.films.some((film) => film.seen)
    for (const film of this.films) {
      // Chrome stops a download at once when a paused film is to keep only its metadata.
      const preload = film.long && !film.seen ? 'metadata' : 'auto'
      if (film.video.preload !== preload) film.video.preload = preload
      if (!film.near) this.close(film)
      else if (film.seen) this.open(film)
      if (!this.moving) this.rest(film)
      else if (film.video.hasAttribute('src') && film.video.paused)
        film.video.play().catch((error: DOMException) => {
          // A phone saving power refuses films that start by themselves.
          if (error.name === 'NotAllowedError') this.turn(false)
        })
    }
    cancelAnimationFrame(this.frame)
    if (this.moving) this.frame = requestAnimationFrame(this.tick)
  }

  /** Opens the films that are about to scroll into view. */
  prepare() {
    for (const film of this.films) if (film.near) this.open(film)
    this.update()
  }

  private tick = () => {
    this.frame = requestAnimationFrame(this.tick)
    for (const film of this.films)
      follow(film.video, this.leader(film).video, this.speed)
    const { video, begins } = this.films[0]
    if (video.readyState < 2 || video.seeking) return
    const time = begins + video.currentTime
    this.tell(time < video.duration ? time : time - video.duration)
  }

  private tell(time: number) {
    for (const listener of this.clocks) listener(time)
  }

  private leader(film: Film) {
    return this.films.find((other) => other.clock === film.clock) ?? film
  }

  private open(film: Film) {
    const { video, src } = film
    if (!this.live || !src || video.getAttribute('src') === src) return
    if (video.readyState > 0) film.start = video.currentTime
    video.style.opacity = '0'
    video.src = src
  }

  private close(film: Film) {
    const { video } = film
    if (!video.hasAttribute('src')) return
    film.start = film.begins ? 0 : video.currentTime
    video.style.opacity = '0'
    video.removeAttribute('src')
    video.load()
  }

  /** A phone fetches the frames of a paused film only once it has been asked to play. */
  private prime(film: Film) {
    film.video.play().then(
      () => {
        if (this.moving) return
        film.video.pause()
        this.show(film, film.start)
      },
      () => {}
    )
  }

  /** Pauses a film on the very frame its leader stopped at. */
  private rest(film: Film) {
    const { video } = film
    const { video: lead } = this.leader(film)
    video.pause()
    if (video === lead || lead.readyState === 0 || lead.seeking) return
    if (Math.abs(video.currentTime - lead.currentTime) > 0.001)
      this.show(film, lead.currentTime)
  }

  /** Finds a second of the file. What came before its beginning stands at its end. */
  private show(film: Film, time: number) {
    const { video } = film
    film.start = time
    film.next = null
    if (video.readyState === 0) return
    if (video.seeking) film.next = () => time
    // The sum can come out a hair short of the picture meant, so aim just past its beginning.
    else video.currentTime = time < 0 ? time + video.duration + 0.001 : time
  }
}

let frame = 0

/** Films on screen load first. The next ones wait until those have enough to play through. */
function refresh() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(() => {
    for (const player of players) player.update()
    if ([...players].some((player) => player.waiting)) return
    for (const player of players) player.prepare()
  })
}

/** Keeps a film in step with its leader by playing it a little faster or slower. */
function follow(film: HTMLVideoElement, lead: HTMLVideoElement, speed: number) {
  if (film === lead || film.seeking || lead.seeking) return
  if (film.readyState < 2 || lead.readyState < 2) return
  let late = lead.currentTime - film.currentTime
  late -= Math.round(late / lead.duration) * lead.duration // one has looped, the other is about to
  if (Math.abs(late) > JUMP) film.currentTime = lead.currentTime
  else if (Math.abs(late) > DRIFT) {
    const rate = speed * (1 + late)
    // Changing the rate on every frame makes some browsers stutter.
    if (Math.abs(rate - film.playbackRate) > 0.02) film.playbackRate = rate
  } else if (Math.abs(late) < IN_STEP && film.playbackRate !== speed)
    film.playbackRate = speed
}

function watch(
  element: Element,
  margin: string,
  tell: (inside: boolean) => void
) {
  const observer = new IntersectionObserver(
    (entries) => tell(entries[entries.length - 1].isIntersecting),
    { rootMargin: `${margin} 0px` }
  )
  observer.observe(element)
  return () => observer.disconnect()
}

export function wantsStill() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches || savesData()
}
