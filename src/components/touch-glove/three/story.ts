import { InstancedMesh, Matrix4, Mesh, Quaternion, Vector3 } from 'three'
import { ease, mix, smooth } from './ease'
import { type Kit, WHO } from './kit'
import { halfway, type Way } from './line'
import type { Who } from './pad'
import { between, type Stage, type Triple, type View, view } from './stage'
import { betweenStrips, type StripState, worn } from './strip'

/** where something is, measured from its place on the glove, and how much of it is seen */
export interface Put {
  readonly alpha?: number
  readonly at?: Vector3
  readonly turn?: Quaternion
  /** share of a line that is drawn */
  readonly done?: number
}

/** name of a piece, taken apart */
export interface Id {
  readonly name: string
  readonly kind: string
  readonly who: string
  readonly k: number
}

/** what is seen while one text stands beside the picture. p: how far it has gone, 0 to 1 */
export interface Scene {
  readonly look: (kit: Kit) => View
  /** other views while the scene goes on, one after another, and when the picture moves over to each */
  readonly later?: readonly {
    readonly look: (kit: Kit) => View
    readonly from: number
    readonly to: number
  }[]
  readonly put: (piece: Id, p: number) => Put
  /** how a strip lies. Without it: as on the finished glove */
  readonly strip?: (who: Who, p: number) => StripState | undefined
  /** how a line runs. Without it: as on the finished glove */
  readonly way?: (name: string, p: number) => Way | undefined
  /** what moves by itself. True: it goes on */
  readonly live?: (p: number, seconds: number, share: number) => boolean
}

/** A story is a row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2 */
export interface Story {
  readonly show: (q: number, seconds: number) => boolean
  /** works out from where every scene is seen, one after another. Each takes a moment */
  readonly views: Iterable<View>
}

export const GONE: Put = { alpha: 0 }
export const HERE: Put = {}
const ZERO = new Vector3()
const NONE = new Quaternion()

export const idOf = (name: string): Id => {
  const [kind = '', who = '', k = '0'] = name.split('_')
  return { name, kind, who, k: Number(k) }
}
const ids = new Map<string, Id>()
const known = (name: string): Id => {
  const old = ids.get(name)
  if (old) return old
  const made = idOf(name)
  ids.set(name, made)
  return made
}

const place = (kit: Kit, name: string, { at, turn, done }: Put): void => {
  const group = kit.pieces.get(name)?.group
  group?.position.copy(at ?? ZERO)
  group?.quaternion.copy(turn ?? NONE)
  kit.lines.get(name)?.draw(done ?? 1)
}

/** puts everything where one scene wants it, without looking at it */
const pose = (kit: Kit, scene: Scene, p: number): void => {
  for (const who of WHO) {
    const strip = kit.strips.get(who)
    if (strip) strip.set(scene.strip?.(who, p) ?? worn(strip))
  }
  for (const [name, line] of kit.lines) {
    const way = scene.way?.(name, p) ?? kit.ways.get(name)
    if (way) line.follow(way)
  }
  for (const name of kit.pieces.keys())
    place(kit, name, scene.put(known(name), p))
}

/** some hundred points of every piece that `names` picks, where they are in this scene */
export const cloudOf = (
  kit: Kit,
  scene: Omit<Scene, 'look'>,
  p: number,
  names: (piece: Id) => boolean
): number[] => {
  const all: Scene = { ...scene, look: () => NOWHERE }
  pose(kit, all, p)
  kit.root.updateMatrixWorld(true)
  const back = new Matrix4().copy(kit.root.matrixWorld).invert()
  const [step, point] = [new Matrix4(), new Vector3()]
  const points: number[] = []
  for (const [name, { group }] of kit.pieces) {
    if (!names(known(name))) continue
    group.traverse((item) => {
      if (!(item instanceof Mesh) || item instanceof InstancedMesh) return
      const at = item.geometry.getAttribute('position')
      const every = Math.max(1, Math.floor(at.count / 400))
      step.multiplyMatrices(back, item.matrixWorld)
      for (let i = 0; i < at.count; i += every)
        points.push(
          ...point.fromBufferAttribute(at, i).applyMatrix4(step).toArray()
        )
    })
  }
  return points
}
const NOWHERE = view([0, 0, 1], [0, 1, 0], [0, 0, 0])

/** a view of some pieces as they are in this scene */
export const sight =
  (
    scene: Omit<Scene, 'look'>,
    names: (piece: Id) => boolean,
    from: Triple,
    { up = [0, 1, 0], room = 1.05, p = 1 }: Partial<Sight> = {}
  ) =>
  (kit: Kit): View =>
    view(from, up, cloudOf(kit, scene, p, names), room)
export interface Sight {
  readonly up: Triple
  readonly room: number
  /** the moment of the scene that has to fit */
  readonly p: number
}

/** the scene that q lies in, how far it has played, and how far it has turned into the next one */
export const at = (q: number, scenes: number) => {
  const scene = Math.min(scenes - 1, Math.max(0, Math.floor(q / 2)))
  const on = q - 2 * scene
  return {
    scene,
    p: Math.min(1, Math.max(0, on)),
    pass: scene === scenes - 1 ? 0 : Math.min(1, Math.max(0, on - 1)),
  }
}

/** Draws the scene at q. The end of one scene and the beginning of the next one are blended */
export const tell = (
  kit: Kit,
  stage: Stage,
  scenes: readonly Scene[]
): Story => {
  const views = new Map<Scene['look'], View>()
  const viewOf = (look: Scene['look']): View => {
    const old = views.get(look)
    if (old) return old
    const made = look(kit)
    views.set(look, made)
    return made
  }
  const viewAt = ({ look, later = [] }: Scene, p: number): View =>
    later.reduce((view, next) => {
      const s = ease(p, next.from, next.to)
      if (s === 0) return view
      return s === 1 ? viewOf(next.look) : between(view, viewOf(next.look), s)
    }, viewOf(look))
  const pads = [...kit.strips.values()].flatMap((strip) => strip.pads)
  const show = (q: number, seconds: number): boolean => {
    const { scene, p, pass } = at(q, scenes.length)
    const here = scenes[scene]
    if (!here) return false
    for (const pad of pads) {
      pad.press()
      pad.solder(1)
    }
    const there = pass > 0 ? (scenes[scene + 1] ?? here) : here
    const s = there === here ? 0 : smooth(pass)
    const from = viewAt(here, p)
    stage.look(s ? between(from, viewAt(there, 0), s) : from)

    const seen = (one: Scene, piece: Id, t: number): boolean =>
      (one.put(piece, t).alpha ?? 1) > 0
    for (const who of WHO) {
      const strip = kit.strips.get(who)
      if (!strip) continue
      const own = [...strip.pieces.keys()].map(known)
      // what cannot be seen is not worked out. A strip that comes or goes keeps its shape while it does
      const now = own.some((piece) => seen(here, piece, p))
      const then = s > 0 && own.some((piece) => seen(there, piece, 0))
      if (!now && !then) continue
      const a = (now ? here : there).strip?.(who, now ? p : 0) ?? worn(strip)
      if (!(now && then)) strip.set(a)
      else strip.set(betweenStrips(a, there.strip?.(who, 0) ?? worn(strip), s))
    }

    for (const [name, piece] of kit.pieces) {
      const id = known(name)
      const a = here.put(id, p)
      const b = s ? there.put(id, 0) : a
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
        first.turn ?? NONE,
        last.turn ?? NONE,
        s
      )
      const line = kit.lines.get(name)
      if (!line) continue
      line.draw(mix(first.done ?? 1, last.done ?? 1, s))
      const usual = kit.ways.get(name)
      if (!usual) continue
      const one =
        (now > 0 ? here.way?.(name, p) : there.way?.(name, 0)) ?? usual
      const two =
        (then > 0 ? there.way?.(name, 0) : here.way?.(name, p)) ?? usual
      line.follow(s && one !== two ? halfway(one, two, s) : one)
    }

    const going = here.live?.(p, seconds, 1 - s) ?? false
    const coming = there !== here && (there.live?.(0, seconds, s) ?? false)
    return going || coming
  }
  const looks = scenes.flatMap(({ look, later = [] }) => [
    look,
    ...later.map((next) => next.look),
  ])
  return {
    show,
    views: {
      *[Symbol.iterator]() {
        for (const look of looks) yield viewOf(look)
      },
    },
  }
}
