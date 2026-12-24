import {
  type BufferGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from 'three'
import { ease, mix, smooth } from './ease'
import type { Kit } from './kit'
import { STRIPS, type StripName } from './sheet'
import { between, type Stage, type View } from './stage'
import { DONE, type StripState } from './strip'

/** A story is a row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2. */
export interface Story {
  readonly scenes: number
  /** puts everything where it belongs. True: the picture keeps moving on its own */
  readonly show: (q: number, seconds: number) => boolean
}

/** where something is, measured from its place on the glove, and how much of it is seen */
export interface Put {
  readonly alpha?: number
  readonly at?: Vector3
  readonly turn?: Quaternion
  /** share of a wire that is drawn, or of a seam that is sewn */
  readonly done?: number
}

export interface Scene {
  readonly view: View
  /** p: progress of the scene, 0 to 1 */
  readonly put: (name: string, p: number) => Put
  readonly strip?: (name: StripName, p: number) => StripState
}

export const GONE: Put = { alpha: 0 }
export const HERE: Put = {}

const ZERO = new Vector3()
const STILL = new Quaternion()

/** the scene that q lies in, how far it has played, and how far it has turned into the next one */
export const place = (
  q: number,
  scenes: number
): { readonly scene: number; readonly p: number; readonly pass: number } => {
  const scene = Math.min(scenes - 1, Math.max(0, Math.floor(q / 2)))
  const on = q - 2 * scene
  return {
    scene,
    p: Math.min(1, Math.max(0, on)),
    pass: scene === scenes - 1 ? 0 : Math.min(1, Math.max(0, on - 1)),
  }
}

/** share of scene i in the picture: 1 while it plays, less while it comes and goes */
export const share = (q: number, i: number): number =>
  q < 2 * i ? smooth(q - 2 * i + 1) : 1 - smooth(q - 2 * i - 1)

const mixed = (a: StripState, b: StripState, s: number): StripState => ({
  shape: {
    bend: mix(a.shape.bend, b.shape.bend, s),
    roll: mix(a.shape.roll, b.shape.roll, s),
    flap: mix(a.shape.flap, b.shape.flap, s),
    pack: mix(a.shape.pack, b.shape.pack, s),
  },
  fold: mix(a.fold, b.fold, s),
  plug: mix(a.plug, b.plug, s),
})

/** draws the scene at q. The end of one scene and the beginning of the next one are blended */
export const perform = (
  kit: Kit,
  stage: Stage,
  scenes: readonly Scene[],
  q: number
): void => {
  const { scene, p, pass } = place(q, scenes.length)
  const here = scenes[scene]
  if (!here) return
  const there = pass > 0 ? (scenes[scene + 1] ?? here) : here
  const s = there === here ? 0 : smooth(pass)
  stage.look(s ? between(here.view, there.view, s) : here.view)

  for (const name of STRIPS) {
    const strip = kit.strips.get(name)
    const seen = (one: Scene, t: number): boolean =>
      (one.put(`flex_${name}`, t).alpha ?? 1) > 0
    // what cannot be seen is not worked out. A strip that comes or goes keeps its shape while it does
    const [now, then] = [seen(here, p), s > 0 && seen(there, 0)]
    if (!now && !then) continue
    const a = (now ? here : there).strip?.(name, now ? p : 0) ?? DONE
    const b = (then ? there : here).strip?.(name, then ? 0 : p) ?? DONE
    strip?.set(now && then && s ? mixed(a, b, s) : now ? a : b)
  }

  for (const [name, piece] of kit.pieces) {
    const a = here.put(name, p)
    const b = s ? there.put(name, 0) : a
    // something that is not in one of the two scenes does not move while it fades. What goes is nearly gone before what comes is there
    const [now, then] = [a.alpha ?? 1, b.alpha ?? 1]
    const first = now > 0 ? a : b
    const last = then > 0 ? b : a
    const alpha =
      now > 0 && then > 0
        ? mix(now, then, s)
        : now * (1 - ease(s, 0, 0.7)) + then * ease(s, 0.3, 1)
    piece.fade(alpha)
    if (alpha <= 0) continue
    piece.group.position.lerpVectors(first.at ?? ZERO, last.at ?? ZERO, s)
    piece.group.quaternion.slerpQuaternions(
      first.turn ?? STILL,
      last.turn ?? STILL,
      s
    )
    const done = mix(first.done ?? 1, last.done ?? 1, s)
    kit.wires.get(name.replace('wire_', '') as StripName)?.draw(done)
    kit.seams.get(name.replace('seam_', ''))?.sew(done)
  }
}

const sample = (shape: BufferGeometry, most: number): readonly Vector3[] => {
  const at = shape.getAttribute('position')
  const every = Math.max(1, Math.floor(at.count / most))
  return Array.from({ length: Math.ceil(at.count / every) }, (_, i) =>
    new Vector3().fromBufferAttribute(at, i * every)
  )
}

/** some hundred points of every piece where it belongs, x, y, z, x, ... */
export const cloudOf = (
  kit: Kit,
  names: readonly string[],
  shift = ZERO
): number[] => {
  const step = new Matrix4()
  return names.flatMap((name) => {
    const group = kit.pieces.get(name)?.group
    const points: number[] = []
    group?.traverse((item) => {
      if (!(item instanceof Mesh) || item instanceof InstancedMesh) return
      step.identity()
      for (
        let up: typeof item.parent = item;
        up && up !== group;
        up = up.parent
      ) {
        up.updateMatrix()
        step.premultiply(up.matrix)
      }
      for (const point of sample(item.geometry, 500))
        points.push(...point.applyMatrix4(step).add(shift).toArray())
    })
    return points
  })
}

/** all points of a strip in some state, moved by `shift`, with or without its tail */
export const stripCloud = (
  kit: Kit,
  name: StripName,
  state: StripState,
  shift = ZERO,
  tail = true
): number[] => {
  const strip = kit.strips.get(name)
  if (!strip) return []
  strip.set(state)
  const by = shift.toArray()
  return (tail ? strip.outline() : [...strip.sheet.places]).map(
    (v, i) => v + (by[i % 3] ?? 0)
  )
}
