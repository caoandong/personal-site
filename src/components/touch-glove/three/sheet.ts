import { Vector3 } from 'three'
import data from '../data/strips.json'
import { clamp } from './ease'

/** The strips are drawn flat and laid on the hand without stretching: the rows turn against each other along the
 *  finger, and every row is rolled round it. Turning all of it from 0 to its end value rolls the flat strip onto the
 *  finger. Same rules and numbers as in the CAD script that makes strips.json. */

export const STRIPS = [
  'thumb',
  'index',
  'middle',
  'ring',
  'little',
  'PALM_T',
  'PALM_L',
] as const
export type StripName = (typeof STRIPS)[number]
export const isPalm = (name: StripName): boolean => name.startsWith('PALM')

interface Tail {
  readonly x: readonly number[]
  readonly bend: readonly (readonly number[])[]
  readonly twist: readonly (readonly number[])[]
  readonly fold: readonly number[]
  readonly wide: number
}

export interface Drawing {
  readonly rows: readonly number[]
  readonly cols: readonly number[]
  readonly origin: readonly number[]
  readonly right: readonly number[]
  readonly up: readonly number[]
  readonly out: readonly number[]
  readonly ref: number
  readonly turn: readonly number[]
  readonly fold: readonly number[]
  readonly roll: readonly (readonly number[])[]
  readonly middle: number
  readonly lift: readonly (readonly number[])[]
  /** height up to which the lower pad is in use, 0: all of it. On thumb and little finger the rest is folded away */
  readonly cut: number
  readonly wide: number
  readonly end: number
  readonly tail: Tail
}

export const drawingOf = (name: StripName): Drawing => data.strips[name]

/** how far a strip has come from a flat board to its place on the glove, each 0 to 1 */
export interface Shape {
  /** bent lengthwise, as the finger is */
  readonly bend: number
  /** rolled round the finger or over the palm */
  readonly roll: number
  /** the side with the tail stands up, so that it goes between two fingers */
  readonly flap: number
  /** what is too long is folded under */
  readonly pack: number
}

/** where the folded-away film ends on the thumb and the little finger, and the strip comes out again */
export const FOLDED_TO = 33.7
/** what is folded away lies so much deeper that it never shows through the pads over it, mm */
const TUCKED = 0.6

export const FLAT: Shape = { bend: 0, roll: 0, flap: 0, pack: 0 }
export const WORN: Shape = { bend: 1, roll: 1, flap: 0, pack: 1 }

/** places and outward normals of all grid points of a strip, x, y, z, x, ... row by row */
export interface Sheet {
  readonly drawing: Drawing
  readonly places: Float32Array
  readonly normals: Float32Array
  readonly set: (shape: Shape) => void
}

const vector = (v: readonly number[]): Vector3 =>
  new Vector3(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0)

/** turn of the raised side at x, before it is rolled round the finger */
const raised = (x: number): number => {
  const t = Math.min(1, Math.max(0, (x - 22) / 10))
  return (Math.PI / 2) * t * t * (3 - 2 * t)
}

export const makeSheet = (drawing: Drawing): Sheet => {
  const { rows, cols, roll, lift, ref, middle } = drawing
  const nr = rows.length
  const nc = cols.length
  const places = new Float32Array(3 * nr * nc)
  const normals = new Float32Array(3 * nr * nc)
  const [origin, right, up, out] = [
    vector(drawing.origin),
    vector(drawing.right),
    vector(drawing.up),
    vector(drawing.out),
  ]
  const flaps = cols.map(raised)
  const k0 = Math.min(
    nc - 1,
    Math.max(
      1,
      cols.findIndex((x) => x >= middle)
    )
  )
  const share =
    (middle - (cols[k0 - 1] ?? 0)) / ((cols[k0] ?? 1) - (cols[k0 - 1] ?? 0))
  const tuck = rows.map((y) =>
    drawing.cut
      ? TUCKED *
        clamp((y - drawing.cut - 0.7) / 0.6) *
        clamp((FOLDED_TO - 0.4 - y) / 0.75)
      : 0
  )
  const line = Array.from({ length: nr }, () => new Vector3())
  const outs = Array.from({ length: nr }, () => new Vector3())
  const row = new Float32Array(3 * nc)
  const [a, b, n] = [new Vector3(), new Vector3(), new Vector3()]

  const at = (j: number, k: number, to: Vector3): Vector3 =>
    to.fromArray(places, 3 * (j * nc + k))

  return {
    drawing,
    places,
    normals,
    set: (shape) => {
      const turn = drawing.turn.map((t) => t * shape.bend)
      line[0]?.set(0, 0, 0)
      for (let j = 1; j < nr; j++) {
        const m = (turn[j - 1] ?? 0) + (drawing.fold[j - 1] ?? 0) * shape.pack
        const length = (rows[j] ?? 0) - (rows[j - 1] ?? 0)
        line[j]
          ?.copy(line[j - 1] ?? origin)
          .addScaledVector(up, Math.cos(m) * length)
          .addScaledVector(out, -Math.sin(m) * length)
      }
      const shift = origin.clone().sub(line[ref] ?? origin)
      for (let j = 0; j < nr; j++) {
        line[j]?.add(shift)
        const before = turn[Math.max(0, j - 1)] ?? 0
        const node = (before + (turn[Math.min(nr - 2, j)] ?? before)) / 2
        outs[j]
          ?.copy(up)
          .multiplyScalar(Math.sin(node))
          .addScaledVector(out, Math.cos(node))
      }
      for (let j = 0; j < nr; j++) {
        const o = outs[j] ?? out
        const base = line[j] ?? origin
        const angle = (k: number): number => {
          const first = (flaps[k] ?? 0) * shape.flap
          return first + ((roll[j]?.[k] ?? 0) - first) * shape.roll
        }
        let last = angle(0)
        a.set(0, 0, 0).toArray(row, 0)
        for (let k = 1; k < nc; k++) {
          const next = angle(k)
          const e = (last + next) / 2
          const length = (cols[k] ?? 0) - (cols[k - 1] ?? 0)
          a.addScaledVector(right, Math.cos(e) * length)
            .addScaledVector(o, -Math.sin(e) * length)
            .toArray(row, 3 * k)
          last = next
        }
        a.fromArray(row, 3 * (k0 - 1))
          .lerp(b.fromArray(row, 3 * k0), share)
          .negate()
          .add(base)
        const deep = (tuck[j] ?? 0) * shape.pack
        for (let k = 0; k < nc; k++) {
          const e = angle(k)
          b.fromArray(row, 3 * k)
            .add(a)
            .addScaledVector(right, -Math.sin(e) * deep)
            .addScaledVector(o, -Math.cos(e) * deep)
            .toArray(places, 3 * (j * nc + k))
        }
      }
      const lifts = new Float32Array(3 * nr * nc)
      for (let j = 0; j < nr; j++)
        for (let k = 0; k < nc; k++) {
          at(j, Math.min(nc - 1, k + 1), a).sub(at(j, Math.max(0, k - 1), n))
          at(Math.min(nr - 1, j + 1), k, b).sub(at(Math.max(0, j - 1), k, n))
          a.cross(b).normalize()
          // where the strip is folded back, its outside looks at the hand
          const i = 3 * (j * nc + k)
          a.toArray(normals, i)
          a.multiplyScalar((lift[j]?.[k] ?? 0) * shape.roll).toArray(lifts, i)
        }
      for (let i = 0; i < places.length; i++)
        places[i] = (places[i] ?? 0) + (lifts[i] ?? 0)
    },
  }
}

/** Flat places (x, y, x, y, ...) on a strip that move with it, some way above its surface */
export interface Patch {
  readonly places: Float32Array
  readonly normals: Float32Array
  readonly follow: (sheet: Sheet, height: number) => void
}

const seek = (
  list: readonly number[],
  v: number
): readonly [number, number] => {
  let i = 0
  while (i < list.length - 2 && (list[i + 1] ?? 0) <= v) i++
  const [low, high] = [list[i] ?? 0, list[i + 1] ?? 1]
  return [i, (v - low) / (high - low)]
}

export const makePatch = (
  { rows, cols }: Drawing,
  flat: readonly number[]
): Patch => {
  const count = flat.length / 2
  const from = new Uint32Array(count)
  const weight = new Float32Array(4 * count)
  const nc = cols.length
  for (let i = 0; i < count; i++) {
    const [k, s] = seek(cols, flat[2 * i] ?? 0)
    const [j, t] = seek(rows, flat[2 * i + 1] ?? 0)
    from[i] = j * nc + k
    weight.set([(1 - s) * (1 - t), s * (1 - t), (1 - s) * t, s * t], 4 * i)
  }
  const places = new Float32Array(3 * count)
  const normals = new Float32Array(3 * count)
  const corner = [0, 1, nc, nc + 1] as const
  /** one coordinate of a grid point's place or normal, between the four grid points around place i */
  const read = (from4: Float32Array, i: number, axis: number): number =>
    corner.reduce(
      (sum, c, k) =>
        sum +
        (weight[4 * i + k] ?? 0) *
          (from4[3 * ((from[i] ?? 0) + c) + axis] ?? 0),
      0
    )
  return {
    places,
    normals,
    follow: (sheet, height) => {
      for (let i = 0; i < count; i++) {
        const x = read(sheet.normals, i, 0)
        const y = read(sheet.normals, i, 1)
        const z = read(sheet.normals, i, 2)
        const length = Math.hypot(x, y, z) || 1
        normals[3 * i] = x / length
        normals[3 * i + 1] = y / length
        normals[3 * i + 2] = z / length
        for (let axis = 0; axis < 3; axis++)
          places[3 * i + axis] =
            read(sheet.places, i, axis) + (normals[3 * i + axis] ?? 0) * height
      }
    },
  }
}
