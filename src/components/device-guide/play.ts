import { areaOf, follow, knotsOf, sceneAt, type Area } from './beats'

/** One 3D picture of a page */
export interface Show {
  /** draws what belongs to q (see beats.ts). True: the picture keeps moving on its own */
  readonly draw: (q: number, seconds: number) => boolean
  /** the part of the picture that the model may fill. Comes again whenever the window changes its size */
  readonly fit: (area: Area) => void
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

/** Makes the picture in `place`. wake: to be called when it has to be drawn again although the page stands still, for example while a hand turns it */
export type Open = (
  place: HTMLElement,
  wake: () => void
) => Show | Promise<Show>

export interface Player {
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

interface Theatre {
  readonly section: HTMLElement
  readonly place: HTMLElement
  readonly open: Open
  show?: Show
  /** scroll positions at which q is 0, 1, 2, ... */
  knots: readonly number[]
  q: number
}

/** until the browser has nothing better to do */
export const idle = (): Promise<void> =>
  new Promise((done) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => done(), { timeout: 600 })
      : setTimeout(done, 80)
  )

/** Runs the pictures of a page: the text that stands beside a picture decides what it shows.
 *  `shows` has an entry for every Stage of the page, by its name */
export const play = (
  page: HTMLElement,
  shows: Readonly<Partial<Record<string, Open>>>
): Player => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const over = new AbortController()
  const { signal } = over
  const theatres = [
    ...page.querySelectorAll<HTMLElement>('[data-stage]'),
  ].flatMap((section): Theatre[] => {
    const place = section.querySelector<HTMLElement>('[data-view]')
    const open = shows[section.dataset.stage ?? '']
    return place && open ? [{ section, place, open, knots: [], q: 0 }] : []
  })
  let dark = false
  let frame = 0
  let before = 0

  const wake = (): void => {
    if (!signal.aborted) frame ||= requestAnimationFrame(tick)
  }

  const tick = (now: number): void => {
    frame = 0
    const passed = Math.min(100, now - before)
    before = now
    let again = false
    for (const theatre of theatres) {
      const { section, show, knots } = theatre
      if (!show || !knots.length) continue
      const goal = sceneAt(knots, calm)
      const box = section.getBoundingClientRect()
      if (!box.height || box.bottom < 0 || box.top > innerHeight) {
        theatre.q = goal
        continue
      }
      theatre.q = calm ? goal : follow(theatre.q, goal, passed)
      const live = show.draw(theatre.q, now / 1000)
      again ||= live || theatre.q !== goal
    }
    if (again) wake()
  }

  const layOut = (): void => {
    for (const theatre of theatres) {
      theatre.knots = knotsOf(theatre.section)
      theatre.show?.fit(areaOf(theatre.section))
    }
    wake()
  }

  const openAll = async (): Promise<void> => {
    for (const theatre of theatres) {
      const show = await theatre.open(theatre.place, wake)
      if (signal.aborted) return show.stop()
      show.night(dark)
      theatre.show = show
      layOut()
      theatre.place.dataset.ready = ''
      await idle()
      if (signal.aborted) return
    }
  }

  addEventListener('scroll', wake, { passive: true, signal })
  addEventListener('resize', layOut, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
  const size = new ResizeObserver(layOut)
  size.observe(document.body)
  layOut()
  openAll().catch(console.error)

  return {
    night: (on) => {
      dark = on
      for (const { show } of theatres) show?.night(on)
      wake()
    },
    stop: () => {
      over.abort()
      cancelAnimationFrame(frame)
      size.disconnect()
      for (const { place, show } of theatres) {
        show?.stop()
        delete place.dataset.ready
      }
    },
  }
}
