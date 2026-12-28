import { Matrix4, Vector3 } from 'three'
import type { Tool } from '../tools'
import { type Act, actsOf, type Come, type Stand } from './acts'
import {
  type Cables,
  type FingerLie,
  type Laid,
  type Lie,
  makeCables,
} from './cables'
import { type Kit, type Look, placed } from './parts'
import { LINKAGE, moverOf, pose, shift } from './travel'

/** The whole tool, bodies and cables, and how to put all of it where a step wants it */
export interface Rig {
  readonly kit: Kit
  /** opening of each jaw in which the tool is drawn */
  readonly drawn: number
  readonly cables: Cables
  readonly acts: Readonly<Record<string, Act>>
  readonly names: readonly string[]
  readonly look: (name: string) => Look | undefined
  /** all names that a list like ['hub', 'inner_*'] means */
  readonly named: (list: readonly string[]) => readonly string[]
  /** puts everything in its place. off: how far a part is from there, turned: and how much it still has to turn. wanted: only these parts, the others stay where they are */
  readonly arrange: (
    stand: Stand,
    off?: (name: string) => Vector3 | undefined,
    turned?: (name: string) => Turn | undefined,
    wanted?: (name: string) => boolean
  ) => void
  /** what a step doesn't say about the cables is as in the finished tool */
  readonly lie: (stand: Stand) => Lie
  /** some points of a part where it is now: x, y, z, x, ... */
  readonly points: (name: string) => readonly number[]
  /** where a part is now, as a displacement from its place in the finished tool */
  readonly at: (name: string) => Matrix4
}
export interface Turn {
  readonly axis: Vector3
  readonly angle: number
  /** a point that stays where it is. Without it: the middle of the part */
  readonly about?: Vector3
}

const NODES: Readonly<Record<string, keyof Lie['nodes']>> = {
  hub: 'hub',
  solder: 'hub',
  joint_a: 'a',
  lead_plug_a: 'a',
  joint_b: 'b',
  lead_plug_b: 'b',
  camera_plug: 'lens',
}
const IN_BOX =
  /^(bracket|hub_screw|box_tie_\d|camera|camera_screw_\d|cover|tag_(back|left|right|top))$/
const ON_FINGER =
  /^(finger|board|film|cap|dot|finger_tie|board_plug|board_screw)_(a|b|0|1)(_\d)?$/
const ON_BOARD = /^(board|film|board_plug)_/

/** do two lists of names mean the same part? */
export const means = (pattern: string, name: string): boolean =>
  pattern.endsWith('*')
    ? name.startsWith(pattern.slice(0, -1))
    : pattern === name

/** how far each part is from its place when every entry of `come` is still so far away */
export const offsets = (
  come: readonly Come[],
  away: readonly number[]
): ((name: string) => Vector3 | undefined) => {
  const all = come.map(function far(entry, i): Vector3 {
    const d = away[i] ?? 0
    const own = entry.path
      ? new Vector3(...entry.path(d))
      : new Vector3(...(entry.way ?? [0, 0, 0])).multiplyScalar(d)
    return entry.on === undefined ? own : own.add(far(come[entry.on], entry.on))
  })
  return (name) => {
    const i = come.findIndex(({ parts }) =>
      parts.some((pattern) => means(pattern, name))
    )
    return all[i]
  }
}

export const makeRig = (tool: Tool, kit: Kit): Rig => {
  const { drawn } = LINKAGE[tool]
  const cables = makeCables(kit, drawn)
  const { bodies } = kit
  const { ropes } = cables
  const names = [...bodies.keys(), ...ropes.keys()]
  const places = new Map<string, Matrix4>()
  const none = new Matrix4()
  const plugged: FingerLie = { off: 0, pull: 0 }
  const lieOf = (stand: Stand): Lie => ({
    nodes: cables.home,
    boxed: 1,
    box: none,
    tail: cables.tail,
    ...stand.lie,
    fingers: stand.lie?.fingers ?? { a: plugged, b: plugged },
    open: stand.open ?? drawn,
  })

  return {
    kit,
    drawn,
    cables,
    acts: actsOf(tool, cables),
    names,
    look: (name) => (bodies.get(name) ?? ropes.get(name))?.look,
    named: (list) =>
      names.filter((name) => list.some((pattern) => means(pattern, name))),
    lie: lieOf,
    arrange: (stand, off, turned, wanted = () => true) => {
      const usual = lieOf(stand)
      const { open } = usual
      const now = {
        ...pose(tool, stand.crank ?? open),
        a: pose(tool, open).a,
        b: pose(tool, open).b,
      }
      // a finger that comes in takes its cable along
      const carried = { a: off?.('finger_a'), b: off?.('finger_b') }
      const carriedLie = (side: 'a' | 'b'): FingerLie => {
        const given = usual.fingers[side]
        const by = carried[side]
        return by
          ? {
              ...given,
              at: shift(by.x, by.y, by.z).multiply(given.at ?? now[side]),
            }
          : given
      }
      const lie: Lie = {
        ...usual,
        fingers: { a: carriedLie('a'), b: carriedLie('b') },
      }
      const laid: Laid = cables.lay(lie, wanted)
      for (const [name, body] of bodies) {
        if (!wanted(name)) continue
        const far = off?.(name)
        const matrix = body.group.matrix
        const node = NODES[name]
        const on = ON_FINGER.exec(name)
        const side = on && (on[2] === 'a' || on[2] === '0' ? 'a' : 'b')
        const own = side ? lie.fingers[side] : undefined
        // on a finger: only what comes on top of the finger's own way
        const already = side && carried[side]
        const by = far && already ? far.clone().sub(already) : far
        if (node) matrix.copy(lie.nodes[node])
        else if (name === 'box_plug_a') matrix.copy(laid.boxPlugs.a)
        else if (name === 'box_plug_b') matrix.copy(laid.boxPlugs.b)
        else if (name === 'usb_plug') matrix.copy(laid.usbPlug)
        else {
          const mover = moverOf(name)
          if (IN_BOX.test(name)) matrix.copy(lie.box)
          else if (own?.at) matrix.copy(own.at)
          else matrix.identity()
          if (own?.board && ON_BOARD.test(name)) {
            if (!own.at && side) matrix.multiply(now[side])
            matrix.multiply(own.board)
          }
          if (by) matrix.multiply(shift(by.x, by.y, by.z))
          if (mover && !own?.at && !(own?.board && ON_BOARD.test(name)))
            matrix.multiply(now[mover])
          const turn = turned?.(name)
          if (turn) {
            const { x, y, z } = turn.about ?? body.middle
            matrix
              .multiply(shift(x, y, z))
              .multiply(new Matrix4().makeRotationAxis(turn.axis, turn.angle))
              .multiply(shift(-x, -y, -z))
          }
        }
        body.group.matrixWorldNeedsUpdate = true
        places.set(name, matrix)
      }
    },
    points: (name) => {
      const body = bodies.get(name)
      return body
        ? placed(body.points, places.get(name) ?? none)
        : (ropes.get(name)?.points() ?? [])
    },
    at: (name) => places.get(name) ?? none,
  }
}
