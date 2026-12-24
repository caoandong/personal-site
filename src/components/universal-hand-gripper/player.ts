import { STEPS } from './copy'
import { assembly } from './three/assembly'
import { buildKit, dropKit, loadModel, type Kit, type Model } from './three/kit'
import { makeStage, type Area, type Stage } from './three/stage'
import type { Story } from './three/story'
import { tour } from './three/tour'
import type { Tool } from './tools'

/** Drives the two pictures of the page: the text that stands beside a picture decides what it shows. */
export interface Player {
  /** shows this tool, at the step the page stands at. The texts of the tool must be on the page already */
  readonly show: (tool: Tool) => void
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

/** one place on the page where a tool is shown */
interface Theatre {
  readonly section: HTMLElement
  readonly tell: (kit: Kit, stage: Stage, tool: Tool) => Story
  stage?: Stage
  kit?: Kit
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

/** a scene plays while its text stands still, and turns into the next one while the texts change */
const knotsOf = (section: HTMLElement): readonly number[] =>
  [...section.querySelectorAll<HTMLElement>('[data-beat]')].flatMap((beat) => {
    const text = beat.firstElementChild
    if (!(text instanceof HTMLElement)) return []
    const box = beat.getBoundingClientRect()
    const top = box.top + scrollY - px(getComputedStyle(text).top)
    const start = Math.max(0, top + 0.04 * box.height)
    const room =
      box.height - text.offsetHeight - px(getComputedStyle(beat).paddingBottom)
    return [start, Math.max(start + 1, top + room)]
  })

export const play = (
  tourSection: HTMLElement,
  buildSection: HTMLElement
): Player => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wide = matchMedia('(min-width: 900px)')
  const over = new AbortController()

  const build: Theatre = {
    section: buildSection,
    tell: (kit, stage, tool) => assembly(kit, stage, STEPS[tool], calm),
    knots: [],
    q: 0,
  }
  const theatres: readonly Theatre[] = [
    {
      section: tourSection,
      tell: (kit, stage) => tour(kit, stage, calm),
      knots: [],
      q: 0,
    },
    build,
  ]
  let current: Tool | undefined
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
      const last = theatre.q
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
      top: 0.16,
      bottom: 0.9,
    }
  }

  const layOut = (): void => {
    for (const theatre of theatres) {
      theatre.stage?.frame(room(theatre.section))
      theatre.stage?.resize()
      theatre.knots = knotsOf(theatre.section)
    }
    wake()
  }

  const dress = (theatre: Theatre, model: Model): void => {
    const picture = need<HTMLElement>('[data-view]', theatre.section)
    theatre.stage ??= makeStage(picture, wake)
    theatre.stage.night(dark)
    if (theatre.kit) dropKit(theatre.kit)
    theatre.kit = buildKit(model)
    theatre.kit.night(dark)
    theatre.story = theatre.tell(theatre.kit, theatre.stage, model.tool)
    theatre.stage.holder.add(theatre.kit.root)
    picture.dataset.ready = ''
  }

  const load = async (tool: Tool): Promise<void> => {
    const model = await loadModel(tool)
    for (const theatre of theatres) {
      if (current !== tool || over.signal.aborted) return
      dress(theatre, model)
      layOut()
      await idle()
    }
  }

  const { signal } = over
  addEventListener('scroll', wake, { passive: true, signal })
  addEventListener('resize', layOut, { signal })
  document.addEventListener('visibilitychange', wake, { signal })
  const size = new ResizeObserver(layOut)
  size.observe(document.body)

  return {
    show: (tool) => {
      if (tool === current) return
      const inBuild =
        current !== undefined &&
        build.section.getBoundingClientRect().top < innerHeight / 2
      const { q } = build
      current = tool
      layOut()
      if (inBuild) {
        // stay at the same step
        const knot =
          build.knots[Math.min(Math.floor(q), build.knots.length - 1)]
        scrollTo({ top: knot + 2, behavior: 'instant' })
      }
      load(tool).catch(console.error)
    },
    night: (on) => {
      dark = on
      for (const { kit, stage } of theatres) {
        kit?.night(on)
        stage?.night(on)
      }
      wake()
    },
    stop: () => {
      over.abort()
      cancelAnimationFrame(frame)
      size.disconnect()
      for (const { kit, stage, section } of theatres) {
        if (kit) dropKit(kit)
        stage?.stop()
        delete need<HTMLElement>('[data-view]', section).dataset.ready
      }
    },
  }
}
