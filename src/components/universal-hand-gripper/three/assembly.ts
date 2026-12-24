import { Matrix4, Vector3 } from 'three'
import build from '../data/build.json'
import { breathe, clamp, mix, settle, smooth, span } from './ease'
import type { Kit } from './kit'
import { LINKAGE } from './linkage'
import {
  place,
  playing,
  pointsOf,
  setOpening,
  type Move3,
  type Story,
} from './story'
import { between, view, type Stage, type Triple, type View } from './stage'

interface Move {
  readonly add: readonly string[]
  readonly on: string
  readonly way: readonly number[]
  readonly far: number
  readonly turn: boolean
  /** no new part: these slide along the rail to so many mm from their place */
  readonly slide?: Readonly<Record<string, number>>
}

/** how one step of the page is shown */
export interface StepView {
  /** steps of the tested build list that it covers */
  readonly build: readonly number[]
  readonly from: Triple
  readonly up: Triple
  /** parts that must be in the picture. Default: what is added, and what it goes on */
  readonly focus?: readonly string[]
  readonly room?: number
  /** opening per jaw, if not as drawn */
  readonly open?: number
  /** close and open the jaws once at the end */
  readonly test?: boolean
}

interface Slot {
  readonly begin: number
  readonly end: number
  readonly on: string
  readonly way: Vector3
  readonly far: number
  /** middle of a screw that turns */
  readonly spin: Vector3 | undefined
}

interface Slide {
  readonly begin: number
  readonly end: number
  readonly to: number
}

const GROUND = 'left'
const COPY = 0.16
const TURNS = 3
/** Pulled apart, a part stands at this share of its way (60 mm of it at most). tools/check_paths.py makes sure that nothing crosses */
const APART = [
  [/^pad/, 0.25],
  [/^crank_screw/, 0.39],
  [/screw/, 0.56],
  [/./, 0.72],
] as const

const flat = (move: Move): Vector3 =>
  new Vector3(move.way[0], move.way[1], move.way[2])

/** a point on the axis of a screw: middle of its outline, seen along the axis */
const axisOf = (points: readonly number[], way: Vector3): Vector3 => {
  const u = new Vector3(
    Math.abs(way.x) < 0.8 ? 1 : 0,
    Math.abs(way.x) < 0.8 ? 0 : 1,
    0
  )
    .cross(way)
    .normalize()
  const v = way.clone().cross(u)
  const middle = (axis: Vector3): number => {
    let low = Infinity
    let high = -Infinity
    for (let i = 0; i < points.length; i += 3) {
      const at =
        (points[i] ?? 0) * axis.x +
        (points[i + 1] ?? 0) * axis.y +
        (points[i + 2] ?? 0) * axis.z
      low = Math.min(low, at)
      high = Math.max(high, at)
    }
    return (low + high) / 2
  }
  return u
    .clone()
    .multiplyScalar(middle(u))
    .add(v.clone().multiplyScalar(middle(v)))
}

/** step 0 is the whole tool pulled apart, steps 1 to n put it together */
export const assembly = (
  kit: Kit,
  stage: Stage,
  steps: readonly StepView[],
  calm: boolean
): Story => {
  const plan =
    (build as unknown as Record<string, readonly (readonly Move[])[]>)[
      kit.tool
    ] ?? []
  const slots = new Map<string, Slot>()
  const slides = new Map<string, Slide[]>()
  const added: string[][] = [[]]
  const bases: string[][] = [[]]

  steps.forEach((step, index) => {
    const start = 2 * (index + 1)
    const moves = step.build.flatMap((i) => plan[i] ?? [])
    // copies of one part follow each other, different parts of one move go together
    const unit = moves.map(
      (move) =>
        new Set(move.add.map((name) => name.replace(/(_[ab])?_\d$/, ''))).size >
        1
    )
    const lengths = moves.map((move, m) =>
      move.slide
        ? 0.45
        : (move.turn ? 0.85 : 1) + (unit[m] ? 0 : COPY * (move.add.length - 1))
    )
    const total =
      (lengths.reduce((sum, length) => sum + length, 0) || 1) /
      (step.test ? 0.6 : 0.92)
    let clock = 0
    moves.forEach((move, m) => {
      const way = flat(move)
      const single = move.turn ? 0.85 : 1
      move.add.forEach((name, copy) => {
        const begin = clock + (unit[m] ? 0 : COPY * copy)
        slots.set(name, {
          begin: start + begin / total,
          end: start + (begin + single) / total,
          on: move.on === 'right' && !/nut|tag/.test(name) ? GROUND : move.on,
          way,
          far: move.far,
          spin: move.turn
            ? axisOf(kit.parts.get(name)?.points ?? [], way)
            : undefined,
        })
      })
      for (const [name, to] of Object.entries(move.slide ?? {})) {
        const list = slides.get(name) ?? []
        list.push({
          begin: start + clock / total,
          end: start + (clock + (lengths[m] ?? 0)) / total,
          to,
        })
        slides.set(name, list)
      }
      clock += lengths[m] ?? 0
    })
    added.push(moves.flatMap((move) => move.add))
    bases.push(moves.flatMap((move) => (move.on ? [move.on] : [])))
  })

  /** the part, what it sits on, what that sits on, ... */
  const chain = (name: string): readonly string[] => {
    const all = [name]
    for (let next = slots.get(name)?.on; next; next = slots.get(next)?.on)
      all.push(next)
    return all
  }
  const chains = new Map(
    [...kit.parts.keys()].map((name) => [name, chain(name)])
  )
  const waits = (name: string, scene: number): boolean =>
    (slots.get(name)?.begin ?? 0) >= 2 * scene + 1

  /** steps done in the hand: parts are put on something that is not on the tool yet */
  const roots = bases.map(
    (on, scene) =>
      new Set(
        on.flatMap((base) =>
          (chains.get(base) ?? [])
            .filter((name) => waits(name, scene))
            .slice(0, 1)
        )
      )
  )
  const rootOf = (name: string, scene: number): number =>
    (chains.get(name) ?? []).findIndex(
      (link) => roots[scene]?.has(link) ?? false
    )

  const arrives = (name: string, q: number): number => {
    const slot = slots.get(name)
    return slot
      ? smooth(span(q, slot.begin, slot.begin + 0.3 * (slot.end - slot.begin)))
      : 1
  }
  const seen = (name: string, scene: number, q: number): number => {
    if (scene === 0) return 1
    const links = chains.get(name) ?? []
    const root = roots[scene]?.size ? rootOf(name, scene) : links.length
    return root < 0
      ? 0
      : links
          .slice(0, root)
          .reduce((least, link) => Math.min(least, arrives(link, q)), 1)
  }

  const offset = (name: string, q: number, out: Vector3): Vector3 => {
    out.set(0, 0, 0)
    for (const link of chains.get(name) ?? []) {
      const slot = slots.get(link)
      if (slot)
        out.addScaledVector(
          slot.way,
          slot.far *
            (1 - (slot.spin ? clamp : settle)(span(q, slot.begin, slot.end)))
        )
      const slid = slides.get(link)
      if (slid)
        out.y += slid.reduce(
          (at, { begin, end, to }) => mix(at, to, smooth(span(q, begin, end))),
          0
        )
    }
    return out
  }
  const apart = (name: string, amount: number, out: Vector3): Vector3 => {
    out.set(0, 0, 0)
    for (const link of chains.get(name) ?? []) {
      const slot = slots.get(link)
      const share = APART.find(([pattern]) => pattern.test(link))?.[1] ?? 0
      if (slot)
        out.addScaledVector(slot.way, Math.min(slot.far, 60) * share * amount)
    }
    return out
  }

  /** the step in which a part gets to the tool. What was put on it in the hand comes along with it */
  const step = new Map(
    added.flatMap((list, scene) => list.map((name) => [name, scene] as const))
  )
  const since = new Map(
    [...chains].map(([name, links]) => [
      name,
      Math.max(...links.map((link) => step.get(link) ?? 0)),
    ])
  )
  const old = (name: string, scene: number): number =>
    scene > (since.get(name) ?? 0) ? 1 : 0

  const names = [...kit.parts.keys()].filter((name) => name !== 'motor')
  const { drawn, travel, shut: closed } = LINKAGE[kit.tool]
  const cloud = (
    list: readonly string[],
    open: number,
    move?: Move3
  ): number[] => pointsOf(kit, list, open, move)

  const views: readonly View[] = [
    view(
      [0.62, 0.72, 0.3],
      [1, 0, 0],
      cloud(names, drawn, (name, out) => apart(name, 1, out))
    ),
    ...steps.map((step, index) => {
      const scene = index + 1
      const list = step.focus ?? [
        ...(added[scene] ?? []),
        ...(bases[scene] ?? []),
      ]
      const end = 2 * scene + 1
      const open = step.open ?? drawn
      const at = (name: string, out: Vector3): Vector3 => offset(name, end, out)
      const visible = names.filter(
        (name) => name !== 'cable' && seen(name, scene, end) > 0.5
      )
      return view(
        step.from,
        step.up,
        cloud(list, open, at),
        step.room ?? 1.15,
        [
          ...cloud(visible, open, at),
          ...(scene === steps.length ? cloud(visible, travel, at) : []),
        ]
      )
    }),
  ]
  const openings = [drawn, ...steps.map((step) => step.open ?? drawn)]
  const scenes = steps.length + 1
  const last = 2 * scenes - 1
  const plugged = [...slots.entries()].find(([name]) => name === 'camera')?.[1]
  const tests = steps.flatMap((step, index) =>
    step.test ? [2 * (index + 1)] : []
  )
  kit.parts.get('motor')?.fade(0)
  const by = new Vector3()
  const spread = new Vector3()
  const turn = new Matrix4()

  return {
    scenes,
    show: (q, seconds) => {
      const { scene, next, pass } = place(q, scenes)
      const soft = smooth(pass)
      const here = views[scene]
      const there = views[next]
      if (here && there)
        stage.look(
          between(here, there, scene === 0 ? smooth(span(pass, 0.3, 1)) : soft)
        )

      const live = calm ? 0 : smooth(span(q, last - 0.06, last))
      const rest = mix(openings[scene] ?? drawn, openings[next] ?? drawn, soft)
      const shut = tests.reduce(
        (most, start) =>
          Math.max(
            most,
            Math.sin(Math.PI * smooth(span(q, start + 0.64, start + 0.98))) ** 2
          ),
        0
      )
      const put = setOpening(
        kit,
        mix(
          mix(rest, closed, shut),
          mix(closed, travel, breathe(seconds)),
          live
        )
      )
      kit.plug(
        q < 2
          ? 1 - soft
          : plugged
            ? smooth(span(q, plugged.begin - 0.1, plugged.end))
            : 1
      )

      for (const name of names) {
        const part = kit.parts.get(name)
        if (!part) continue
        const after = seen(name, next, Math.max(q, 2 * next))
        // the pulled-apart tool: first the parts go that are not needed, then the others move
        const change =
          scene === 0 && after === 0 ? smooth(span(pass, 0, 0.36)) : soft
        part.fade(
          mix(
            seen(name, scene, Math.min(q, 2 * scene + 1)),
            after,
            next === scene ? 0 : change
          )
        )
        if (!part.group.visible) continue
        // what is new stands out, at the end everything has its own colour
        part.pale(
          mix(old(name, scene), old(name, next), soft) *
            (1 - smooth(span(q, last - 0.3, last - 0.05)))
        )
        put(name)
        const slot = slots.get(name)
        if (scene === 0) {
          // from pulled apart to the first step. Everything else fades where it is
          apart(name, 1 - 0.12 * playing(q, 0), by)
          if (pass > 0.3 && seen(name, 1, 2) > 0)
            by.lerp(offset(name, 2, spread), smooth(span(pass, 0.3, 1)))
        } else offset(name, q, by)
        if (slot?.spin && scene > 0) {
          const angle =
            2 * Math.PI * TURNS * (1 - span(q, slot.begin, slot.end))
          turn.makeRotationAxis(slot.way, angle)
          const pivot = slot.spin
          // about its own axis, wherever the jaws have taken it
          part.group.matrix.multiply(
            new Matrix4()
              .makeTranslation(pivot)
              .multiply(turn)
              .multiply(new Matrix4().makeTranslation(pivot.clone().negate()))
          )
        }
        part.group.matrix.premultiply(turn.makeTranslation(by))
        part.group.matrixWorldNeedsUpdate = true
      }
      return live > 0
    },
  }
}
