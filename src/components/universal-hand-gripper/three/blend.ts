import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Stand } from './acts'
import type { FingerLie, Lie, Node } from './cables'
import { mix } from './ease'
import type { Rig } from './rig'
import { resample, type Way } from './ropes'
import { shift } from './travel'

/** Half way between two places of one thing: its point `about` goes straight, and it turns about that point */
export const midway = (
  a: Matrix4,
  b: Matrix4,
  s: number,
  about: Vector3
): Matrix4 => {
  if (a.equals(b)) return a
  const turn = new Quaternion()
    .setFromRotationMatrix(a)
    .slerp(new Quaternion().setFromRotationMatrix(b), s)
  const at = about
    .clone()
    .applyMatrix4(a)
    .lerp(about.clone().applyMatrix4(b), s)
  return new Matrix4()
    .compose(at, turn, new Vector3(1, 1, 1))
    .multiply(shift(-about.x, -about.y, -about.z))
}

/** half way between two shapes of one cable */
const bent = (a: Way, b: Way, s: number): Way => {
  if (a === b) return a
  const to = resample(b, 120)
  return resample(a, 120).map((point, i) => point.lerp(to[i], s))
}

/** Half way between how everything stands in two steps. The cables stay fast at what they are soldered to or plugged into */
export const blend = (rig: Rig, a: Stand, b: Stand, s: number): Stand => {
  if (a === b || s <= 0) return a
  if (s >= 1) return b
  const { cables, kit } = rig
  const [from, to] = [rig.lie(a), rig.lie(b)]
  const middle = (name: string): Vector3 =>
    kit.bodies.get(name)?.middle ?? new Vector3()
  const [usb, camera] = [cables.usb.way, cables.camera]
  /** the point about which each of them turns: where its cable ends, or its middle */
  const about: Readonly<Record<Node, Vector3>> = {
    hub: middle('hub'),
    usb: usb[0],
    lead: camera[0],
    lens: camera[camera.length - 1],
    a: middle('joint_a'),
    b: middle('joint_b'),
  }
  const box = midway(from.box, to.box, s, middle('bracket'))
  const held = ({ nodes, box }: Lie): boolean => nodes.hub.equals(box)
  const hub =
    held(from) && held(to)
      ? box
      : midway(from.nodes.hub, to.nodes.hub, s, about.hub)
  /** where something is, as the hub sees it */
  const seen = ({ nodes }: Lie, node: Node): Matrix4 =>
    nodes.hub.clone().invert().multiply(nodes[node])
  // what hangs on the hub goes along with it. So the short wires between them keep out of its way
  const nodes = Object.fromEntries(
    (Object.keys(about) as Node[]).map((node) => [
      node,
      hub
        .clone()
        .multiply(midway(seen(from, node), seen(to, node), s, about[node])),
    ])
  ) as Record<Node, Matrix4>

  const finger = (side: 'a' | 'b'): FingerLie => {
    const [one, two] = [from.fingers[side], to.fingers[side]]
    const [k, n] = side === 'a' ? [1, 0] : [-1, 1]
    const onJaw = (open: number): Matrix4 => shift(0, k * (open - rig.drawn), 0)
    const none = new Matrix4()
    const free = [one.free ?? two.free, two.free ?? one.free]
    return {
      off: mix(one.off, two.off, s),
      pull: mix(one.pull, two.pull, s),
      untied: mix(one.untied ?? 0, two.untied ?? 0, s),
      ...((one.at ?? two.at) && {
        at: midway(
          one.at ?? onJaw(from.open),
          two.at ?? onJaw(to.open),
          s,
          middle(`finger_${side}`)
        ),
      }),
      ...((one.board ?? two.board) && {
        board: midway(
          one.board ?? none,
          two.board ?? none,
          s,
          middle(`board_${n}`)
        ),
      }),
      ...(free[0] && free[1] && { free: bent(free[0], free[1], s) }),
    }
  }
  const lie: Lie = {
    ...from,
    open: mix(from.open, to.open, s),
    nodes,
    boxed: mix(from.boxed, to.boxed, s),
    box,
    fingers: { a: finger('a'), b: finger('b') },
    tail: bent(from.tail, to.tail, s),
    through: s < 0.5 ? from.through : to.through,
    // a shape that is given goes over into the other one, whatever that is
    usb:
      from.usb === to.usb
        ? from.usb
        : bent(cables.usbOf(from), cables.usbOf(to), s),
    up: from.up === to.up ? from.up : undefined,
    camera:
      from.camera === to.camera && from.up === to.up
        ? from.camera
        : bent(cables.cameraOf(from), cables.cameraOf(to), s),
  }
  return {
    open: lie.open,
    crank: mix(a.crank ?? from.open, b.crank ?? to.open, s),
    lie,
  }
}
