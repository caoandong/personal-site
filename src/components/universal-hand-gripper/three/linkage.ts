import { Matrix4 } from 'three'
import type { Tool } from '../tools'

/** Motion of the hand tool: finger lever, crank, two links, two jaws. Millimetres and radians.
 *  z points to the fingertips, y along the jaws, x to the camera side. Same formulas as sim/host.py. */

interface Linkage {
  /** height of the face that carries the handle, or the motor on the robot */
  readonly seat: number
  /** how far each jaw moves */
  readonly travel: number
  /** opening per jaw at which the fingers touch */
  readonly shut: number
  /** opening per jaw in which the parts are drawn */
  readonly drawn: number
  /** where the first link holds its jaw when closed */
  readonly pivot: readonly [number, number]
  /** direction of the crank's steel pin from the first arm */
  readonly pin: number
  /** side to which the first jaw opens */
  readonly side: 1 | -1
}

const rad = (degrees: number): number => (degrees * Math.PI) / 180

export const LINKAGE: Readonly<Record<Tool, Linkage>> = {
  piper: {
    seat: -16.8,
    travel: 49.5,
    shut: 0,
    drawn: 25,
    pivot: [-14.65, 15.25],
    pin: rad(-90),
    side: 1,
  },
  metal: {
    seat: -23.5,
    travel: 50,
    shut: 0,
    drawn: 25,
    pivot: [-16, 14.05],
    pin: rad(-90),
    side: 1,
  },
  yam: {
    seat: -42.8,
    travel: 44,
    shut: 0.65,
    drawn: 22,
    pivot: [-30.6, -2.6],
    pin: rad(-130.45),
    side: -1,
  },
}

const ARM = 30
const LINK = 39.4
const PIN_RADIUS = 12
const HINGE = { x: 3, below: 30.5 } as const
const FORK = { reach: 25, offset: 3 } as const

const crankAngle = ({ pivot }: Linkage, open: number): number => {
  const [x, y0] = pivot
  const y = y0 + open
  const d = Math.hypot(x, y)
  return (
    Math.atan2(y, x) +
    Math.acos(
      Math.min(
        1,
        Math.max(-1, (d * d + ARM * ARM - LINK * LINK) / (2 * d * ARM))
      )
    )
  )
}

/** the crank's steel pin, about the middle of the crank */
const pinPlace = (linkage: Linkage, open: number): { x: number; y: number } => {
  const angle = crankAngle(linkage, open) + linkage.pin
  return { x: PIN_RADIUS * Math.cos(angle), y: PIN_RADIUS * Math.sin(angle) }
}

const leverAngle = (linkage: Linkage, open: number): number => {
  const x = pinPlace(linkage, open).x - HINGE.x
  return (
    Math.atan2(x, FORK.reach) +
    Math.asin(FORK.offset / Math.hypot(x, FORK.reach))
  )
}

/** crank end and link angle of the first link */
const linkPlace = (
  linkage: Linkage,
  open: number
): { x: number; y: number; angle: number } => {
  const a = crankAngle(linkage, open)
  const x = ARM * Math.cos(a)
  const y = ARM * Math.sin(a)
  return {
    x,
    y,
    angle: Math.atan2(linkage.pivot[1] + open - y, linkage.pivot[0] - x),
  }
}

export type Mover =
  | 'jaw0'
  | 'jaw1'
  | 'crank'
  | 'roller'
  | 'link0'
  | 'link1'
  | 'screw0'
  | 'screw1'
  | 'lever'
export type Pose = Readonly<Record<Mover, Matrix4>>

const shift = (x: number, y: number, z: number): Matrix4 =>
  new Matrix4().makeTranslation(x, y, z)

/** how every moving part is displaced from its drawn place when each jaw has moved `open` mm from closed */
export const pose = (tool: Tool, open: number): Pose => {
  const linkage = LINKAGE[tool]
  const slide = open - linkage.drawn
  const now = linkPlace(linkage, open)
  const was = linkPlace(linkage, linkage.drawn)
  const link = (sign: 1 | -1): Matrix4 =>
    shift(sign * now.x, sign * now.y, 0)
      .multiply(new Matrix4().makeRotationZ(now.angle - was.angle))
      .multiply(shift(-sign * was.x, -sign * was.y, 0))
  const hinge = linkage.seat - HINGE.below
  const [pin, pinWas] = [
    pinPlace(linkage, open),
    pinPlace(linkage, linkage.drawn),
  ]
  return {
    jaw0: shift(0, linkage.side * slide, 0),
    jaw1: shift(0, -linkage.side * slide, 0),
    crank: new Matrix4().makeRotationZ(
      crankAngle(linkage, open) - crankAngle(linkage, linkage.drawn)
    ),
    // it follows the pin but stays square to the fork of the lever
    roller: shift(pin.x - pinWas.x, pin.y - pinWas.y, 0),
    link0: link(1),
    link1: link(-1),
    screw0: shift(0, slide, 0),
    screw1: shift(0, -slide, 0),
    lever: shift(HINGE.x, 0, hinge)
      .multiply(
        new Matrix4().makeRotationY(
          leverAngle(linkage, open) - leverAngle(linkage, linkage.drawn)
        )
      )
      .multiply(shift(-HINGE.x, 0, -hinge)),
  }
}

const MOVERS: readonly (readonly [RegExp, Mover])[] = [
  [
    /^(carriage_0|pad_0|plate_0|jaw_0|pin_[0-4]|(finger|finger_screw|plate_screw|jaw_screw)_a(_\d)?)$/,
    'jaw0',
  ],
  [
    /^(carriage_1|pad_1|plate_1|jaw_1|pin_[5-9]|(finger|finger_screw|plate_screw|jaw_screw)_b(_\d)?)$/,
    'jaw1',
  ],
  [/^(crank|crank_screw_\d|crank_pin|bearing)$/, 'crank'],
  [/^roller$/, 'roller'],
  [/^link_0$/, 'link0'],
  [/^link_1$/, 'link1'],
  [/^link_screw_0$/, 'screw0'],
  [/^link_screw_1$/, 'screw1'],
  [/^lever$/, 'lever'],
]

export const moverOf = (part: string): Mover | undefined =>
  MOVERS.find(([pattern]) => pattern.test(part))?.[1]
