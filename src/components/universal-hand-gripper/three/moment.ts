import { Vector3 } from 'three'
import type { Act, Come, Stand } from './acts'
import { clamp, settle, smooth, span } from './ease'
import { means, offsets, type Turn } from './rig'

/** How a step looks at one moment while it is played */
export interface Moment {
  readonly stand: Stand
  /** how far a part is from its place */
  readonly off: (name: string) => Vector3 | undefined
  readonly turned: (name: string) => Turn | undefined
  /** how much of a part is seen */
  readonly alpha: (name: string) => number
}

type Slot = readonly [number, number]

/** The part of the step's time in which each entry comes. Things of one kind come together, one kind after the other */
export const slotsOf = (come: readonly Come[]): readonly Slot[] => {
  const kinds = come.map(({ way, path, far, small, tool, on, parts }) =>
    far === 0 && !small
      ? ''
      : JSON.stringify([way, !!path, far, small, tool, on !== undefined]) +
        (parts.length ? '' : parts)
  )
  const row = [...new Set(kinds.filter(Boolean))]
  const [begin, end] = [0.05, 0.88]
  // each begins a little before the one before it has arrived
  const long = (end - begin) / (row.length - (row.length - 1) * 0.12)
  return come.map(({ time }, i): Slot => {
    if (time) return time
    if (!kinds[i]) return [0, 0]
    const from = begin + row.indexOf(kinds[i]) * long * 0.88
    return [from, from + long]
  })
}

/** what a screw still has to turn when it is so far from its place */
const TURNS = 12

/** p: how far the step has gone, 0 to 1 */
export const momentOf = (act: Act, p: number): Moment => {
  const { come, have, stand } = act
  const slots = slotsOf(come)
  const away = come.map(({ far, tool }, i) => {
    const [from, to] = slots[i]
    if (far === 0 || to === from) return 0
    // a tool comes, turns, and goes away again
    if (tool)
      return (
        far *
        Math.max(
          1 - settle(span(p, from, from + (to - from) * 0.4)),
          smooth(span(p, from + (to - from) * 0.66, to))
        )
      )
    return far * (1 - settle(span(p, from, to)))
  })
  /** what others sit on is there before they come */
  const begins = come.map((_, i) =>
    Math.min(
      slots[i][0],
      ...come.flatMap(({ on }, k) => (on === i ? [slots[k][0]] : []))
    )
  )
  const entry = (name: string): number =>
    come.findIndex(({ parts }) => parts.some((part) => means(part, name)))
  return {
    stand: stand?.(away) ?? {},
    off: offsets(come, away),
    turned: (name) => {
      const i = entry(name)
      const { turns, way, path, tool, far, about } = come[i] ?? {}
      if (!turns || !far) return undefined
      const axis = new Vector3(...(path?.(TURNS / 2) ?? way ?? [0, 0, 1]))
      const [from, to] = slots[i]
      const left = tool
        ? 1 -
          smooth(span(p, from + (to - from) * 0.4, from + (to - from) * 0.66))
        : clamp(away[i] / TURNS)
      return {
        axis: axis.normalize(),
        angle: left * turns * 2 * Math.PI,
        ...(about && { about: new Vector3(...about) }),
      }
    },
    alpha: (name) => {
      const i = entry(name)
      if (i < 0) return have.some((part) => means(part, name)) ? 1 : 0
      const [from, to] = slots[i]
      if (come[i].hangs || (come[i].far === 0 && !come[i].small)) return 1
      const start = begins[i]
      const seen = smooth(span(p, start, start + 0.35 * (to - from)))
      return come[i].tool
        ? seen * (1 - smooth(span(p, to - 0.2 * (to - from), to)))
        : seen
    },
  }
}
