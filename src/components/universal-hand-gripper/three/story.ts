import { Vector3 } from 'three'
import type { Stand } from './acts'
import { blend } from './blend'
import { clamp, mix, smooth, span } from './ease'
import type { Rig, Turn } from './rig'
import { between, type Stage, type View } from './stage'

/** How everything stands and looks at one moment. All by the names of the parts */
export interface State {
  readonly stand: Stand
  /** how far a part is from its place */
  readonly off?: (name: string) => Vector3 | undefined
  readonly turned?: (name: string) => Turn | undefined
  /** how much of a part is seen */
  readonly alpha: (name: string) => number
  /** 0: its own colour, 1: paler */
  readonly pale?: (name: string) => number
  /** 1: orange */
  readonly mark?: (name: string) => number
}

/** What is seen while one text stands beside the picture */
export interface Scene {
  /** p: how far it has gone, 0 to 1. What moves by itself moves by `seconds`, and only as far as `share` says: it comes and goes with its scene */
  readonly state: (p: number, seconds: number, share: number) => State
  /** from where it is seen. Without it nothing is there to see */
  readonly look?: () => View
  /** something moves by itself */
  readonly live?: boolean
  /** these don't travel here from the scene before: they vanish there and appear here */
  readonly fresh?: (name: string) => boolean
}

/** A row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2 */
export interface Story {
  /** puts everything where it is at q. True: the picture goes on moving by itself */
  readonly show: (q: number, seconds: number) => boolean
  /** works out from where every scene is seen, one after another. Each takes a moment */
  readonly views: Iterable<View | undefined>
}

/** nothing to see: a drawing stands in the place of the model */
export const BLANK: Scene = { state: () => ({ stand: {}, alpha: () => 0 }) }

/** the scene that q lies in, how far it has played, and how far it has turned into the next one */
export const at = (
  q: number,
  scenes: number
): {
  readonly scene: number
  readonly p: number
  readonly pass: number
} => {
  const scene = clamp(Math.floor(q / 2), 0, scenes - 1)
  const on = q - 2 * scene
  return {
    scene,
    p: clamp(on),
    pass: scene === scenes - 1 ? 0 : clamp(on - 1),
  }
}

/** the wires of the joint boards leave the camera box in one step to the front and in the next one to the sides */
const ON_WIRES = /^(inner_|joint_[ab]$|lead_plug_)/

/** how a part looks: how much of it is seen, how much paler it is, how much orange */
interface Seen {
  readonly alpha: number
  readonly pale: number
  readonly mark: number
}
const lookIn = ({ alpha, pale, mark }: State, name: string): Seen => ({
  alpha: alpha(name),
  pale: pale?.(name) ?? 0,
  mark: mark?.(name) ?? 0,
})
/** which of two scenes puts a part in its place while one turns into the other */
type Whose = 'here' | 'there' | 'both'

/** Everything at q: puts the parts in their places and says how they look */
export const pose = (
  rig: Rig,
  scenes: readonly Scene[],
  q: number,
  seconds = 0
): ReadonlyMap<string, Seen> => {
  const { scene, p, pass } = at(q, scenes.length)
  const there = pass > 0 ? scenes[scene + 1] : undefined
  const s = smooth(pass)
  const a = scenes[scene].state(p, seconds, 1 - s)
  const b = there?.state(0, seconds, s)
  if (!there || !b) {
    const looks = new Map(rig.names.map((name) => [name, lookIn(a, name)]))
    rig.arrange(a.stand, a.off, a.turned, (name) => {
      const look = looks.get(name)
      return !!look && look.alpha > 0
    })
    return looks
  }

  const [out, next] = [a.stand.lie?.through, b.stand.lie?.through]
  const turnsOver = !!out && !!next && out !== next
  const all = new Map(
    rig.names.map((name): readonly [string, Seen & { whose: Whose }] => {
      const [now, then] = [lookIn(a, name), lookIn(b, name)]
      const stays = now.alpha > 0 && then.alpha > 0
      const jumps = there.fresh?.(name) || (turnsOver && ON_WIRES.test(name))
      if (stays && !jumps)
        return [
          name,
          {
            whose: 'both',
            alpha: mix(now.alpha, then.alpha, s),
            pale: mix(now.pale, then.pale, s),
            mark: mix(now.mark, then.mark, s),
          },
        ]
      // it vanishes where it is, or appears where it will be
      const old = stays ? s < 0.5 : now.alpha > 0
      const look = old ? now : then
      const seen = smooth(old ? 1 - span(s, 0, 0.5) : span(s, 0.5, 1))
      return [
        name,
        { ...look, alpha: look.alpha * seen, whose: old ? 'here' : 'there' },
      ]
    })
  )
  const put = (whose: Whose, { stand, off, turned }: Omit<State, 'alpha'>) => {
    const mine = (name: string): boolean => {
      const part = all.get(name)
      return part?.whose === whose && part.alpha > 0
    }
    if (rig.names.some(mine)) rig.arrange(stand, off, turned, mine)
  }
  put('here', a)
  put('there', b)
  put('both', {
    stand: blend(rig, a.stand, b.stand, s),
    off: (name) => {
      const [from, to] = [a.off?.(name), b.off?.(name)]
      return from || to
        ? new Vector3().lerpVectors(from ?? NOWHERE, to ?? NOWHERE, s)
        : undefined
    },
  })
  return all
}
const NOWHERE = new Vector3()

/** Draws the scene at q */
export const tell = (
  rig: Rig,
  stage: Stage,
  scenes: readonly Scene[]
): Story => {
  const views = new Map<number, View | undefined>()
  const viewOf = (i: number): View | undefined => {
    if (!views.has(i)) views.set(i, scenes[i]?.look?.())
    return views.get(i)
  }
  return {
    show: (q, seconds) => {
      const { scene, pass } = at(q, scenes.length)
      const [from, to] = [
        viewOf(scene),
        pass > 0 ? viewOf(scene + 1) : undefined,
      ]
      const eye = from && to ? between(from, to, smooth(pass)) : (from ?? to)
      if (eye) stage.look(eye)
      for (const [name, { alpha, pale, mark }] of pose(
        rig,
        scenes,
        q,
        seconds
      )) {
        const look = rig.look(name)
        look?.fade(alpha)
        look?.pale(pale)
        look?.mark(mark)
      }
      return (
        (scenes[scene]?.live ?? false) ||
        (pass > 0 && (scenes[scene + 1]?.live ?? false))
      )
    },
    views: {
      *[Symbol.iterator]() {
        for (const i of scenes.keys()) yield viewOf(i)
      },
    },
  }
}
