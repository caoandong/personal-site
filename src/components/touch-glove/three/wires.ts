import { Matrix4, Vector3 } from 'three'
import box from '../data/box.json'
import { clamp, ease, mix, smooth } from './ease'
import type { Way } from './line'
import { data } from './model'

/** The wires of the small box while it is being built. Their ways were worked out beforehand, together with the boards as they turn, so that no wire runs through another one or through a board. Here they are only read.
 *  Measured from the middle of the closed box: x across the hand, y to the fingers, z away from the hand.
 *  Time: 0 to 1 the wires are pushed through, to 2 three cables are soldered on, to 3 the others, to 4 the cable ties, to 5 the wires are pressed flat, to 6 the box is closed */

export type Cable = keyof typeof box.cables
export const CABLES = Object.keys(box.cables) as readonly Cable[]
export const BOARDS = ['A', 'B'] as const
export type Board = (typeof BOARDS)[number]

type Range = readonly [number, number]
const range = ([a = 0, b = 1]: readonly number[]): Range => [a, b]
const within = (t: number, list: readonly number[]): number =>
  ease(t, ...range(list))

/** from when to when a cable is soldered on */
export const soldered = (cable: Cable): Range => range(box.solder[cable])
/** the sleeve and the wires lie on it */
export const GROUND = box.table

const { pod } = data
const THICK = pod.board[2] ?? 0
const [A0 = 0, B0 = 0] = box.levels
const [HINGE = 0, MIDDLE = 0] = box.hinge

/** where the parts are at the time t: a few numbers, in degrees and millimetres */
export const stateAt = (t: number) => {
  const flip = 180 * (1 - within(t, box.flip))
  const fold = 180 * (1 - within(t, box.fold))
  const up = within(t, box.up)
  const off = box.apart * (1 - within(t, box.shut))
  const [low, high] = [box.table + 1.9, box.table + 5.4]
  return {
    flip,
    fold,
    /** how far the boards are in front of their place */
    off,
    /** the same for the front cap */
    front: (off + box.front - box.apart) * (1 - within(t, box.close)),
    /** middle of board A. It stands on its solder joints, or on its crystal */
    high:
      mix(low, high, flip / 180) +
      9 * Math.sin((flip * Math.PI) / 180) +
      (A0 - THICK / 2 - low) * up,
    /** end of the jacket of the USB cable, and how much lower than its hole it is */
    lead: pod.jacket + Math.max(0, off - 8.1),
    sink: 2.7 * (1 - up),
  }
}
export type State = ReturnType<typeof stateAt>
export type Frames = Readonly<Record<Board, Matrix4>>

const to = (x: number, y: number, z: number): Matrix4 =>
  new Matrix4().makeTranslation(x, y, z)
const about = (degrees: number): Matrix4 =>
  new Matrix4().makeRotationY((degrees * Math.PI) / 180)

/** Both boards: x across, y to the fingers, z up from the side with the chips. Lying open they have the same directions, board B is closed like the cover of a book */
export const framesAt = ({ flip, fold, off, high }: State): Frames => {
  const pair = to(0, off, high).multiply(about(flip))
  return {
    A: pair.clone().multiply(to(0, 0, THICK / 2)),
    B: pair
      .multiply(to(HINGE, 0, MIDDLE - A0 + THICK / 2))
      .multiply(about(-fold))
      .multiply(to(-HINGE, 0, B0 - MIDDLE))
      .multiply(about(180)),
  }
}

const N = box.points
/** One stored moment: all points of four wires, and the same points measured from the boards at which the cable ends */
interface Moment {
  readonly t: number
  readonly at: Float32Array
  readonly ride: readonly Float32Array[]
}

/** Every number is what changes from point to point, compared with the point before, in as few bytes as it needs */
const unpack = (text: string, times: readonly number[]) => {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  let i = 0
  const next = (): number => {
    let [value, shift, byte] = [0, 0, 128]
    while (byte > 127) {
      byte = bytes[i++] ?? 0
      value |= (byte & 127) << shift
      shift += 7
    }
    return value & 1 ? -(value + 1) / 2 : value / 2
  }
  return times.map((t) => {
    const at = new Float32Array(12 * N)
    for (let wire = 0; wire < 4; wire++)
      for (let axis = 0; axis < 3; axis++) {
        let [step, sum] = [0, 0]
        for (let k = 0; k < N; k++) {
          step += next()
          sum += step
          at[3 * (wire * N + k) + axis] = sum * box.unit
        }
      }
    return { t, at }
  })
}

/** The boards that a cable is soldered to, the first one at the beginning of its wires */
const endsOf = (cable: Cable): readonly Board[] =>
  cable === 'link'
    ? BOARDS
    : cable === 'usb' || !pod.cables[cable].board
      ? ['A']
      : ['B']

const read = (cable: Cable): readonly Moment[] => {
  const { ways, times } = box.cables[cable]
  const point = new Vector3()
  return unpack(ways, times).map(({ t, at }) => {
    const frames = framesAt(stateAt(t))
    const ride = endsOf(cable).map((board) => {
      const back = frames[board].clone().invert()
      const own = new Float32Array(at.length)
      for (let i = 0; i < at.length; i += 3)
        point.fromArray(at, i).applyMatrix4(back).toArray(own, i)
      return own
    })
    return { t, at, ride }
  })
}
const known = new Map<Cable, readonly Moment[]>()
const momentsOf = (cable: Cable): readonly Moment[] => {
  const old = known.get(cable)
  if (old) return old
  const made = read(cable)
  known.set(cable, made)
  return made
}

/** how much a point of a wire belongs to the end away from its first pad */
const SHARE = Array.from({ length: N }, (_, k) => smooth(k / (N - 1)))

/** The ways of the four wires of a cable at the time t, from its pads to its hole. Near a pad a wire goes with its board, near the hole it doesn't */
export const waysAt = (
  cable: Cable,
  t: number,
  frames: Frames
): readonly Way[] => {
  const moments = momentsOf(cable)
  const next = moments.findIndex((moment) => moment.t > t)
  const b = moments[next < 0 ? moments.length - 1 : next]
  const a = next < 0 ? b : (moments[next - 1] ?? b)
  if (!a || !b) return []
  const u = a === b ? 0 : clamp((t - a.t) / (b.t - a.t))
  const at = (
    from: ArrayLike<number>,
    till: ArrayLike<number>,
    i: number
  ): Vector3 =>
    new Vector3(
      mix(from[i] ?? 0, till[i] ?? 0, u),
      mix(from[i + 1] ?? 0, till[i + 1] ?? 0, u),
      mix(from[i + 2] ?? 0, till[i + 2] ?? 0, u)
    )
  const rides = endsOf(cable).map(
    (board, k) =>
      (i: number): Vector3 =>
        at(a.ride[k] ?? a.at, b.ride[k] ?? b.at, i).applyMatrix4(frames[board])
  )
  const still = cable !== 'link' && a.t < soldered(cable)[1] - 1e-6
  return [0, 1, 2, 3].map((wire) =>
    Array.from({ length: N }, (_, k) => {
      const i = 3 * (wire * N + k)
      if (still) return at(a.at, b.at, i)
      const [near, far] = rides
      const there = far ? far(i) : at(a.at, b.at, i)
      return near ? near(i).lerp(there, SHARE[k] ?? 0) : there
    })
  )
}

/** the same line with one more point between every two */
export const finer = (way: Way): Way =>
  way.flatMap((point, i) => {
    const next = way[i + 1]
    if (!next) return [point]
    const middle = point.clone().add(next).multiplyScalar(0.5)
    const [before, after] = [way[i - 1], way[i + 2]]
    if (i > 1 && before && after)
      middle
        .multiplyScalar(1.125)
        .addScaledVector(before, -0.0625)
        .addScaledVector(after, -0.0625)
    return [point, middle]
  })
