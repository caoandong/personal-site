import { Matrix4, Quaternion, Vector3 } from 'three'
import { ease } from './ease'
import { SHELLS, type Kit, type Model } from './kit'
import { drawingOf, STRIPS } from './sheet'
import { view, type Stage, type Triple } from './stage'
import {
  cloudOf,
  GONE,
  HERE,
  perform,
  share,
  stripCloud,
  type Put,
  type Scene,
  type Story,
} from './story'
import { DONE } from './strip'
import { makeBall, makeSample, tipOf } from './touch'

const vector = (v: readonly number[]): Vector3 =>
  new Vector3(v[0] ?? 0, v[1] ?? 0, v[2] ?? 0)

const triple = (v: Vector3): Triple => [v.x, v.y, v.z]

const BOARD = ['pcb', 'small', 'chips', 'sockets', 'module']

/** the finished glove, seen from five sides */
export const tour = (
  kit: Kit,
  stage: Stage,
  model: Model,
  calm: boolean
): Story => {
  const ball = makeBall(kit)
  kit.add('ball', ball.piece)
  const sample = makeSample(model.masks.fingerFront)
  kit.add('sample', sample.piece)

  const drawing = drawingOf('index')
  const [right, up, out] = [
    vector(drawing.right),
    vector(drawing.up),
    vector(drawing.out),
  ]
  const tip = tipOf(kit, 'index')
  /** the tip of the finger bends away from the hand a little more than its middle */
  const middle = vector(
    [0, 1, 2].map(
      (axis) =>
        tip.points.reduce((sum, v, i) => (i % 3 === axis ? sum + v : sum), 0) /
        (tip.points.length / 3)
    )
  )

  /** direction given in the frame of the fingertip: right, along the finger, outwards */
  const seenFrom = (x: number, y: number, z: number): Triple =>
    triple(
      new Vector3()
        .addScaledVector(right, x)
        .addScaledVector(up, y)
        .addScaledVector(out, z)
    )
  const lift = (amount: number): Vector3 => out.clone().multiplyScalar(amount)
  const moved = (list: readonly number[], by: Vector3): number[] =>
    list.map((v, i) => v + (triple(by)[i % 3] ?? 0))

  const hand = [
    ...cloudOf(kit, ['glove', 'glove_finger', 'base', 'lid']),
    ...STRIPS.flatMap((name) => stripCloud(kit, name, DONE)),
  ]

  // the sample stands where the fingertip was
  const frame = new Quaternion().setFromRotationMatrix(
    new Matrix4().makeBasis(right, up, out)
  )
  const place = middle.clone().addScaledVector(out, 6)
  const corners = sample.points.flatMap((_, i, all) =>
    i % 3
      ? []
      : triple(
          new Vector3(all[i] ?? 0, all[i + 1] ?? 0, all[i + 2] ?? 0)
            .applyQuaternion(frame)
            .add(place)
        )
  )

  // the plug stays in the picture, the cable may leave it below
  const plug = cloudOf(kit, ['cable']).filter(
    (_, i, all) => (all[3 * Math.floor(i / 3) + 1] ?? 0) > -45
  )

  const extra = new Set(['ball', 'sample', 'mould', 'pits'])
  const whole = (name: string): Put => (extra.has(name) ? GONE : HERE)

  const FILM = 24
  const COVER = 49
  const tipScene: Scene = {
    view: view(
      seenFrom(0.66, -0.5, 0.72),
      seenFrom(0, 1, 0.2),
      [...tip.points, ...moved(tip.points, lift(COVER))],
      1.12
    ),
    put: (name, p) => {
      const open = ease(p, 0.05, 0.7)
      return name === 'film_index'
        ? { at: lift(FILM * open) }
        : name === 'cover_index'
          ? { at: lift(COVER * open) }
          : /^index_|^flex_index|^glove_finger/.test(name)
            ? HERE
            : GONE
    },
  }

  const scenes: readonly Scene[] = [
    {
      view: view([0.16, -0.62, -0.8], [0, 0.4, -1], hand),
      put: (name) => (name === 'ball' ? HERE : whole(name)),
    },
    tipScene,
    {
      view: view(
        seenFrom(0.32, -0.86, 0.5),
        seenFrom(0, 0.3, 1),
        corners,
        1.02
      ),
      put: (name) => (name === 'sample' ? { at: place, turn: frame } : GONE),
    },
    {
      view: view([0.3, -0.24, -1], [0, 1, 0], hand),
      put: (name) =>
        /^(disc|wire)_/.test(name)
          ? HERE
          : name.startsWith('glove')
            ? { alpha: 0.2 }
            : SHELLS.includes(name) || name === 'base'
              ? { alpha: 0.1 }
              : BOARD.includes(name)
                ? { alpha: 0.3 }
                : GONE,
    },
    {
      view: view([-0.3, -0.42, 0.9], [0, 1, 0.2], hand, 1, plug),
      put: (name, p) =>
        name === 'lid'
          ? {
              at: new Vector3(0, 0, 46 * ease(p, 0.05, 0.6)),
              alpha: 1 - ease(p, 0.35, 0.7),
            }
          : whole(name),
    },
  ]

  return {
    scenes: scenes.length,
    show: (q, seconds) => {
      const rolls = share(q, 0)
      const presses = share(q, 2)
      if (rolls > 0) ball.roll(calm ? 1.5 : seconds, rolls)
      if (presses > 0) sample.show(calm ? undefined : seconds)
      perform(kit, stage, scenes, q)
      return !calm && (rolls > 0 || presses > 0)
    },
  }
}
