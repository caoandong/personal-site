import { Matrix4 } from 'three'
import type { Tool } from '../tools'

/** Motion of the hand tool: finger lever, crank, two links, two jaws. Millimetres and radians.
 *  z points to the fingertips, y along the jaws, x to the camera side. Finger A moves towards +y, finger B towards -y.
 *  Compared with the drawing at 0, 10, 38 and 49.5 mm: the same places to 0.001 mm. */

interface Linkage {
  /** height of the face that carries the handle, or the motor on the robot */
  readonly seat: number
  /** how far each jaw moves */
  readonly travel: number
  /** opening per jaw at which the fingers touch */
  readonly shut: number
  /** opening per jaw in which the parts are drawn */
  readonly drawn: number
  /** where the first link holds finger A when closed */
  readonly pivot: readonly [number, number]
  /** direction of the crank's steel pin from the first arm */
  readonly pin: number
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
  },
  metal: {
    seat: -23.5,
    travel: 50,
    shut: 0,
    drawn: 25,
    pivot: [-16, 14.05],
    pin: rad(-90),
  },
  yam: {
    seat: -42.8,
    travel: 44,
    shut: 0.65,
    drawn: 22,
    pivot: [-30.6, -2.6],
    pin: rad(-130.45),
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

export type Mover = 'a' | 'b' | 'crank' | 'roller' | 'link0' | 'link1' | 'lever'
export type Pose = Readonly<Record<Mover, Matrix4>>

export const shift = (x: number, y: number, z: number): Matrix4 =>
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
    a: shift(0, slide, 0),
    b: shift(0, -slide, 0),
    crank: new Matrix4().makeRotationZ(
      crankAngle(linkage, open) - crankAngle(linkage, linkage.drawn)
    ),
    // it follows the pin but stays square to the fork of the lever
    roller: shift(pin.x - pinWas.x, pin.y - pinWas.y, 0),
    link0: link(1),
    link1: link(-1),
    lever: shift(HINGE.x, 0, hinge)
      .multiply(
        new Matrix4().makeRotationY(
          leverAngle(linkage, open) - leverAngle(linkage, linkage.drawn)
        )
      )
      .multiply(shift(-HINGE.x, 0, -hinge)),
  }
}

const JAW =
  'finger|board|film|cap|dot|lead|finger_tie|board_plug|carriage|plate|jaw|board_screw|finger_screw|finger_washer|finger_nut|plate_screw|jaw_screw|link_screw|own_low|own_jaw|own_finger|own_screw'
const MOVERS: readonly (readonly [RegExp, Mover])[] = [
  [new RegExp(`^(${JAW})_(a|0)(_\\d)?$`), 'a'],
  [new RegExp(`^(${JAW})_(b|1)(_\\d)?$`), 'b'],
  [/^(crank|crank_screw_\d|crank_pin|bearing)$/, 'crank'],
  [/^roller$/, 'roller'],
  [/^link_0$/, 'link0'],
  [/^link_1$/, 'link1'],
  [/^lever$/, 'lever'],
]

/** what a part moves with while the jaws open */
export const moverOf = (part: string): Mover | undefined =>
  MOVERS.find(([pattern]) => pattern.test(part))?.[1]
