import { Matrix4, Quaternion, Vector3 } from 'three'
import plan from '../data/motion.json'
import { clamp, mix, smooth, span } from './ease'
import type { Kit } from './kit'
import { between, fit, type Triple, type View } from './stage'

/** The tested build plan of the device, written by a script from the design files.
 *  Millimetres in the axes of the finished device: x to the wearer's left, y up, z forward. Times are shares of a step. */
interface Add {
  readonly parts: readonly string[]
  /** 'bend': wires and what hangs on them. They go from the bend `far` to the one of the step (see `bent` and Pose) */
  readonly by: string
  /** it comes from this side, from so far away */
  readonly from: readonly number[]
  readonly far: number
  /** goes in beside its place, then moves over by this much */
  readonly slide: readonly number[]
  readonly deep: number
  readonly turns: number
  readonly time: readonly number[]
  /** taken out again at the end of the step, from and until these times */
  readonly out?: readonly number[]
}
interface Seen {
  readonly at: number
  readonly turn: readonly number[]
  readonly centre: readonly number[]
  readonly across: number
  readonly tall: number
}
interface Step {
  readonly seconds: number
  readonly show: Readonly<Record<string, number>>
  readonly add: readonly Add[]
  /** wires, and what hangs on them, that are bent all through the step (see Pose) */
  readonly bent?: Readonly<Record<string, number>>
  /** screws and nuts, drawn in orange */
  readonly small: readonly string[]
  /** parts the step is about. Without it: what is added, or everything */
  readonly about?: readonly string[]
  readonly views: readonly Seen[]
  /** parts that must be in the picture, where the view of the plan does not suit this page */
  readonly fit?: { readonly parts: readonly string[]; readonly room: number }
  /** pieces that are not joined yet lie elsewhere */
  readonly loose: readonly {
    readonly parts: readonly string[]
    readonly turn: readonly number[]
    readonly move: readonly number[]
  }[]
}
interface Apart {
  readonly parts: readonly string[]
  readonly level: number
  readonly from: readonly number[]
  readonly out: number
  readonly slide: readonly number[]
}
interface Plan {
  readonly steps: readonly Step[]
  readonly apart: readonly Apart[]
  /** Parts that hang on wires: one place for every shape that the 3D file has for these wires. A part turns about a point, then moves */
  readonly hangs: Readonly<
    Record<
      string,
      {
        readonly about: readonly number[]
        readonly turns: readonly (readonly number[])[]
        readonly moves: readonly (readonly number[])[]
      }
    >
  >
  readonly pivots: Readonly<Record<string, readonly number[]>>
  readonly groups: Readonly<Record<string, string>>
}

export const PLAN = plan as unknown as Plan
export const STEPS = PLAN.steps.length

const vec = (list: readonly number[]): Vector3 =>
  new Vector3(...(list as Triple))
const turnOf = (list: readonly number[]): Quaternion =>
  new Quaternion(...(list as [number, number, number, number]))

/** where a part is at one moment */
export interface Pose {
  readonly alpha: number
  /** place of its middle */
  readonly middle: Vector3
  readonly turn: Quaternion
  /** 0: own colour, 1: paler */
  readonly pale: number
  readonly mark: number
  /** How far wires are bent, and how far the part that hangs on them is from its own place. 0: not at all. Both always have the same value, so that no wire comes off */
  readonly bend: number
}

/** how far an added part still is from its place, `f` of its way in */
const wayIn = (add: Add, f: number, out: Vector3): number => {
  const slides = add.slide.some((v) => v !== 0)
  const g = slides ? clamp(f / 0.6) : f
  const left =
    add.by === 'screw'
      ? g < 0.5
        ? mix(add.far, add.deep, smooth(g / 0.5))
        : add.deep * (2 - 2 * g)
      : add.far * (1 - smooth(g))
  out.addScaledVector(vec(add.from), left)
  if (slides) out.addScaledVector(vec(add.slide), 1 - smooth((f - 0.6) / 0.4))
  return left
}

export interface Motion {
  /** pose of a part at the share `f` of step k */
  readonly at: (name: string, k: number, f: number) => Pose
  /** pose of a part when the device is pulled apart. 0: together, 1: apart */
  readonly apart: (name: string, amount: number) => Pose
  readonly view: (k: number, f: number) => View
}

const levels = 1 + Math.max(...PLAN.apart.map((a) => a.level))

export const motionOf = (kit: Kit): Motion => {
  const middleOf = (name: string): Vector3 =>
    kit.bodies.get(name)?.middle ?? new Vector3()
  const adds = PLAN.steps.map(({ add }) => {
    const by = new Map<string, readonly Add[]>()
    for (const a of add)
      for (const part of a.parts) by.set(part, [...(by.get(part) ?? []), a])
    return by
  })
  const loose = PLAN.steps.map(
    (step) =>
      new Map(
        step.loose.flatMap(({ parts, turn, move }) =>
          parts.map(
            (part) => [part, { turn: turnOf(turn), move: vec(move) }] as const
          )
        )
      )
  )
  const about = PLAN.steps.map(
    ({ add, about: given }) =>
      new Set(given ?? add.flatMap(({ parts }) => parts))
  )
  const outward = new Map<string, readonly Apart[]>()
  for (const a of PLAN.apart)
    for (const part of a.parts)
      outward.set(part, [...(outward.get(part) ?? []), a])
  const at = (name: string, k: number, f: number): Pose => {
    const step = PLAN.steps[k]
    const since = step.show[name]
    const middle = middleOf(name).clone()
    const turn = new Quaternion()
    const own = adds[k].get(name) ?? []
    let alpha = since === undefined ? 0 : 1
    const bent = step.bent?.[name] ?? 0
    let bend = bent
    for (const add of own) {
      const [start, end] = add.time
      if (add.by === 'bend') {
        bend = mix(add.far, bent, smooth(span(f, start, end)))
        continue
      }
      const back = add.out ? 1 - span(f, add.out[0], add.out[1]) : 1
      const left = wayIn(add, Math.min(span(f, start, end), back), middle)
      if (since === start)
        alpha = Math.min(
          smooth(span(f, start, mix(start, end, 0.3))),
          add.out ? smooth(back / 0.3) : 1
        )
      if (add.by === 'screw')
        turn.setFromAxisAngle(
          vec(add.from),
          2 * Math.PI * add.turns * Math.min(left / add.deep, 1.6)
        )
    }
    const lies = loose[k].get(name)
    if (lies) {
      middle.applyQuaternion(lies.turn).add(lies.move)
      turn.premultiply(lies.turn)
    }
    return {
      alpha,
      middle,
      turn,
      pale: !about[k].size || about[k].has(name) ? 0 : 1,
      mark: step.small.includes(name) ? 1 : 0,
      bend,
    }
  }

  const views = PLAN.steps.map((step, k) =>
    step.views.map((seen) => {
      const turn = turnOf(seen.turn)
      return {
        at: seen.at,
        view: step.fit
          ? fit(
              turn,
              cloud(kit, step.fit.parts, (name) => at(name, k, 1)),
              step.fit.room
            )
          : {
              turn,
              centre: vec(seen.centre),
              across: seen.across,
              tall: seen.tall,
            },
      }
    })
  )

  return {
    at,
    apart: (name, amount) => {
      const middle = middleOf(name).clone()
      for (const { from, out, slide, level } of outward.get(name) ?? []) {
        const g = clamp(amount * levels - level)
        const slides = slide.some((v) => v !== 0)
        middle.addScaledVector(
          vec(from),
          out * (slides ? clamp((g - 0.3) / 0.7) : g)
        )
        if (slides) middle.addScaledVector(vec(slide), clamp(g / 0.3))
      }
      return {
        alpha: 1,
        middle,
        turn: new Quaternion(),
        pale: 0,
        mark: 0,
        bend: 0,
      }
    },
    view: (k, f) => {
      const [first, ...later] = views[k]
      const turnTime = 0.9 / PLAN.steps[k].seconds
      return later.reduce(
        (seen, { at, view }) =>
          between(seen, view, smooth(span(f, at, at + turnTime))),
        first.view
      )
    },
  }
}

/** between two poses. A part that is only in one of them stays where that one has it */
export const blend = (a: Pose, b: Pose, amount: number): Pose => {
  const alone = a.alpha === 0 ? b : b.alpha === 0 ? a : undefined
  return {
    alpha: mix(a.alpha, b.alpha, amount),
    middle: alone?.middle ?? a.middle.clone().lerp(b.middle, amount),
    turn: alone?.turn ?? a.turn.clone().slerp(b.turn, amount),
    pale: alone?.pale ?? mix(a.pale, b.pale, amount),
    mark: alone?.mark ?? mix(a.mark, b.mark, amount),
    bend: alone?.bend ?? mix(a.bend, b.bend, amount),
  }
}

/** how far a part is from its own place while the wires that hold it are bent */
const hung = (name: string, bend: number): Matrix4 => {
  const way = PLAN.hangs[name]
  const matrix = new Matrix4()
  if (!way || !bend) return matrix
  const { about, turns, moves } = way
  const at = bend * (moves.length - 1)
  const i = Math.min(moves.length - 2, Math.floor(at))
  const turn = turnOf(turns[i]).slerp(turnOf(turns[i + 1]), at - i)
  const point = vec(about)
  return matrix.makeRotationFromQuaternion(turn).setPosition(
    vec(moves[i])
      .lerp(vec(moves[i + 1]), at - i)
      .add(point)
      .sub(point.clone().applyQuaternion(turn))
  )
}

const there = new Matrix4()
const back = new Matrix4()

/** puts a part where its pose says, turned about its own middle */
export const put = (kit: Kit, name: string, pose: Pose): void => {
  const body = kit.bodies.get(name)
  if (!body) return
  body.fade(pose.alpha)
  if (!body.group.visible) return
  body.pale(pose.pale)
  body.mark(pose.mark)
  body.bend(pose.bend)
  body.group.matrix
    .copy(there.makeTranslation(pose.middle))
    .multiply(back.makeRotationFromQuaternion(pose.turn))
    .multiply(
      back.makeTranslation(-body.middle.x, -body.middle.y, -body.middle.z)
    )
    .multiply(hung(name, pose.bend))
  body.group.matrixWorldNeedsUpdate = true
}

/** all points of some parts (x, y, z, x, ...) in their poses */
export const cloud = (
  kit: Kit,
  names: Iterable<string>,
  poseOf: (name: string) => Pose
): number[] => {
  const point = new Vector3()
  return [...names].flatMap((name) => {
    const body = kit.bodies.get(name)
    if (!body) return []
    const { middle, turn, bend } = poseOf(name)
    const hangs = hung(name, bend)
    const out: number[] = []
    for (let i = 0; i < body.points.length; i += 3)
      point
        .fromArray(body.points, i)
        .applyMatrix4(hangs)
        .sub(body.middle)
        .applyQuaternion(turn)
        .add(middle)
        .toArray(out, i)
    return out
  })
}
