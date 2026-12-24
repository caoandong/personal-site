import { Vector3 } from 'three'
import type { Sheet, StripName } from './sheet'
import { isPalm } from './sheet'

/** The tail of a strip: a chain of short pieces that bend and twist, but do not stretch. The shapes on its way to the
 *  socket come from the CAD script, which kept them clear of the hand, the board and the box. */

/** half width of a tail, and how far its plug reaches to both sides */
const HALF = 4.2
const PLUG = { finger: [-15.21, 15.21], palm: [-26.22, 4.2] } as const
/** middle of the part of a finger strip's tail that runs along the strip, and the height at which it begins */
const RUN = 50
const FOOT = 8.4
/** thickness of the strip */
export const FLEX = 0.11

export interface Ribbon {
  /** places, normals and flat places (x, y) of three points across, row by row */
  readonly places: Float32Array
  readonly normals: Float32Array
  readonly flat: Float32Array
  readonly rows: number
  /** fold 0: straight on from the strip, 1: folded back. plug 0: loose, 1 to 6: on the way into the socket */
  readonly set: (fold: number, plug: number) => void
}

export const ACROSS = 3

export const makeRibbon = (name: StripName, sheet: Sheet): Ribbon => {
  const { tail, rows, cols } = sheet.drawing
  const { x, bend, twist, wide } = tail
  const palm = isPalm(name)
  const nc = cols.length
  const joint = x.findIndex((v) => v >= wide - 1e-3)
  // the plug is wider than the tail from one place on: that row is there twice
  const list = x.flatMap((_, i) =>
    i === joint
      ? [
          { node: i, plug: false },
          { node: i, plug: true },
        ]
      : [{ node: i, plug: i > joint }]
  )
  const count = list.length * ACROSS
  const places = new Float32Array(3 * count)
  const normals = new Float32Array(3 * count)
  const flat = new Float32Array(2 * count)
  const sides = (plug: boolean): readonly [number, number] =>
    plug ? PLUG[palm ? 'palm' : 'finger'] : [-HALF, HALF]
  list.forEach(({ node, plug }, r) => {
    const [low, high] = sides(plug)
    for (let c = 0; c < ACROSS; c++) {
      const off = low + ((high - low) * c) / (ACROSS - 1)
      const along = x[node] ?? 0
      flat.set(
        palm
          ? [sheet.drawing.wide + along, HALF - off]
          : [RUN + off, FOOT + along],
        2 * (r * ACROSS + c)
      )
    }
  })

  const point = (j: number, k: number): Vector3 =>
    new Vector3().fromArray(sheet.places, 3 * (j * nc + k))

  /** place, width, direction and outward normal where the tail begins */
  const root = (): readonly [Vector3, Vector3, Vector3, Vector3] => {
    const p = new Vector3()
    const t = new Vector3()
    const w = new Vector3()
    if (palm) {
      const foot = rows.filter((y) => y <= FOOT + 0.01).length
      for (let j = 0; j < foot; j++) {
        const end = point(j, nc - 1)
        p.addScaledVector(end, 1 / foot)
        t.add(end.sub(point(j, nc - 2)).normalize())
      }
      w.copy(point(0, nc - 1)).sub(point(foot - 1, nc - 1))
    } else {
      const j = rows.findIndex((y) => y >= FOOT - 0.01)
      const near = cols.flatMap((v, k) => (Math.abs(v - RUN) < 4.6 ? [k] : []))
      const first = near[0] ?? 0
      const last = near[near.length - 1] ?? 0
      const k = Math.max(
        1,
        cols.findIndex((v) => v >= RUN)
      )
      const share =
        (RUN - (cols[k - 1] ?? 0)) / ((cols[k] ?? 1) - (cols[k - 1] ?? 0))
      p.copy(point(j, k - 1)).lerp(point(j, k), share)
      w.copy(point(j, last)).sub(point(j, first))
      for (const i of near) t.add(point(j, i).sub(point(j - 1, i)))
    }
    w.normalize()
    t.addScaledVector(w, -t.dot(w)).normalize()
    return [p, w, t, new Vector3().crossVectors(w, t)]
  }

  const between = (
    states: readonly (readonly number[])[],
    plug: number,
    i: number
  ): number => {
    const s = Math.min(states.length - 2, Math.max(0, Math.floor(plug)))
    const [low, high] = [states[s]?.[i] ?? 0, states[s + 1]?.[i] ?? 0]
    return low + (high - low) * (plug - s)
  }

  return {
    places,
    normals,
    flat,
    rows: list.length,
    set: (fold, plug) => {
      const [p, w, t, n] = root()
      const nodes = [p.clone()]
      const wides = [w.clone()]
      const backs = [n.clone()]
      const [a, b] = [new Vector3(), new Vector3()]
      for (let i = 0; i < x.length - 1; i++) {
        const [turn, roll] = [
          between(bend, plug, i) * fold,
          between(twist, plug, i) * fold,
        ]
        a.copy(t).multiplyScalar(Math.cos(turn))
        a.addScaledVector(n, Math.sin(turn))
        b.copy(n).multiplyScalar(Math.cos(turn))
        b.addScaledVector(t, -Math.sin(turn))
        t.copy(a)
        a.copy(w).multiplyScalar(Math.cos(roll))
        a.addScaledVector(b, -Math.sin(roll))
        n.copy(b).multiplyScalar(Math.cos(roll))
        n.addScaledVector(w, Math.sin(roll))
        w.copy(a)
        p.addScaledVector(t, (x[i + 1] ?? 0) - (x[i] ?? 0))
        nodes.push(p.clone())
        wides.push(w.clone())
        backs.push(n.clone())
      }
      list.forEach(({ node, plug: wide }, r) => {
        const [low, high] = sides(wide)
        const next = Math.min(node + 1, nodes.length - 1)
        const [here, side, back] = [nodes[node], wides[node], backs[node]]
        const after = backs[next]
        if (!here || !side || !back || !after) return
        a.copy(back).add(after).normalize()
        for (let c = 0; c < ACROSS; c++) {
          const i = 3 * (r * ACROSS + c)
          b.copy(here)
            .addScaledVector(side, low + ((high - low) * c) / (ACROSS - 1))
            .toArray(places, i)
          a.toArray(normals, i)
        }
      })
    },
  }
}
