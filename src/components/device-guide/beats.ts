/** How the texts beside a 3D picture (Stage.tsx) decide what the picture shows, the same on every page.
 *
 *  A scene begins when the title of its text has come to its place. A short text stands still there while the scene plays. A text that is
 *  taller than the window moves on until its last line has been visible, and only then stands still.
 *  q counts the scenes: scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2. */

const px = (length: string): number => Number.parseFloat(length)

/** the texts of a section, one for every scene */
const textsOf = (
  section: HTMLElement
): readonly (readonly [beat: HTMLElement, text: HTMLElement])[] =>
  [...section.querySelectorAll<HTMLElement>('[data-beat]')].flatMap((beat) => {
    const text = beat.querySelector<HTMLElement>(':scope > div')
    return text ? [[beat, text] as const] : []
  })

/** Tells the style sheet how tall every text is, and gives the scroll positions at which q is 0, 1, 2, ... To be done again when the window or a text changes its size */
export const knotsOf = (section: HTMLElement): readonly number[] => {
  const texts = textsOf(section)
  const heights = texts.map(([, text]) => text.offsetHeight)
  texts.forEach(([beat], i) =>
    beat.style.setProperty('--tall', `${heights[i]}px`)
  )
  return texts.flatMap(([beat, text], i) => {
    const box = beat.getBoundingClientRect()
    const { paddingBottom, scrollMarginTop } = getComputedStyle(beat)
    const top = box.top + scrollY
    const start = Math.max(0, top - px(scrollMarginTop))
    const end =
      top -
      px(getComputedStyle(text).top) +
      box.height -
      (heights[i] ?? 0) -
      px(paddingBottom)
    return [start, Math.max(start + 1, end)]
  })
}

/** q where the page stands now. calm: only the last picture of every scene, for people who want less motion */
export const sceneAt = (knots: readonly number[], calm: boolean): number => {
  const after = knots.findIndex((knot) => knot > scrollY)
  if (after === 0) return 0
  const [from, to] = [knots[after - 1] ?? 0, knots[after] ?? 1]
  const q =
    after < 0 ? knots.length - 1 : after - 1 + (scrollY - from) / (to - from)
  return calm ? 2 * Math.floor((q + 0.5) / 2) + 1 : q
}

/** The picture follows the page a little later, so that it moves softly. A jump across the page does not play all that lies between */
export const follow = (q: number, goal: number, passed: number): number => {
  const last = Math.abs(goal - q) > 3 ? goal - Math.sign(goal - q) : q
  const rest = goal - last
  return Math.abs(rest) < 0.0008
    ? goal
    : last + rest * (1 - Math.exp(-passed / 110))
}

/** the room beside the texts, as shares of the width of the window */
export const beside = (
  section: HTMLElement
): { readonly left: number; readonly right: number } => {
  const story = section.querySelector('[data-story]')
  const text = textsOf(section)[0]?.[1]
  if (!story || !text) return { left: 0, right: 1 }
  const edge = px(getComputedStyle(story).paddingLeft)
  const gap = 40
  return {
    left: (edge + px(getComputedStyle(text).maxWidth) + gap) / innerWidth,
    right: 1 - edge / innerWidth,
  }
}

/** a part of the picture, as shares of its width and height */
export interface Area {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** The part of the picture that the model may fill: beside the texts, on a phone the whole picture above them. The still picture has the same place (stage.module.css) */
export const areaOf = (section: HTMLElement): Area =>
  matchMedia('(min-width: 900px)').matches
    ? { ...beside(section), top: 0.14, bottom: 0.88 }
    : { left: 0.06, right: 0.94, top: 0.04, bottom: 0.96 }
