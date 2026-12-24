import { Vector3 } from 'three'
import type { Kit } from './kit'
import { moverOf, pose, type Mover } from './linkage'

/** A story is a row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2. */
export interface Story {
  readonly scenes: number
  /** puts everything where it belongs. True: the picture keeps moving on its own */
  readonly show: (q: number, seconds: number) => boolean
}

/** progress inside scene i */
export const playing = (q: number, i: number): number =>
  Math.min(1, Math.max(0, q - 2 * i))

/** the scene that q lies in and how far it has turned into the next one */
export const place = (
  q: number,
  scenes: number
): { readonly scene: number; readonly next: number; readonly pass: number } => {
  const scene = Math.min(scenes - 1, Math.max(0, Math.floor(q / 2)))
  const next = Math.min(scenes - 1, scene + 1)
  return {
    scene,
    next,
    pass: next === scene ? 0 : Math.min(1, Math.max(0, q - 2 * scene - 1)),
  }
}

/** writes into `out` how far a part is moved away from its place */
export type Move3 = (name: string, out: Vector3) => Vector3

/** all points of some parts (x, y, z, x, ...) with the jaws at the given opening */
export const pointsOf = (
  kit: Kit,
  list: readonly string[],
  open: number,
  move?: Move3
): number[] => {
  const now = pose(kit.tool, open)
  const by = new Vector3()
  const point = new Vector3()
  return list.flatMap((name) => {
    const points = kit.parts.get(name)?.points ?? []
    const mover = moverOf(name)
    const out: number[] = []
    move?.(name, by)
    for (let i = 0; i < points.length; i += 3) {
      point.set(points[i] ?? 0, points[i + 1] ?? 0, points[i + 2] ?? 0)
      if (mover) point.applyMatrix4(now[mover])
      point.add(by).toArray(out, i)
    }
    return out
  })
}

/** moves lever, crank, links and jaws. Displacements of single parts come on top, see the callers */
export const setOpening = (
  kit: Kit,
  open: number
): ((name: string) => void) => {
  const now = pose(kit.tool, open)
  return (name) => {
    const part = kit.parts.get(name)
    const mover: Mover | undefined = moverOf(name)
    if (!part) return
    if (mover) part.group.matrix.copy(now[mover])
    else part.group.matrix.identity()
  }
}
