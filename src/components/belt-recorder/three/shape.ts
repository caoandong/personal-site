import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import {
  clamp,
  mix,
  smooth,
  span,
} from '../../fisheye-head-recorder/three/ease'
import data from '../data/ways.json'

/** Where everything that bends lies: strap, cables, wires. Worked out by a script from the drawings, only calculated.
 *  Millimetres. Axes of the recorder box: x to the wearer's left, y away from the body, z up */

export type Way = readonly Vector3[]
type Numbers = readonly (readonly number[])[]
interface Ways {
  /** size and points of the pieces of every thin wire, the first end is the one that moves */
  readonly wires: Readonly<Record<string, readonly [number, Numbers][]>>
  readonly strap: {
    readonly start: readonly number[]
    readonly z: number
    readonly size: readonly number[]
    /** pieces from the middle of the recorder box to the wearer's left: length and turn in degrees, flat on the table and round the waist */
    readonly right: Numbers
    readonly left: Numbers
  }
  readonly hub: {
    /** the hub box hangs on the beginning of this piece, at this point of its own axes */
    readonly piece: number
    readonly at: readonly number[]
    /** as long as no strap is in it, it lies so much lower on the table */
    readonly work: number
    readonly lift: number
    readonly gap: number
  }
  readonly cable: {
    readonly size: number
    readonly clip: number
    /** x of the two ends of the clip that squeezes the cable */
    readonly clipped: readonly number[]
    /** from the outlet of the recorder box to the plug at the computer */
    readonly inside: Numbers
    /** from the plug at the hub to the notch, in the axes of the hub box */
    readonly hub: Numbers
    /** from the outlet to the notch, for several places of the hub box */
    readonly ways: Readonly<Record<string, Numbers>>
  }
  /** from the plug outward, in the axes of the hub box */
  readonly hands: Readonly<Record<'left' | 'right', Numbers>>
}
export const WAYS = data as unknown as Ways

const vec = (p: readonly number[]): Vector3 =>
  new Vector3(p[0] ?? 0, p[1] ?? 0, p[2] ?? 0)
const vecs = (list: Numbers): Vector3[] => list.map(vec)
const rad = (degrees: number): number => (degrees * Math.PI) / 180

/** a smooth line through some points, `fine` steps from one to the next */
export const fair = (points: Way, fine: number): Way =>
  new CatmullRomCurve3([...points], false, 'centripetal').getPoints(
    (points.length - 1) * fine
  )
/** how far every point is along the line */
export const lengths = (way: Way): readonly number[] => {
  let sum = 0
  return way.map((point, i) => (sum += i ? point.distanceTo(way[i - 1]!) : 0))
}

// ---------------------------------------------------------------- the strap
export interface Spot {
  readonly x: number
  readonly y: number
  /** the direction of the strap in degrees, 0: to the wearer's left */
  readonly head: number
}
export interface Strap {
  readonly at: (s: number) => Spot
  /** distances from the middle of the recorder box at which it bends, and its two ends */
  readonly knots: readonly number[]
}
/** degrees from one bend to the next */
const FINE = 3

const half = (pieces: Numbers, bend: number, sign: 1 | -1) => {
  let [s, x, y, head] = [0, vec(WAYS.strap.start).x, vec(WAYS.strap.start).y, 0]
  const line = [{ s, x, y, head }]
  for (const [flat = 0, flatTurn = 0, round = 0, roundTurn = 0] of pieces) {
    const most = Math.max(Math.abs(flatTurn), Math.abs(roundTurn))
    const count = Math.max(1, Math.ceil(most / FINE))
    const turn = mix(flatTurn, roundTurn, bend) / count
    const long = mix(flat, round, bend) / count
    // to the left the strap is followed backward, so its turns count the other way
    const bow = sign * rad(turn / 2)
    const step = sign * long * (bow ? Math.sin(bow) / bow : 1)
    for (let i = 0; i < count; i++) {
      x += step * Math.cos(rad(head) + bow)
      y += step * Math.sin(rad(head) + bow)
      head += sign * turn
      s += sign * long
      line.push({ s, x, y, head })
    }
  }
  return line
}

/** the strap, 0: flat on the table, 1: round the waist */
export const strapAt = (bend: number): Strap => {
  const line = [
    ...half(WAYS.strap.left, bend, -1).reverse(),
    ...half(WAYS.strap.right, bend, 1).slice(1),
  ]
  const knots = line.map(({ s }) => s)
  return {
    knots,
    at: (s) => {
      let [low, high] = [0, line.length - 1]
      while (high - low > 1) {
        const middle = (low + high) >> 1
        if (knots[middle]! <= s) low = middle
        else high = middle
      }
      const [a, b] = [line[low]!, line[high]!]
      // beyond its ends it would go straight on
      const share = (s - a.s) / (b.s - a.s || 1)
      return {
        x: mix(a.x, b.x, share),
        y: mix(a.y, b.y, share),
        head: mix(a.head, b.head, clamp(share)),
      }
    },
  }
}
const sum = (pieces: Numbers, bend: number): number =>
  pieces.reduce(
    (all, piece) => all + mix(piece[0] ?? 0, piece[2] ?? 0, bend),
    0
  )
/** both ends of the strap, seen from the middle of the recorder box */
export const ENDS = [
  -sum(WAYS.strap.left, 0),
  sum(WAYS.strap.right, 0),
] as const
/** where the strap goes into the plate of the hub box and where it comes out again */
export const plateAt = (bend: number): readonly [number, number] => {
  const { right } = WAYS.strap
  const { piece } = WAYS.hub
  return [
    sum(right.slice(0, piece), bend),
    sum(right.slice(0, piece + 1), bend),
  ]
}

// ---------------------------------------------------------------- the hub box
/** where the hub box is. rest: 1: on the table, 0: on the strap */
export const hubAt = (bend: number, rest: number): Matrix4 => {
  const { x, y, head } = strapAt(bend).at(plateAt(bend)[0])
  const ahead = new Vector3(Math.cos(rad(head)), Math.sin(rad(head)), 0)
  const out = new Vector3(-ahead.y, ahead.x, 0)
  const [along = 0, deep = 0] = WAYS.hub.at
  return new Matrix4()
    .makeBasis(ahead.clone().negate(), new Vector3(0, 0, 1), out)
    .setPosition(
      new Vector3(x, y, WAYS.strap.z)
        .addScaledVector(ahead, along)
        .addScaledVector(out, -deep)
        .add(new Vector3(0, WAYS.hub.work * rest, 0))
    )
}

// ---------------------------------------------------------------- the cable between the boxes
const INSIDE = vecs(WAYS.cable.inside).reverse()
const NOTCH = vecs(WAYS.cable.hub).reverse()
const FAR = lengths(INSIDE)
/** mm of cable in the recorder box, from the plug at the computer to the outlet */
const OUTLET = FAR.at(-1) ?? 0
/** the point at the share u of a line */
const share = (way: Way, u: number): Vector3 => {
  const at = clamp(u) * (way.length - 1)
  const i = Math.min(way.length - 2, Math.floor(at))
  return way[i]!.clone().lerp(way[i + 1]!, at - i)
}
const towards = (a: Way, b: Way, amount: number): Way =>
  a.map((point, i) => point.clone().lerp(b[i]!, amount))

const LAID = new Map(
  Object.entries(WAYS.cable.ways).map(([name, way]) => [name, vecs(way)])
)
const laid = (name: string): Way => {
  const way = LAID.get(name)
  if (!way) throw new Error(`the cable has no way called ${name}`)
  return way
}
/** hub box on the strap, by how much the strap is bent */
const BENT = [...LAID.keys()]
  .filter((name) => Number.isFinite(Number(name)))
  .sort((a, b) => Number(a) - Number(b))
  .map(laid)
/** points between the outlet and the notch of the hub box */
const COUNT = laid('table').length

/** the cable hangs from the computer. It ends far outside the picture */
const HANGING = fair(
  vecs([
    INSIDE[0]!.toArray(),
    [-38, 20.3, -20.6],
    [-56, 21, -26],
    [-66, 22, -44],
    [-54, 23, -64],
    [-20, 23, -76],
    [40, 20, -82],
    [110, 14, -86],
    [190, 6, -84],
  ]),
  12
)
/** its second plug lies beside the recorder box */
const BESIDE = fair(
  vecs([
    INSIDE.at(-1)!.toArray(),
    [77, -6.2, 1.4],
    [90, -13, -3],
    [108, -14, -8],
    [126, -9, -11],
    [142, -4, -12],
  ]),
  12
)

/** what decides how the cable lies */
export interface Lie {
  readonly bend: number
  readonly rest: number
  /** 0: the cable stands above the recorder box, 1: it lies in clip and groove */
  readonly lay: number
  /** 1: it hangs from the computer, which is not in its box yet */
  readonly hang: number
  /** mm that it is lifted out of the outlet */
  readonly raise: number
  /** 1: its second plug lies beside the recorder box, 0: it goes to the hub box */
  readonly loose: number
  /** how far its plugs are from the computer and from the hub, each in the axes of its box */
  readonly start: Vector3
  readonly end: Vector3
}
/** height at which it waits above the groove, and the length over which it comes down */
const WAIT = 34
const SLOPE = 60
/** Mm that it is farther out while it comes down past the pins of the computer. `up` above its place it goes in again: near the outlet earlier, because the wire of the antenna is outside of it there */
const outward = (s: number, up: number): number => {
  const low = mix(1, 17, smooth(span(s, 112, 130)))
  return 7 * smooth(span(s, 40, 62)) * smooth(span(up, low, low + 10))
}
/** mm that it is above the clip until it is pressed in */
const ABOVE = 5.5
/** share of the lift at the outlet that is felt at the distance s from the first plug. In the box only its last piece is lifted */
const raised = (s: number): number =>
  smooth(1 - Math.abs(s - OUTLET + 3) / (s < OUTLET - 3 ? 19 : 44))
/** how a cable lies at a tie while it isn't in its place: moved by `at`, and steeper by an angle */
export interface Lean {
  readonly at: Vector3
  readonly steeper: number
}
/** the lift at the outlet, at a tie that is `s` from the first plug */
export const raisedAt = (s: number, raise: number): Lean => ({
  at: new Vector3(0, 0, raise * raised(s)),
  steeper: Math.atan(raise * (raised(s + 0.5) - raised(s - 0.5))),
})
/** The place of a cable tie, as a distance from the plug, and the direction of the cable there */
const spotOn = (
  way: Way,
  point: Vector3
): { readonly s: number; readonly ahead: Vector3 } => {
  const i = way.reduce(
    (best, p, k) =>
      p.distanceTo(point) < way[best]!.distanceTo(point) ? k : best,
    0
  )
  const [a, b] = [
    way[Math.max(0, i - 1)]!,
    way[Math.min(way.length - 1, i + 1)]!,
  ]
  return { s: lengths(way)[i]!, ahead: b.clone().sub(a).normalize() }
}
/** on the cable in the recorder box */
export const spotInside = (point: Vector3) => spotOn(INSIDE, point)

/** from the outlet to the notch */
const between = ({ bend, rest, end }: Lie): Way => {
  const at = bend * (BENT.length - 1)
  const k = Math.min(BENT.length - 2, Math.floor(at))
  return towards(
    towards(BENT[k]!, BENT[k + 1]!, at - k),
    towards(laid('table'), laid('hand'), clamp(end.z / WAYS.hub.lift)),
    rest
  )
}

/** the cable from the plug at the computer to the plug at the hub */
export const cableAt = (lie: Lie, hub: Matrix4): Way => {
  const { lay, hang, raise, loose, start, end } = lie
  const inside = INSIDE.map((point, i) => {
    const s = FAR[i]!
    const up = WAIT * smooth((s - lay * OUTLET) / SLOPE)
    const held =
      ABOVE *
      smooth(span(s, 0, 5)) *
      (1 - smooth(span(s, 12, 30))) *
      (1 - smooth(span(lay, 0, 0.2)))
    return point
      .clone()
      .add(start)
      .add(raisedAt(s, raise).at)
      .add(new Vector3(0, outward(s, up), up + held))
  })
  const moved = inside.at(-1)!.clone().sub(INSIDE.at(-1)!)
  const way = between(lie)
  const notch = NOTCH.map((point) => point.clone().add(end).applyMatrix4(hub))
  const pull = notch[0]!.clone().sub(way.at(-1)!)
  const goes = [
    ...way.map((point, i) =>
      point.clone().addScaledVector(pull, smooth(i / (COUNT - 1)))
    ),
    ...notch.slice(1),
  ].map((point, i, all) =>
    point
      .lerp(share(BESIDE, i / (all.length - 1)), loose)
      .addScaledVector(moved, 1 - smooth(i / (COUNT - 1)) * (1 - loose))
  )
  const all = [...inside, ...goes.slice(1)]
  if (!hang) return all
  // on its way it goes round the computer
  const bow = 24 * Math.sin(Math.PI * hang)
  return all.map((point, i) =>
    point
      .lerp(share(HANGING, i / (all.length - 1)).add(start), hang)
      .add(new Vector3(0, bow * smooth(i / 8), 0))
  )
}
/** in the clip the cable is a little thinner. held: 0: it is not in it yet */
export const cableSize =
  (held: number) =>
  ({ x, z }: Vector3): number => {
    const { clip, clipped, size } = WAYS.cable
    const [low = 0, high = 0] = clipped
    return x > low && x < high && z < -19.5 ? mix(size, clip, held) : size
  }
/** where the second plug is when it lies beside the recorder box */
export const PLUG_BESIDE = ((): Matrix4 => {
  const [end, before] = [BESIDE.at(-1)!, BESIDE.at(-2)!]
  const cable = NOTCH.at(-2)!.clone().sub(NOTCH.at(-1)!).setZ(0).normalize()
  const out = before.clone().sub(end).setZ(0).normalize()
  const turn = Math.atan2(out.y, out.x) - Math.atan2(cable.y, cable.x)
  const place = new Matrix4().makeRotationZ(turn)
  return place.setPosition(
    end.clone().sub(NOTCH.at(-1)!.clone().applyMatrix4(place))
  )
})()

// ---------------------------------------------------------------- thin wires and the cables of the hands
/** one piece of a thin wire whose first end is pulled away by `by` */
export const wireAt = (name: string, piece: number, by: Vector3): Way => {
  const way = vecs(WAYS.wires[name]?.[piece]?.[1] ?? [])
  // the end of the antenna's wire lies in the corner of the box and stays there
  const loose = name.startsWith('power') ? 0.92 : 0.5
  // only the wire itself bends. Its bare ends go with what they are soldered to
  if (piece === 1) return way.map((point) => point.add(by))
  if (piece === 2) return way
  const far = lengths(way)
  const all = far.at(-1) || 1
  return way.map((point, i) =>
    point.addScaledVector(by, 1 - smooth((far[i]! / all - 0.04) / loose))
  )
}

export type Side = 'left' | 'right'
const HANDS: Readonly<Record<Side, Way>> = {
  left: fair(vecs(WAYS.hands.left), 4),
  right: fair(vecs(WAYS.hands.right), 4),
}
/** The cable of a hand stands up from right behind its plug, is straight at its two ties and comes down again farther on. 0 to 1 */
const steep = (s: number): number =>
  smooth(span(s, 2, 8.5)) * (1 - smooth(span(s, 34, 100)))
/** Every point of that cable and how much steeper it is there, in the axes of the hub box. plug: how its plug is moved, up: degrees */
const handBy = (side: Side, plug: Matrix4, up: number): readonly Lean[] => {
  const way = HANDS[side]
  const far = lengths(way)
  const tilt = Math.asin(
    clamp(new Vector3(-1, 0, 0).transformDirection(plug).z, -1, 1)
  )
  const angles = far.map(
    (s) => tilt * (1 - smooth(span(s, 34, 100))) + rad(up) * steep(s)
  )
  const at = way[0]!.clone().applyMatrix4(plug)
  return way.map((point, i) => {
    if (i) {
      const step = point.clone().sub(way[i - 1]!)
      const long = step.length()
      const flat = Math.hypot(step.x, step.y)
      const angle = Math.atan2(step.z, flat) + (angles[i]! + angles[i - 1]!) / 2
      const ahead = (long * Math.cos(angle)) / flat
      at.x += step.x * ahead
      at.y += step.y * ahead
      at.z += long * Math.sin(angle)
    }
    // its far end stays where it is
    const home = smooth(span(far[i]!, 90, 220))
    return { at: at.clone().lerp(point, home), steeper: angles[i]! }
  })
}
export const handAt = (side: Side, plug: Matrix4, up: number): Way =>
  handBy(side, plug, up).map(({ at }) => at)
/** the same at a tie that is `s` from the plug */
export const handLean = (
  side: Side,
  s: number,
  plug: Matrix4,
  up: number
): Lean => {
  const way = HANDS[side]
  const far = lengths(way)
  const i = Math.max(
    1,
    far.findIndex((one) => one >= s)
  )
  const u = span(s, far[i - 1]!, far[i]!)
  const all = handBy(side, plug, up)
  const [a, b] = [all[i - 1]!, all[i]!]
  return {
    at: a.at
      .clone()
      .lerp(b.at, u)
      .sub(way[i - 1]!.clone().lerp(way[i]!, u)),
    steeper: mix(a.steeper, b.steeper, u),
  }
}
/** on the cable of a hand */
export const spotOnHand = (side: Side, point: Vector3) =>
  spotOn(HANDS[side], point)
