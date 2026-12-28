import { Group, Matrix4, Vector3 } from 'three'
import { LOOKS, makePiece, plain } from './coats'
import { mix, smooth } from './ease'
import { dressed, type Kit } from './kit'
import { curve, makeCord, type Way } from './line'
import { data, frameOf, type Model } from './model'
import { PADS } from './pad'

/** The needle that sews one cap to the glove. Its tip leads, and the thread runs from the last hole through its eye */

const [OUTER = 0, LOW = 0, HIGH = 0, INNER = 0] = data.sewing
/** length of the needle up to its eye */
const EYE = 33.6
/** 1: the two holes on the outside, -1: the two under the touch pad */
export type Side = 1 | -1
/** On the outside the needle comes a little from above, on the inside a little from below, as the holes go */
const LEAN = { 1: 0.35, [-1]: -0.11 } as const

export const layNeedle = (kit: Kit, model: Model, name: string) => {
  const pad = PADS.find((one) => one.name === name)
  const home = frameOf(pad?.frame ?? [])
  const parts = dressed(model, 'needle')
  const needle = new Group().add(...parts.map(({ mesh }) => mesh))
  needle.matrixAutoUpdate = false
  kit.add(
    'needle',
    makePiece(
      new Group().add(needle),
      parts.map(({ coat }) => coat)
    )
  )
  // on the dark page it hangs in front of a black wall
  const coat = plain({ ...LOOKS.thread, night: 0x74767b })
  const POINTS = 90
  const start: Way = Array.from({ length: POINTS }, (_, i) => new Vector3(i))
  const thread = makeCord(start, 0.24, coat, 8)
  kit.add('yarn', makePiece(new Group().add(thread.group), [coat]))

  const [tip, out, turn] = [new Vector3(), new Vector3(), new Matrix4()]
  /** away: how far its tip is from the hole at the height y, in mm. from: the hole in which the thread begins */
  const hold = (side: Side, y: number, away: number, from: number): void => {
    const [x, z] = side > 0 ? [OUTER, -2] : [INNER, -2.95]
    const lean = LEAN[side]
    // the inside is the mirror image of the outside
    const at = (off: number, along: number, high: number): Vector3 =>
      new Vector3(x + side * off, along, z + high)
    out.set(side * Math.cos(lean), 0, Math.sin(lean))
    tip.set(x, y, z).addScaledVector(out, away)
    turn.makeRotationY(side > 0 ? -lean : Math.PI + lean).setPosition(tip)
    needle.matrix.copy(home).multiply(turn)
    needle.matrixWorldNeedsUpdate = true
    const eye = tip.clone().addScaledVector(out, EYE)
    const by = (off: number, along: number, high: number): Vector3 =>
      eye.clone().add(new Vector3(side * off, along, high))
    const points = [
      at(-1, from, -0.05),
      at(0.4, from, 0.3),
      at(5, mix(from, y, 0.2) + 1.5, 3.4),
      at(0.45 * (away + EYE), mix(from, y, 0.6) + 5.5, 9),
      by(-6, 1.6, 0.6),
      eye,
      by(6, -2.6, 3),
      by(20, 6, 9),
      by(34, 22, 15),
    ].map((point) => point.applyMatrix4(home))
    thread.follow(curve(points, POINTS))
  }
  return {
    /** sews the two holes of one side while s runs from 0 to 1: in and out of the first hole, over to the second one, in and out */
    sew: (s: number, side: Side): void => {
      const over = smooth((s - 0.42) / 0.16)
      const beat = s < 0.5 ? s / 0.42 : (s - 0.58) / 0.42
      // from far away into the hole, and out again
      const deep = Math.sin(Math.PI * Math.min(1, Math.max(0, beat)))
      hold(side, mix(HIGH, LOW, over), mix(9, -5, smooth(deep)), HIGH)
    },
  }
}
