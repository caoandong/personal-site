import { Quaternion, Vector3 } from 'three'
import { mix, smooth, span } from '../../fisheye-head-recorder/three/ease'
import {
  type Triple,
  type View,
  view,
} from '../../fisheye-head-recorder/three/stage'
import {
  type Device,
  type Dials,
  FINISHED,
  type Moment,
  type Put,
} from './device'
import type { Motion } from '../steps'
import { plateAt } from './shape'

/** From where the picture is seen. The parts in `about` just fill it, more `room` leaves space round them */
export interface Look {
  readonly from: Triple
  readonly up: Triple
  readonly about: readonly string[]
  readonly room?: number
  /** `from` and `up` are counted in the axes of the hub box */
  readonly hub?: boolean
  /** the moment that has to fit */
  readonly at?: number
  /** the picture moves over to this look between these two moments */
  readonly when?: readonly [number, number]
}
/** p: how far the scene has gone, 0 to 1 */
export interface Scene {
  /** nothing goes on from the scene before: that one is gone before this one comes */
  readonly cut?: boolean
  readonly put: (name: string, p: number) => Put
  readonly dials: (p: number) => Dials
  readonly tie: (name: string, p: number) => number
  readonly looks: readonly Look[]
}

export const momentOf = ({ put, dials, tie }: Scene, p: number): Moment => ({
  put: (name) => put(name, p),
  dials: dials(p),
  tie: (name) => tie(name, p),
})
/** the view of a scene, worked out with the parts where they are at that moment */
export const lookAt = (device: Device, scene: Scene, look: Look): View => {
  const { from, up, about, room = 1.08, hub, at = 1 } = look
  device.set(momentOf(scene, at))
  const seat = device.hub()
  const world = (way: Triple): Triple =>
    hub ? new Vector3(...way).transformDirection(seat).toArray() : way
  return view(world(from), world(up), device.cloud(about), room)
}

// ---------------------------------------------------------------- the parts, in groups
const LEAD = ['antenna_plug', 'antenna_lead']
const BASE = ['base', 'felt', 'antenna', ...LEAD]
const WIRES = ['plug_board', 'power_red', 'power_black']
const PLUGGED = ['card', 'plug_computer', 'cable', 'plug_hub']
const TWO = (name: string): readonly string[] => [`${name}_0`, `${name}_1`]
const FILLED = [
  ...BASE,
  'computer',
  ...WIRES,
  ...PLUGGED,
  ...TWO('computer_screw'),
  ...TWO('plug_screw'),
]
export const COVER = ['cover', ...TWO('nut')]
const SHUT = [...FILLED, ...COVER, ...TWO('long_screw'), ...TWO('tie_outlet')]
const HUB = ['tray', 'hub', ...TWO('tie_usb_c')]
export const LID = ['lid', ...TWO('foam')]
const STRAP = ['strap', 'buckle_a', 'buckle_b', ...TWO('tie_belt')]
export const HAND = (side: string): readonly string[] => [
  `plug_${side}`,
  `hand_${side}`,
  ...TWO(`tie_${side}`),
]
export const ALL = [
  ...SHUT,
  'bank',
  ...HUB,
  ...LID,
  ...STRAP,
  ...HAND('left'),
  ...HAND('right'),
]

// ---------------------------------------------------------------- how parts come
const GONE: Put = { alpha: 0 }
const [X, Y, Z]: readonly [Triple, Triple, Triple] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]
const back = ([x, y, z]: Triple): Triple => [-x, -y, -z]
type Time = readonly [number, number]

/** It comes from one side, from `far` away. slide: it goes in beside its place and then moves over */
export const come = (
  p: number,
  [from, to]: Time,
  way: Triple,
  far: number,
  slide?: Triple
): Put => {
  const f = span(p, from, to)
  const at = new Vector3(...way).multiplyScalar(
    far * (1 - smooth(slide ? f / 0.6 : f))
  )
  if (slide)
    at.addScaledVector(new Vector3(...slide), 1 - smooth((f - 0.6) / 0.4))
  return { alpha: from > 0 ? smooth(span(f, 0, 0.25)) : 1, at }
}
/** a screw: to the hole, then turned in. short: mm that it stays out */
export const screw = (
  p: number,
  [from, to]: Time,
  way: Triple,
  far: number,
  deep: number,
  turns: number,
  short = 0
): Put => {
  const f = span(p, from, to)
  const left =
    f < 0.45
      ? mix(far, deep, smooth(f / 0.45))
      : mix(deep, short, smooth((f - 0.45) / 0.55))
  return {
    alpha: smooth(span(f, 0, 0.16)),
    at: new Vector3(...way).multiplyScalar(left),
    turn: new Quaternion().setFromAxisAngle(
      new Vector3(...way),
      2 * Math.PI * turns * Math.min(left / deep, 1.6)
    ),
  }
}
/** a point that goes along some others, with a moment for each */
export const through = (
  p: number,
  stops: readonly (readonly [number, Triple])[]
): Vector3 => {
  const next = stops.findIndex(([at]) => at >= p)
  if (next === 0) return new Vector3(...stops[0]![1])
  if (next < 0) return new Vector3(...stops.at(-1)![1])
  const [[a, from], [b, to]] = [stops[next - 1]!, stops[next]!]
  return new Vector3(...from).lerp(new Vector3(...to), smooth(span(p, a, b)))
}
export const starts = (name: string, ...list: readonly string[]): boolean =>
  list.some((start) => name.startsWith(start))

/** these ties are put on, each in its own time. All others are there already */
const tying =
  (times: Readonly<Record<string, Time>>) =>
  (name: string, p: number): number => {
    const time = times[name]
    return time ? span(p, ...time) : 1
  }

/** old: from earlier steps, paler. small: orange, easy to miss */
export const scene = ({
  about,
  old = [],
  small = [],
  move = () => ({}),
  dials = () => ({}),
  tie = () => 1,
  base,
  looks,
  cut,
}: {
  readonly cut?: boolean
  readonly about: readonly string[]
  readonly old?: readonly string[]
  readonly small?: readonly string[]
  readonly move?: (name: string, p: number) => Put
  readonly dials?: (p: number) => Partial<Dials>
  readonly tie?: (name: string, p: number) => number
  readonly base: Dials
  readonly looks: readonly Look[]
}): Scene => {
  const seen = new Map<string, Put>([
    ...old.map((name) => [name, { pale: 1 }] as const),
    ...about.map((name) => [name, { pale: 0 }] as const),
    ...small.map((name) => [name, { mark: 1 }] as const),
  ])
  return {
    put: (name, p) => {
      const own = seen.get(name)
      return own ? { ...own, ...move(name, p) } : GONE
    },
    dials: (p) => ({ ...base, ...dials(p) }),
    tie,
    looks,
    ...(cut && { cut }),
  }
}

/** the recorder box alone on the table, its cable ends beside it */
const ALONE: Dials = { ...FINISHED, bend: 0, rest: 1, tip: 0, loose: 1 }
/** both boxes on the table, the outer side up */
const TABLE: Dials = { ...ALONE, loose: 0 }
/** the plug of the antenna waits here, over the wall, until the computer and its cable are in */
const WAITS = new Vector3(11.4, 9.5, 5.6)
/** the board with the plug hangs on its wires until it is screwed on */
const HANGS: Triple = [1.5, 1, 26]
/** into the open hub box */
const INTO_TRAY: Look = {
  hub: true,
  from: [0.42, -0.56, 0.72],
  up: Z,
  about: ['tray'],
  room: 1.1,
}
/** the computer is made ready above the box and beside its place, then it goes in from there */
const [HIGH, BESIDE]: readonly [number, Triple] = [46, [0, 1.4, 2.2]]
const above = (at = new Vector3()): Vector3 =>
  at
    .clone()
    .add(new Vector3(...BESIDE))
    .add(new Vector3(0, 0, HIGH))

/** Turned about the hooks of the lid, and moved. o: in the axes of the lid */
const lidded = (
  device: Device,
  name: string,
  degrees: number,
  shift: Triple,
  o = new Vector3()
): Put => {
  const middle = device.kit.bodies.get(name)?.middle ?? new Vector3()
  const hinge = new Vector3(0, 29.9, 15.9)
  const turn = new Quaternion().setFromAxisAngle(
    new Vector3(-1, 0, 0),
    (degrees * Math.PI) / 180
  )
  const at = middle
    .clone()
    .sub(hinge)
    .add(o)
    .applyQuaternion(turn)
    .add(hinge)
    .sub(middle)
    .add(new Vector3(...shift))
  return { at, turn }
}
/** degrees that the lid is open when its hooks come out, and mm that it moves for that. More would push the foam against the wall */
const [AJAR, FREE] = [16, 1.1]
/** it is above the wall from here on */
const CLEAR = 14
/** The lid opens: the button side lifts, the hooks come out, it goes up, then away. 0: shut, 1: gone */
export const opened = (device: Device, name: string, f: number): Put => {
  const high = 62 * smooth(span(f, 0.36, 1))
  const away = smooth(span(high, CLEAR, 62))
  return {
    ...lidded(device, name, AJAR * smooth(span(f, 0, 0.28)) + 31 * away, [
      0,
      FREE * smooth(span(f, 0.26, 0.38)) + 25 * away,
      high,
    ]),
    alpha: 1 - smooth(span(f, 0.6, 1)),
  }
}

/** The plug of a hand comes from above and goes into its socket. 0: far, 1: in */
export const pluggedIn = (f: number): Vector3 =>
  through(f, [
    [0, [-16, 0, 60]],
    [0.6, [-14, 0, 0]],
    [1, [0, 0, 0]],
  ])

/** The same with its cable already tied: it comes with its nose down, so that the ties get over the wall. It straightens as it goes in */
const pluggedOver = (device: Device, name: string, f: number): Put => {
  const at = pluggedIn(f)
  const turn = new Quaternion().setFromAxisAngle(
    new Vector3(0, 1, 0),
    (10 * smooth(span(-at.x, 2, 12)) * Math.PI) / 180
  )
  // it turns about a point near its nose
  const middle = device.kit.bodies.get(name)?.middle ?? new Vector3()
  const nose = new Vector3(-26, middle.y, middle.z)
  const arm = middle.clone().sub(nose)
  return { at: at.add(arm.clone().applyQuaternion(turn)).sub(arm), turn }
}

const WORN: Triple = [0, 1, 0]

/** all scenes by the name of their motion */
export const makeScenes = (
  device: Device
): Readonly<Record<Motion, Scene>> => ({
  felt: scene({
    base: ALONE,
    about: BASE,
    move: (name, p) =>
      name === 'felt'
        ? come(p, [0, 0.4], Z, 34, [0, -1.5, 0])
        : name === 'base'
          ? {}
          : {
              ...come(p, [0.44, 0.94], Z, 58, [0, -1.5, 0]),
              ...(name === 'antenna_plug' && {
                at: come(p, [0.44, 0.94], Z, 58, [0, -1.5, 0]).at!.add(WAITS),
              }),
            },
    looks: [
      {
        from: [0.37, -0.7, 0.61],
        up: Z,
        about: ['base', 'felt', 'antenna'],
        room: 1.12,
      },
    ],
  }),

  power: scene({
    cut: true,
    base: ALONE,
    about: ['computer', ...WIRES],
    move: (name, p) =>
      name === 'power_red'
        ? come(p, [0.05, 0.45], [0, 0.5, 0.86], 26, [-4.5, 0, 0])
        : name === 'power_black'
          ? come(p, [0.52, 0.94], [0, 0.6, 0.8], 26, [-4.5, 0, 0])
          : { at: above() },
    looks: [
      {
        from: [0.1, 0.72, 0.69],
        up: Z,
        about: WIRES,
        room: 1.5,
      },
    ],
  }),

  card: scene({
    base: ALONE,
    about: ['computer', ...PLUGGED],
    old: WIRES,
    move: (name, p) => {
      if (name === 'plug_hub') return GONE
      if (name === 'computer' || name === 'plug_board') return { at: above() }
      if (starts(name, 'power')) return {}
      const { alpha, at } =
        name === 'card'
          ? come(p, [0, 0.4], back(X), 26)
          : come(p, [0.46, 0.92], back(Z), 26)
      return name === 'cable' ? { alpha } : { alpha, at: above(at) }
    },
    dials: () => ({ hang: 1, lay: 0 }),
    looks: [
      {
        from: [-0.34, -0.62, -0.7],
        up: Z,
        about: ['computer', 'card', 'plug_computer'],
        room: 1.12,
      },
    ],
  }),

  board: scene({
    base: ALONE,
    about: ['computer', ...PLUGGED, ...WIRES],
    old: BASE,
    small: TWO('computer_screw'),
    move: (name, p) => {
      if (name === 'antenna_plug') return { at: WAITS }
      if (BASE.includes(name) || name === 'antenna_lead') return {}
      if (starts(name, 'computer_screw'))
        return screw(
          p,
          name.endsWith('0') ? [0.62, 0.79] : [0.81, 0.98],
          Y,
          30,
          5.46,
          3.41
        )
      if (name === 'plug_hub' || name === 'cable' || starts(name, 'power'))
        return {}
      const { at } = come(p, [0, 0.32], Z, HIGH, BESIDE)
      return name === 'plug_board'
        ? { at: at!.clone().add(new Vector3(...HANGS)) }
        : { at }
    },
    dials: (p) => ({ lay: smooth(span(p, 0.34, 0.6)) }),
    looks: [
      {
        from: [0.12, 0.66, 0.74],
        up: Z,
        about: ['base', 'computer', 'plug_board'],
        room: 1.02,
        at: 0,
      },
      {
        from: [0.12, 0.66, 0.74],
        up: Z,
        about: ['base', 'computer'],
        room: 1.12,
        when: [0.2, 0.56],
      },
    ],
  }),

  plug: scene({
    base: ALONE,
    about: WIRES,
    old: [...BASE, 'computer', ...PLUGGED, ...TWO('computer_screw')],
    small: TWO('plug_screw'),
    move: (name, p) => {
      if (name === 'antenna_plug') return { at: WAITS }
      if (name === 'plug_board')
        return {
          at: through(p, [
            [0, HANGS],
            [0.1, [12, 1.5, 23]],
            [0.24, [12, 0, 0]],
            [0.38, [0, 0, 0]],
          ]),
        }
      // not tight yet
      if (starts(name, 'plug_screw'))
        return screw(
          p,
          name.endsWith('0') ? [0.4, 0.67] : [0.7, 0.97],
          X,
          30,
          7.46,
          4.66,
          1.2
        )
      return {}
    },
    looks: [
      {
        from: [0.82, 0.3, 0.49],
        up: Z,
        about: ['plug_board'],
        room: 3,
      },
    ],
  }),

  align: scene({
    base: ALONE,
    about: ['bank', 'plug_board'],
    old: [
      ...BASE,
      'computer',
      ...PLUGGED,
      ...TWO('computer_screw'),
      'power_red',
      'power_black',
    ],
    small: TWO('plug_screw'),
    move: (name, p) => {
      if (name === 'antenna_plug') return { at: WAITS }
      if (name === 'bank') {
        const near = p < 0.6 ? span(p, 0, 0.32) : 1 - span(p, 0.72, 1)
        return {
          at: new Vector3(-90 * (1 - smooth(near)), 0, 0),
          alpha: smooth(near / 0.22),
        }
      }
      if (starts(name, 'plug_screw')) {
        const f = name.endsWith('0') ? span(p, 0.36, 0.5) : span(p, 0.53, 0.67)
        const out = 1.2 * (1 - smooth(f))
        return {
          at: new Vector3(out, 0, 0),
          turn: new Quaternion().setFromAxisAngle(
            new Vector3(1, 0, 0),
            (2 * Math.PI * out) / 1.6
          ),
        }
      }
      return {}
    },
    looks: [
      {
        from: [-0.24, 0.56, 0.8],
        up: Z,
        about: ['base', 'bank'],
        room: 1.12,
        at: 0.5,
      },
    ],
  }),

  antenna: scene({
    base: ALONE,
    about: LEAD,
    old: FILLED.filter((name) => !LEAD.includes(name)),
    move: (name, p) =>
      name === 'antenna_plug'
        ? {
            at: through(p, [
              [0, WAITS.toArray()],
              [0.5, [0, 8, 0]],
              [0.9, [0, 0, 0]],
            ]),
          }
        : {},
    looks: [
      {
        from: [-0.24, 0.66, 0.7],
        up: Z,
        about: ['antenna_plug'],
        room: 7,
      },
    ],
  }),

  nuts: scene({
    cut: true,
    base: ALONE,
    about: ['cover'],
    small: TWO('nut'),
    move: (name, p) =>
      name === 'nut_0'
        ? come(p, [0.04, 0.46], [-0.407, -0.914, 0], 30)
        : name === 'nut_1'
          ? come(p, [0.52, 0.94], [0.407, -0.914, 0], 30)
          : {},
    looks: [
      {
        from: [-0.3, -0.62, -0.72],
        up: [0, 0.6, -0.8],
        about: ['cover'],
        room: 1.16,
      },
    ],
  }),

  outlet: scene({
    cut: true,
    base: ALONE,
    about: ['cable', 'plug_hub'],
    old: FILLED.filter((name) => name !== 'cable' && name !== 'plug_hub'),
    small: TWO('tie_outlet'),
    move: (name, p) =>
      starts(name, 'tie')
        ? {
            alpha: smooth(
              span(
                p,
                name.endsWith('0') ? 0.14 : 0.48,
                name.endsWith('0') ? 0.18 : 0.52
              )
            ),
          }
        : {},
    dials: (p) => ({
      raise: 4.5 * smooth(span(p, 0, 0.12)) * (1 - smooth(span(p, 0.86, 1))),
    }),
    tie: tying({ tie_outlet_0: [0.14, 0.46], tie_outlet_1: [0.48, 0.82] }),
    looks: [
      {
        from: [0.42, 0.5, 0.76],
        up: Z,
        about: TWO('tie_outlet'),
        room: 3.4,
      },
    ],
  }),

  shut: scene({
    base: ALONE,
    about: COVER,
    old: [...FILLED, ...TWO('tie_outlet')],
    small: TWO('long_screw'),
    move: (name, p) => {
      if (COVER.includes(name))
        return { ...come(p, [0, 0.3], Z, 44, [0, -0.95, 0]), alpha: 1 }
      if (starts(name, 'long_screw'))
        return screw(
          p,
          name.endsWith('0') ? [0.5, 0.74] : [0.76, 1],
          back(Z),
          58,
          12,
          6
        )
      return {}
    },
    looks: [
      {
        from: [0.42, 0.62, 0.66],
        up: Z,
        about: ['base', 'cover'],
        room: 1.12,
        at: 0,
      },
      {
        from: [0.42, 0.62, -0.66],
        up: back(Z),
        about: ['base', 'cover'],
        room: 1.3,
        when: [0.3, 0.48],
      },
    ],
  }),

  /** the picture of the test page stands here in place of the model */
  test: scene({ cut: true, base: TABLE, about: [], looks: [INTO_TRAY] }),

  open: scene({
    base: TABLE,
    about: ['tray', 'hub'],
    small: ['skin'],
    move: (name, p) => {
      if (name === 'hub') return come(p, [0, 0.42], Z, 52)
      // the board goes up first, then its box comes
      const alpha = smooth(span(p, 0, 0.08))
      if (name !== 'skin') return { alpha }
      const f = span(p, 0.6, 0.94)
      return {
        mark: smooth(span(p, 0.46, 0.56)),
        at: new Vector3(1, -1, 0).multiplyScalar(9 * smooth(f)),
        alpha: alpha * (1 - smooth(span(f, 0.75, 1))),
      }
    },
    looks: [INTO_TRAY],
  }),

  hub: scene({
    base: TABLE,
    about: ['hub', 'plug_hub', 'cable'],
    old: ['tray', ...SHUT.filter((n) => n !== 'cable' && n !== 'plug_hub')],
    small: TWO('tie_usb_c'),
    move: (name, p) => {
      const down = 22 * (1 - smooth(span(p, 0.28, 0.5)))
      if (name === 'hub')
        return { at: new Vector3(0, 0, down * smooth(span(p, 0, 0.08))) }
      if (name === 'plug_hub')
        return {
          at: new Vector3(16 * (1 - smooth(span(p, 0.06, 0.26))), 0, down),
        }
      if (starts(name, 'tie'))
        return {
          alpha: smooth(
            name.endsWith('0') ? span(p, 0.54, 0.57) : span(p, 0.76, 0.79)
          ),
        }
      return {}
    },
    tie: tying({ tie_usb_c_0: [0.54, 0.75], tie_usb_c_1: [0.76, 0.98] }),
    looks: [
      {
        hub: true,
        from: [0.08, -0.52, 0.85],
        up: Z,
        about: ['hub', 'plug_hub', 'skin', 'tie_usb_c_0'],
        room: 1.34,
      },
    ],
  }),

  lid: scene({
    base: TABLE,
    about: LID,
    old: [...SHUT, ...HUB, 'plug_hub'],
    move: (name, p) => {
      if (!LID.includes(name)) return {}
      const high = 32 * (1 - smooth(span(p, 0.5, 0.76)))
      const away = smooth(span(high, CLEAR, 32))
      const degrees = 88 * away + AJAR * (1 - smooth(span(p, 0.84, 1)))
      const shift: Triple = [
        0,
        15 * away + FREE * (1 - smooth(span(p, 0.75, 0.84))),
        high,
      ]
      if (name === 'lid') return lidded(device, name, degrees, shift)
      const time: Time = name === 'foam_0' ? [0.02, 0.22] : [0.26, 0.46]
      const { alpha, at } = come(p, time, back(Z), 26)
      return { ...lidded(device, name, degrees, shift, at), alpha }
    },
    looks: [
      {
        hub: true,
        from: [-0.24, -0.66, 0.7],
        up: Z,
        about: ['tray', 'lid'],
        room: 1.06,
        at: 0.3,
      },
    ],
  }),

  strap: scene({
    base: { ...TABLE, rest: 0 },
    about: ['strap', 'buckle_b'],
    old: [...SHUT, ...HUB, 'plug_hub', ...LID],
    move: (name, p) =>
      name === 'buckle_b' ? come(p, [0.84, 0.98], X, 40) : {},
    dials: (p) => ({
      tip: mix(-96, plateAt(0)[1] + 74, span(p, 0, 0.82)),
    }),
    looks: [
      {
        from: [-0.42, -0.72, 0.56],
        up: Z,
        about: ['base', 'cover', 'tray', 'lid', 'buckle_b'],
        room: 1.02,
      },
    ],
  }),

  stops: scene({
    base: { ...TABLE, rest: 0 },
    about: ['strap', 'buckle_a', 'buckle_b'],
    old: [...SHUT, ...HUB, 'plug_hub', ...LID],
    small: TWO('tie_belt'),
    move: (name, p) =>
      starts(name, 'tie_belt')
        ? {
            alpha: smooth(
              name.endsWith('0') ? span(p, 0.02, 0.05) : span(p, 0.28, 0.31)
            ),
            mark: 1 - smooth(span(p, 0.6, 0.8)),
          }
        : /^(strap|buckle)/.test(name)
          ? {}
          : { pale: 1 - smooth(span(p, 0.6, 0.8)) },
    tie: tying({ tie_belt_0: [0.02, 0.26], tie_belt_1: [0.28, 0.52] }),
    dials: (p) => ({
      tip: mix(plateAt(0)[1] + 74, FINISHED.tip, smooth(span(p, 0.5, 0.64))),
      bend: smooth(span(p, 0.6, 1)),
    }),
    looks: [
      {
        from: [0.06, -0.88, 0.47],
        up: Z,
        about: ['long_screw_0', 'nut_0', ...TWO('tie_belt'), 'lid'],
        room: 1.04,
        at: 0.5,
      },
      {
        from: [0.42, 0.7, 0.5],
        up: Z,
        about: ['strap', 'base', 'cover', 'lid'],
        room: 1.06,
        when: [0.54, 0.86],
      },
    ],
  }),

  ties: scene({
    base: FINISHED,
    about: ['plug_left', 'hand_left'],
    old: [...SHUT, ...HUB, 'plug_hub', ...LID, ...STRAP],
    small: TWO('tie_left'),
    move: (name, p) => {
      if (LID.includes(name)) return opened(device, name, span(p, 0, 0.24))
      if (name === 'plug_left')
        return {
          at: pluggedIn(span(p, 0.22, 0.46)),
          alpha: smooth(span(p, 0.22, 0.28)),
        }
      if (name === 'hand_left') return { alpha: smooth(span(p, 0.22, 0.28)) }
      if (starts(name, 'tie_left'))
        return {
          alpha: smooth(
            name.endsWith('0') ? span(p, 0.5, 0.53) : span(p, 0.74, 0.77)
          ),
        }
      return {}
    },
    dials: (p) => ({ left: 40 * (1 - smooth(span(p, 0.34, 0.49))) }),
    tie: tying({ tie_left_0: [0.5, 0.73], tie_left_1: [0.74, 0.98] }),
    looks: [
      {
        hub: true,
        from: [-0.62, 0.18, 0.76],
        up: WORN,
        about: ['tie_left_0', 'plug_left'],
        room: 1.5,
      },
    ],
  }),

  hands: scene({
    base: FINISHED,
    about: ALL,
    move: (name, p) => {
      if (LID.includes(name))
        return opened(device, name, 1 - span(p, 0.62, 0.84))
      if (name === 'bank') return come(p, [0.36, 0.58], back(X), 96)
      if (HAND('right').includes(name)) {
        const alpha = smooth(span(p, 0, 0.08))
        return name === 'plug_right'
          ? { alpha, ...pluggedOver(device, name, span(p, 0, 0.27)) }
          : { alpha }
      }
      return {}
    },
    // its cable comes with the ties on it. They go down when the plug is in
    dials: (p) => ({ right: 58 * (1 - smooth(span(p, 0.24, 0.36))) }),
    looks: [
      {
        hub: true,
        from: [-0.5, 0.3, 0.8],
        up: WORN,
        about: ['tray', 'plug_left', 'plug_right'],
        room: 1.05,
      },
      {
        from: [0.52, 0.72, 0.46],
        up: Z,
        about: ['strap', 'base', 'cover', 'lid'],
        room: 1.06,
        when: [0.3, 0.46],
      },
    ],
  }),
})
