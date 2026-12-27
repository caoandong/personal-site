import { assembly } from './three/assembly'
import { buildKit, dropKit, loadFile, type Kit } from './three/kit'
import { buildLab } from './three/lab'
import { makeStage, type Area, type Stage } from './three/stage'
import type { Story } from './three/story'
import { tour, type Extras } from './three/tour'

/** Drives the two pictures of the page: the text that stands beside a picture decides what it shows. */
export interface Player {
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

/** one place on the page where the device is shown */
interface Theatre {
  readonly section: HTMLElement
  stage?: Stage
  kits: readonly Kit[]
  story?: Story
  /** scroll positions at which q is 0, 1, 2, ... */
  knots: readonly number[]
  q: number
}

const need = <T extends Element>(selector: string, root: ParentNode): T => {
  const found = root.querySelector<T>(selector)
  if (!found) throw new Error(`${selector} is missing`)
  return found
}

const px = (length: string): number => Number.parseFloat(length)

const idle = (): Promise<void> =>
  new Promise((done) =>
    'requestIdleCallback' in window
      ? requestIdleCallback(() => done(), { timeout: 600 })
      : setTimeout(done, 80)
  )

const beatsOf = (section: HTMLElement): readonly HTMLElement[] => [
  ...section.querySelectorAll<HTMLElement>('[data-beat]'),
]

/** A scene plays from when its text reaches its place until it is pushed away, and turns into the next one while the texts change.
 *  A long text goes on moving until its end can be read. The scene does not wait for that */
const knotsOf = (section: HTMLElement): readonly number[] =>
  beatsOf(section).flatMap((beat) => {
    const text = need<HTMLElement>(':scope > *', beat)
    const box = beat.getBoundingClientRect()
    const { paddingBottom, scrollMarginTop } = getComputedStyle(beat)
    const top = box.top + scrollY
    const start = Math.max(0, top - px(scrollMarginTop) + 0.04 * innerHeight)
    const end =
      top -
      px(getComputedStyle(text).top) +
      box.height -
      text.offsetHeight -
      px(paddingBottom)
    return [start, Math.max(start + 1, end)]
  })

/** A jump across the page does not play all that lies between. The picture only comes in from one scene away */
const near = (q: number, goal: number): number =>
  Math.abs(goal - q) > 3 ? goal - Math.sign(goal - q) : q

export const play = (
  tourSection: HTMLElement,
  buildSection: HTMLElement
): Player => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = matchMedia('(min-width: 900px)')
  const over = new AbortController()

  const first: Theatre = { section: tourSection, kits: [], knots: [], q: 0 }
  const second: Theatre = { section: buildSection, kits: [], knots: [], q: 0 }
  const theatres = [first, second] as const
  const extras: Extras = {}
  let dark = false
  let frame = 0
  let before = 0

  const wake = (): void => {
    if (!over.signal.aborted) frame ||= requestAnimationFrame(tick)
  }

  const wanted = ({ knots }: Theatre): number => {
    const after = knots.findIndex((knot) => knot > scrollY)
    if (after === 0) return 0
    const q =
      after < 0
        ? knots.length - 1
        : after -
          1 +
          (scrollY - knots[after - 1]) / (knots[after] - knots[after - 1])
    return calm ? 2 * Math.floor((q + 0.5) / 2) + 1 : q
  }

  const tick = (now: number): void => {
    frame = 0
    const passed = Math.min(100, now - before)
    before = now
    let again = false
    for (const theatre of theatres) {
      const { section, stage, story } = theatre
      if (!stage || !story) continue
      const box = section.getBoundingClientRect()
      const goal = wanted(theatre)
      if (box.bottom < 0 || box.top > innerHeight) {
        theatre.q = goal
        continue
      }
      const last = near(theatre.q, goal)
      const rest = goal - last
      theatre.q =
        calm || Math.abs(rest) < 0.0008
          ? goal
          : last + rest * (1 - Math.exp(-passed / 110))
      stage.relax(Math.min(1, Math.abs(theatre.q - last) * 3))
      const live = story.show(theatre.q, now / 1000)
      stage.draw()
      again ||= live || theatre.q !== goal
    }
    if (again) wake()
  }

  /** the picture fills the room beside the text. The still picture has the same place in the style sheet */
  const room = (section: HTMLElement): Area => {
    if (!wide.matches)
      return { left: 0.06, right: 0.94, top: 0.04, bottom: 0.96 }
    const edge = px(getComputedStyle(need('[data-story]', section)).paddingLeft)
    const text = px(getComputedStyle(need('[data-beat] > *', section)).maxWidth)
    return {
      left: (edge + text + 40) / innerWidth,
      right: 1 - edge / innerWidth,
      top: 0.14,
      bottom: 0.88,
    }
  }

  const layOut = (): void => {
    for (const { section } of theatres)
      for (const beat of beatsOf(section))
        beat.style.setProperty(
          '--tall',
          `${need<HTMLElement>(':scope > *', beat).offsetHeight}px`
        )
    for (const theatre of theatres) {
      theatre.stage?.frame(room(theatre.section))
      theatre.stage?.resize()
      theatre.knots = knotsOf(theatre.section)
    }
    wake()
  }

  const load = async (): Promise<void> => {
    const device = (await loadFile('device')).scene.children
    for (const theatre of theatres) {
      if (over.signal.aborted) return
      const picture = need<HTMLElement>('[data-view]', theatre.section)
      const stage = makeStage(picture, wake)
      const kit = buildKit(device)
      stage.night(dark)
      kit.night(dark)
      stage.holder.add(kit.root)
      theatre.stage = stage
      theatre.kits = [kit]
      theatre.story =
        theatre === first
          ? tour(kit, stage, extras, calm)
          : assembly(kit, stage)
      picture.dataset.ready = ''
      layOut()
      await idle()
    }
    const [lab, strap] = await Promise.all([loadFile('lab'), loadFile('strap')])
    const { stage, kits } = first
    if (over.signal.aborted || !stage) return
    const straps = buildKit(strap.scene.children)
    straps.night(dark)
    extras.straps = straps
    extras.lab = buildLab(lab, stage.renderer)
    extras.lab.night(dark)
    first.kits = [...kits, straps]
    stage.holder.add(straps.root, extras.lab.outside)
    wake()
  }

  const { signal } = over
  addEventListener('scroll', wake, { passive: true, signal })
  addEventListener('resize', layOut, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
  const size = new ResizeObserver(layOut)
  size.observe(document.body)
  layOut()
  load().catch(console.error)

  return {
    night: (on) => {
      dark = on
      extras.lab?.night(on)
      for (const { kits, stage } of theatres) {
        for (const kit of kits) kit.night(on)
        stage?.night(on)
      }
      wake()
    },
    stop: () => {
      over.abort()
      cancelAnimationFrame(frame)
      size.disconnect()
      extras.lab?.stop()
      for (const { kits, stage, section } of theatres) {
        for (const kit of kits) dropKit(kit)
        stage?.stop()
        delete need<HTMLElement>('[data-view]', section).dataset.ready
      }
    },
  }
}
