import { Matrix4, Vector3 } from 'three'
import type { Tool } from '../tools'
import {
  type Cables,
  carry,
  type FingerLie,
  inBox,
  type Lie,
  type Node,
} from './cables'
import { mix, smooth } from './ease'
import type { Triple } from './parts'
import { curve, heading, lengths, piece, type Way } from './ropes'
import { LINKAGE, shift } from './travel'

/** What happens in every step of the assembly, found by the title that the step has in the guide. The page plays it, the pictures of the PDF show it half done.
 *  Millimetres in the axes of the finished tool: x to the camera side, y to finger A (right), z to the fingertips */

/** something that comes in, or is done, in a step */
export interface Come {
  /** names of parts. * at the end stands for any ending */
  readonly parts: readonly string[]
  /** from its place to where it comes from. Without it, `stand` moves it */
  readonly way?: Triple
  /** the same when the way has a corner: where it is at a distance */
  readonly path?: (far: number) => Triple
  /** how far away it is at first */
  readonly far: number
  /** how far away it is in the picture of the PDF */
  readonly lift?: number
  /** it sits on what came with this number, and goes along with it */
  readonly on?: number
  /** shares of the step's time */
  readonly time?: readonly [number, number]
  /** a screw */
  readonly turns?: number
  /** a point of the line about which it turns, if that isn't its middle */
  readonly about?: Triple
  /** easy to miss: orange */
  readonly small?: boolean
  /** not a part but a tool: it goes away again */
  readonly tool?: boolean
  /** it hangs on another part already: it doesn't appear, it only moves */
  readonly hangs?: boolean
}

/** everything that isn't told by a direction and a distance */
export interface Stand {
  readonly open?: number
  /** the crank with its lever, before the jaws are joined to it */
  readonly crank?: number
  readonly lie?: Partial<Omit<Lie, 'fingers'>> & {
    readonly fingers?: Readonly<Record<'a' | 'b', FingerLie>>
  }
}

export interface Act {
  /** parts that are there already. * at the end stands for any ending */
  readonly have: readonly string[]
  readonly come: readonly Come[]
  /** how everything stands. d: how far each entry of `come` is from its place */
  readonly stand?: (d: readonly number[]) => Stand
  readonly from: Triple
  readonly up: Triple
  /** what must be in the picture. Without it: what comes */
  readonly focus?: readonly string[]
  readonly room?: number
  /** these lie otherwise than in the step before, and no way leads from there to here: they vanish and appear again */
  readonly fresh?: readonly string[]
}

const X: Triple = [1, 0, 0]
const Y: Triple = [0, 1, 0]
const Z: Triple = [0, 0, 1]
const back = ([x, y, z]: Triple): Triple => [-x, -y, -z]

const finger = (side: 'a' | 'b') => {
  const k = side === 'a' ? 0 : 1
  return {
    dots: [`dot_${side}_*`],
    board: [`board_${k}`, `board_plug_${side}`, `lead_${side}_*`],
    cable: [`sleeve_${side}`, `wire_${side}_*`, `box_plug_${side}`],
    tie: [`finger_tie_${side}`],
    cap: [`film_${k}`, `cap_${k}`, `board_screw_${k}`],
  }
}
/** a finger with everything that is on it */
const whole = (side: 'a' | 'b'): readonly string[] => [
  `finger_${side}`,
  ...Object.values(finger(side)).flat(),
]
/** the same before its cable is tied */
const bare = (side: 'a' | 'b'): readonly string[] =>
  whole(side).filter((name) => name !== `finger_tie_${side}`)
const FINGERS = [...whole('a'), ...whole('b')]
/** the holes for the white dots go into the side of a finger in this direction. The side of the PiPER's finger leans, and its holes with it */
const HOLES: Readonly<Record<Tool, Triple>> = {
  piper: [0.9895, 0, 0.1445],
  metal: X,
  yam: X,
}
/** how far the two fingers are turned about their long axis while their dots go in */
const ROLLED = (32 * Math.PI) / 180
/** the camera's cable while it hangs out of the camera box, in the axes of the box */
const HANGS: readonly Triple[] = [
  [13, 6, -13],
  [19, 5.8, -13.4],
  [25, 5.2, -15.6],
  [30, 4.4, -20],
  [33, 3.6, -26],
  [35, 3, -33],
  [36, 2.5, -42],
  [36.5, 2, -54],
]
/** all that hangs on the one cable */
export const BUNDLE = [
  'hub',
  'solder',
  'usb',
  'cord',
  'usb_*',
  'camera_v5',
  'camera_minus',
  'camera_plus',
  'camera_ground',
  'camera_lead',
  'camera_plug',
  'inner_*',
  'lead_plug_*',
  'joint_a',
  'joint_b',
]
/** what of it is loose while it hangs out of the handle */
const LOOSE = BUNDLE.filter((name) => name !== 'cord')
/** Metal: how the USB cable goes through the slot of the camera box while it is still so many millimetres beside its place: turned to the side and up, degrees, and pulled back, mm. Found by trying: it touches nothing on this way */
const SLOT: readonly (readonly [number, number, number, number])[] = [
  [0, 0, 0, 0],
  [1, 10, 2.5, 0.5],
  [3, 15, 2.5, 0.5],
  [5, 20, 2.5, 1],
  [8, 20, 2.5, 2],
  [11, 22, 2.5, 3.5],
  [13, 34, 3, 4.4],
  [15, 41, 5, 6],
  [17, 50, 5, 7.5],
  [19, 55, 4, 9],
  [21, 55, 2.5, 10],
]
const PINS = ['axle', 'lever_pin', 'key', 'lever']
const TAIL = ['tail_plug', 'tail_tie_*']
const BOX = ['bracket', 'hub_screw']
const TIES = ['box_tie_*']
const CRANK = ['crank', 'bearing', 'crank_pin', 'roller']
const RAIL = ['rail', 'rail_0', 'rail_1', 'carriage_*']
/** a finger of the YAM on its jaw */
const ridden = (side: 'a' | 'b'): readonly string[] => [
  ...whole(side),
  `jaw_${side === 'a' ? 0 : 1}`,
  `finger_screw_${side}_*`,
  `finger_nut_${side}`,
]

export const actsOf = (
  tool: Tool,
  cables: Cables
): Readonly<Record<string, Act>> => {
  const { spot, way, usb, home, box: axes } = cables
  const { drawn, travel } = LINKAGE[tool]
  const V = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
  const X_ = V(1, 0, 0)
  const u = way(1, 0, 0)
  const c = way(0, 0, 1)
  const [U, C] = [u.toArray(), c.toArray()] as [Triple, Triple]
  /** along the view of the camera */
  const along = (far: number): Matrix4 => shift(c.x * far, c.y * far, c.z * far)
  /** 1: the finger cables are tied last, when the fingers sit on the tool */
  const late = tool === 'metal' ? 1 : 0
  /** the plug of the camera's cable waits above the plate until the camera comes */
  const UP = 5
  const waiting = { nodes: { ...home, lens: along(UP) }, up: UP } as const
  const mouth = usb.way[usb.mouth]

  // ------------------------------------------------ the hub and what hangs on it
  /** a part of the bundle put somewhere: a point of the box, and where its axes u and c look */
  const put = (
    from: Triple,
    to: Vector3,
    uTo: Vector3,
    cTo: Vector3
  ): Matrix4 =>
    carry({ at: spot(...from), x: u, y: c }, { at: to, x: uTo, y: cTo })
  const seat = -11.28 - 0.7071 * 4
  /** so much of the USB cable's jacket comes out of the closed handle. On the YAM it is the most */
  const reach = 0.93 * (lengths(usb.way)[usb.mouth] ?? 0)

  /** a place beside the end of the cable that comes out of the handle */
  const at = (x: number, y: number, z: number): Vector3 =>
    V(x + reach - 31, y, z).add(mouth)
  /** The hub hangs out of the front of the handle, its parts up when the handle lies on its left side */
  const hanging = ((): Readonly<Record<Node, Matrix4>> => {
    const down = V(0, -1, 0)
    return {
      usb: put([-5.4, 2, seat], at(31, -4, 6), V(1, -0.06, 0.1), down),
      hub: put([-7.4, 0, -20.7], at(46, -1.5, 7), V(1, -0.04, 0.08), down),
      lead: put([6, 6, -13.03], at(47, -4.5, 26), V(-0.3, 0, 1), down),
      lens: put([0, -13.2, -4.75], at(30, -4, 60), V(1, 0, 0.6), V(-0.6, 0, 1)),
      a: put(
        [-5.2, 17.15, -16.8],
        at(75, -5, 58),
        V(-0.25, 0, -1),
        V(1, 0, -0.25)
      ),
      b: put(
        [-5.2, -17.15, -16.8],
        at(76, -5, -48),
        V(-0.25, 0, 1),
        V(1, 0, 0.25)
      ),
    }
  })()

  /** The hub of the YAM is outside the picture while its handle is closed and its front is put on. The camera's cable lies away from the handle then, so that no plug without a cable looks into the picture */
  const away = {
    ...hanging,
    lens: put([0, -13.2, -4.75], at(56, -4, 62), V(1, 0, -0.5), V(0.5, 0, 1)),
  }

  /** so far to the open side of the handle */
  const sideways =
    (d: number) =>
    (point: Vector3): Vector3 =>
      point.clone().setY(point.y + d)
  const hungUsb = cables.usbOf({
    nodes: hanging,
    boxed: 0,
    open: drawn,
    box: home.hub,
    fingers: { a: { off: 0, pull: 0 }, b: { off: 0, pull: 0 } },
    tail: cables.tail,
  })

  /** The camera box in the hand, beside the front of the handle: turned about the place where the cable goes in. The YAM has more cable there, so its box is held further out. The last piece of the way is the same: its edge hooks onto the bar */
  const hand = (amount: number): Matrix4 => {
    const about = spot(-24, 2, -17.9)
    const more = tool === 'yam' ? 15 * smooth((amount - 0.35) / 0.65) : 0
    return shift(5 * amount + more, 0, -amount - more)
      .multiply(shift(about.x, about.y, about.z))
      .multiply(new Matrix4().makeRotationY(0.82 * amount))
      .multiply(shift(-about.x, -about.y, -about.z))
  }
  /** the leads that aren't in the box yet hang out of its two open sides: to the front (u) and to the right (y) */
  const beside = (box: Matrix4): Readonly<Record<Node, Matrix4>> => {
    const to = (from: Triple, at: Triple, uTo: Triple, cTo: Triple): Matrix4 =>
      put(from, spot(...at), way(...uTo), way(...cTo)).premultiply(box)
    return {
      ...inBox(box),
      lead: to([6, 6, -13.03], [1, 21, -19], [0.05, 1, 0], [0, 0, 1]),
      lens: to([0, -13.2, -4.75], [16, 58, -24], [1, -0.6, 0], [0.6, 1, -0.2]),
      a: to([-5.2, 17.15, -16.8], [52, 24, -22], [-1, -0.35, 0], [0, 0, 1]),
      b: to([-5.2, -17.15, -16.8], [57, -11, -22], [-1, 0.1, 0], [0, 0, 1]),
    }
  }

  /** Metal: while the empty box is screwed on, the hub lies over the handle */
  const beneath = ((): Readonly<Record<Node, Matrix4>> => {
    const at = (x: number, y: number, z: number): Vector3 =>
      V(x, y, z).add(mouth)
    return {
      usb: put([-5.4, 2, seat], at(24, 8, -14), V(0, 0, -1), X_),
      hub: put([-7.4, 0, -20.7], at(22, 8, -29), V(-0.12, 0.06, -1), X_),
      lead: put([6, 6, -13.03], at(24, 15, -48), V(-0.1, 0.35, -1), X_),
      lens: put([0, -13.2, -4.75], at(20, 24, -98), X_, V(-0.1, 0.1, -1)),
      a: put([-5.2, 17.15, -16.8], at(19, 50, -74), V(0.1, -0.35, 1), X_),
      b: put([-5.2, -17.15, -16.8], at(16, -4, -98), V(0.1, 0.1, 1), X_),
    }
  })()

  /** the last piece of the hub's way into the box, mm: it goes down */
  const DOWN = 9
  /** so high that it passes over the lips of the groove and, with its chips, over the post beside it. The end of the cable still fits above it */
  const HIGH = { end: 3.5, front: 4.8 } as const
  /** how far the hub is beside the box */
  const past = (far: number): number => Math.max(0, far - DOWN)
  /** The way of the hub into the camera box, as the box sees it. It comes from the open side, level and 4 to 5 mm too high. Then its end with the socket goes down and under the lips of the groove, and at last its other end goes down onto the post */
  const into = (far: number): Matrix4 => {
    const end = HIGH.end * smooth((far - 5) / 4)
    // a little higher still while the other end goes down: its crystal is close to the post
    const front = (HIGH.front + smooth((9 - far) / 2)) * smooth(far / 3)
    const from = u
      .clone()
      .multiplyScalar(1.5 * smooth((far - 3) / 2))
      .addScaledVector(c, end)
    const about = spot(-11.8, 0, -21.5)
    return shift(from.x, past(far), from.z)
      .multiply(shift(about.x, about.y, about.z))
      .multiply(new Matrix4().makeRotationY(-Math.asin((front - end) / 28.5)))
      .multiply(shift(-about.x, -about.y, -about.z))
  }
  /** PiPER, YAM: the end of the USB cable while the box still has to move so far. Its tip passes under the lip of the groove, then it goes up into it. In the slot of the wall it stays at its height */
  const dipping = (by: number): Matrix4 => {
    const dip = Math.min(by, 0.6)
    const about = spot(-17.7, 2, -16.9)
    return shift(about.x, about.y + by, about.z)
      .multiply(new Matrix4().makeRotationY(dip / 12.3))
      .multiply(shift(-about.x, -about.y, -about.z))
  }
  /** Metal: the end of the USB cable while it slides from the open side into the slot in the wall, by so many millimetres still. It is just long enough, so it turns to the opening of the handle and is pulled back a little */
  const sliding = (by: number): Matrix4 => {
    const i = Math.max(
      1,
      SLOT.findIndex(([at]) => at >= by)
    )
    const [a, b] = [SLOT[i - 1], SLOT[i]]
    const t = (by - a[0]) / (b[0] - a[0])
    const [turn, tilt, out] = [1, 2, 3].map((k) => mix(a[k], b[k], t))
    const [x, y, z] = [-18.1, 2, -16.9]
    return axes
      .clone()
      .multiply(shift(x, y + by, z))
      .multiply(new Matrix4().makeRotationZ((turn * Math.PI) / 180))
      .multiply(new Matrix4().makeRotationY((tilt * Math.PI) / 180))
      .multiply(shift(-x - 0.93 * out, -y, -z - 0.2 * out))
      .multiply(axes.clone().invert())
  }
  /** Metal: the box is on the bar already, the hub comes to it */
  const aloft = (far: number): Readonly<Record<Node, Matrix4>> => {
    const by = shift(0, past(far), 0).multiply(along(4 * smooth(far / DOWN)))
    const nodes = beside(new Matrix4())
    return {
      ...(Object.fromEntries(
        Object.entries(nodes).map(([name, at]) => [
          name,
          by.clone().multiply(at),
        ])
      ) as Record<Node, Matrix4>),
      hub: into(far),
      usb: sliding((21 * past(far)) / 36),
    }
  }

  // ------------------------------------------------ the finger cables before they are plugged in
  const cut = (line: Way, long: number): Way => {
    const last = lengths(line).findIndex((s) => s > long)
    return line.slice(0, last < 0 ? undefined : last + 1)
  }
  /** the camera's cable goes out of the open front at the height of its groove, and its plug hangs there */
  const ahead = (
    box: Matrix4
  ): { readonly camera: Way; readonly lens: Matrix4 } => {
    const [first, last] = [
      cables.camera[0],
      cables.camera[cables.camera.length - 1],
    ]
    const line = cut(
      curve([first, ...HANGS.map(([a, y, b]) => spot(a, y, b))]),
      lengths(cables.camera).at(-1) ?? 1
    ).map((point) => point.clone().applyMatrix4(box))
    return {
      camera: line,
      lens: carry(
        { at: last, x: heading(cables.camera, 'end'), y: u },
        {
          at: line[line.length - 1],
          x: heading(line, 'end'),
          y: way(0, 1, 0).transformDirection(box),
        }
      ),
    }
  }
  /** On the YAM the wires are held inside the finger. From there they run loosely through its round mouth, so far */
  const inside = tool === 'yam' ? 13.5 : 0
  /** a free cable: from the finger through these points, measured from its mouth, outwards for both fingers */
  const free = (
    side: 'a' | 'b',
    points: readonly Triple[],
    untied = 0
  ): Way => {
    const start = cables.start(side, untied)
    const out = heading(cables.loop(side, drawn), 'start')
    const k = side === 'a' ? 1 : -1
    return cut(
      curve([
        start,
        start.clone().addScaledVector(out, 5),
        ...[
          ...(inside > 0
            ? ([
                [-4, 1.4, 0],
                [0.5, 2.8, -0.3],
              ] as const)
            : []),
          ...points,
        ].map(([x, y, z]) =>
          V(start.x + inside + x, start.y + k * y, start.z + z)
        ),
      ]),
      cables.free(side, untied)
    )
  }
  /** the finger is on the tool or in the hand, its cable hangs down beside it */
  const loose = (side: 'a' | 'b', untied = 0): Way =>
    free(
      side,
      [
        ...(tool === 'yam'
          ? ([
              [14, 8, -4],
              [22, 14, -18],
            ] as const)
          : ([
              [15, 14, -5],
              [22, 19, -20],
            ] as const)),
        [22, 21, -40],
        [17, 21, -62],
        [12, 19, -90],
        [9, 17, -120],
        [8, 16, -150],
      ],
      untied
    )
  /** the finger lies on the table, its flat side up */
  const table = (side: 'a' | 'b'): Way => {
    const down = tableAt(side)
    return free(
      side,
      [
        ...(tool === 'yam'
          ? ([
              [13, 0.35 * down, -1],
              [24, 0.7 * down, -4],
            ] as const)
          : ([
              [10, 9, -1],
              [20, 16, -4],
            ] as const)),
        [32, down, -11],
        [42, down, -24],
        [44, down, -40],
        [36, down, -55],
        [20, down, -64],
        [0, down, -68],
        [-30, down, -68],
      ],
      late
    )
  }
  /** how far the table is below the place where the cable leaves the finger */
  const tableAt = (side: 'a' | 'b'): number =>
    Math.abs(cables.back[side] - cables.start(side, late).y) - 1.8
  /** the finger is in the hand, its cable hangs down on the outside */
  const aside = (side: 'a' | 'b'): Way =>
    free(side, [
      ...(tool === 'yam'
        ? ([
            [10, 9, -1],
            [15, 22, -6],
          ] as const)
        : ([
            [10, 10, -1],
            [13, 24, -6],
          ] as const)),
      [11, 38, -18],
      [8, 46, -38],
      [6, 49, -62],
      [5, 50, -90],
      [5, 50, -130],
    ])
  const hung = (): Readonly<Record<'a' | 'b', FingerLie>> => ({
    a: { off: 1, pull: 0, free: loose('a') },
    b: { off: 1, pull: 0, free: loose('b') },
  })

  // ------------------------------------------------ the USB cable on the table, straight through its plug
  const straight = ((): Way => {
    const end = usb.way[usb.way.length - 1]
    const all = lengths(usb.way).at(-1) ?? 1
    const line = Array.from({ length: 121 }, (_, i) => {
      const x = all * (1 - i / 120)
      const bend = Math.max(0, x - 62) / 40
      return V(end.x + x, end.y - 1.2 * bend ** 2, end.z + 3 * bend ** 2)
    })
    const long = lengths(line).at(-1) ?? all
    return piece(line, long - all, long)
  })()

  const onwards = [0, 60, 120, 200].map((s) => {
    const { x, y, z } = usb.way[usb.way.length - 1]
    return V(x - s, y - (s / 60) ** 2, z - 3 * (s / 60) ** 2)
  })

  // ------------------------------------------------ what is there after which step
  const open = ['left', ...PINS, ...TAIL, ...BUNDLE]
  const shut = [
    ...open,
    'right',
    'joint_screw_*',
    'joint_nut_*',
    'handle_nut_*',
  ]
  const cased = [...shut, 'case', 'handle_screw_*']
  const cranked = [...cased, ...CRANK, 'link_0', 'link_1', 'crank_screw_*']
  const blocked = [...cranked, 'block', 'case_screw_*']
  const barred = [...shut, 'bar', 'handle_screw_*']
  /** before the camera box is filled */
  const front = {
    piper: barred,
    metal: [...barred, 'bracket', 'bracket_screw_*'],
    yam: [...blocked, 'camera_bar', 'bar_screw_*'],
  }[tool]
  const boxed = [...front, ...BOX, ...TIES, 'bracket_screw_*']
  const railed = [
    ...boxed,
    ...(tool === 'yam' ? [] : CRANK),
    ...RAIL,
    'rail_screw_*',
  ]
  const plated = [
    ...railed,
    'plate_0',
    'plate_1',
    'link_*',
    'plate_screw_*',
    'crank_screw_*',
  ]
  /** both fingers are on their jaws, but crank and jaws aren't joined yet */
  const fingered = {
    piper: [
      ...railed,
      ...FINGERS,
      'link_*',
      'finger_screw_*',
      'finger_washer_*',
    ],
    metal: [...plated, ...FINGERS, 'finger_screw_*'],
    yam: [...railed, ...ridden('a'), ...ridden('b'), 'jaw_screw_*'],
  }[tool]
  const joined = {
    piper: [...fingered, 'crank_screw_*'],
    metal: fingered,
    yam: [...fingered, 'link_screw_*'],
  }[tool]
  const seen = [...joined, 'camera', 'camera_screw_*']
  const outside = { nodes: hanging, boxed: 0 } as const
  const beyond = { nodes: away, boxed: 0 } as const

  /** where finger A lies on the table while it is built */
  const laid = shift(40, 0, 0)

  /** the same on every tool */
  const common = (): Readonly<Record<string, Act>> => ({
    装白点: {
      have: ['finger_a', 'finger_b'],
      come: (['a', 'b'] as const).map((side) => ({
        parts: finger(side).dots,
        way: HOLES[tool],
        far: 40,
        lift: 9,
        small: true,
      })),
      // the sides with the holes are turned up a little, so that one sees the dots in them
      stand: () => ({
        lie: {
          fingers: {
            a: {
              off: 1,
              pull: 0,
              at: shift(20, 0, 0).multiply(
                new Matrix4().makeRotationZ(-ROLLED)
              ),
            },
            b: {
              off: 1,
              pull: 0,
              at: shift(-20, 0, 0).multiply(
                new Matrix4().makeRotationZ(Math.PI + ROLLED)
              ),
            },
          },
        },
      }),
      from: [0, -1, -0.34],
      up: Z,
      focus: ['finger_a', 'finger_b', 'dot_*'],
      room: 1.12,
    },

    装触摸板: {
      have: ['finger_a', 'dot_a_*'],
      come: [
        {
          parts: [...finger('a').board, ...finger('a').cable],
          far: 1,
          lift: 1,
        },
        ...(late ? [] : [{ parts: finger('a').tie, far: 0, small: true }]),
      ],
      stand: ([away]) => {
        // opened like a book: it turns about its long edge on the side of its socket
        const [x, y] = [-10.7, cables.front.a + 0.7]
        const board = shift(x, y, 0)
          .multiply(new Matrix4().makeRotationZ(-1.9 * away))
          .multiply(shift(-x, -y, 0))
        return {
          lie: {
            fingers: {
              a: {
                off: 1,
                pull: 0,
                at: laid,
                board,
                free: table('a'),
                untied: late,
              },
              b: { off: 1, pull: 0 },
            },
          },
        }
      },
      from: [0.62, -0.95, -0.42],
      up: Z,
      focus: ['finger_a', 'board_0'],
      room: 1.12,
    },

    盖上导电膜和软帽: {
      have: [
        'finger_a',
        'dot_a_*',
        ...finger('a').board,
        ...finger('a').cable,
        ...(late ? [] : finger('a').tie),
      ],
      come: [
        { parts: ['film_0'], way: back(Y), far: 60, lift: 13 },
        { parts: ['cap_0'], way: back(Y), far: 80, lift: 32 },
        {
          parts: ['board_screw_0'],
          way: back(Y),
          far: 90,
          lift: 47,
          small: true,
          turns: 6,
        },
      ],
      stand: () => ({
        lie: {
          fingers: {
            a: {
              off: 1,
              pull: 0,
              at: laid,
              free: table('a'),
              untied: late,
            },
            b: { off: 1, pull: 0 },
          },
        },
      }),
      from: [0.8, -0.72, -0.3],
      up: Z,
      focus: ['finger_a', 'film_0', 'cap_0', 'board_screw_0'],
    },

    装拨杆: {
      have: ['left'],
      come: [
        { parts: ['axle'], way: Z, far: 60, lift: 26, small: true },
        { parts: ['lever_pin'], way: Y, far: 60, lift: 26, small: true },
        { parts: ['key'], way: Y, far: 60, lift: 22, small: true },
        { parts: ['lever'], way: Y, far: 70, lift: 48 },
      ],
      from: [0.5, 0.85, 0.3],
      up: X,
      focus: ['left', 'lever', 'axle', 'key', 'lever_pin'],
      room: 1.05,
    },

    把线扎进尾塞: {
      have: [],
      come: [
        { parts: ['tail_plug'], far: 0 },
        { parts: ['usb', 'cord', 'tape'], far: 30, lift: 0 },
        { parts: ['tail_tie_*'], far: 0, small: true },
      ],
      stand: ([, d]) => ({
        lie: {
          ...outside,
          usb: straight.map(sideways(d)),
          tail: onwards.map(sideways(d)),
        },
      }),
      from: [0.12, 0.9, 0.42],
      up: Z,
      focus: ['tail_plug', 'tape'],
      room: 1.2,
    },

    把线放进手柄: {
      have: ['left', ...PINS],
      come: [{ parts: [...TAIL, ...BUNDLE], way: Y, far: 60, lift: 0 }],
      // all of it is laid in from the open side
      stand: ([d]) => ({
        lie: {
          ...outside,
          ...(d > 0 && {
            nodes: Object.fromEntries(
              Object.entries(hanging).map(([name, at]) => [
                name,
                shift(0, d, 0).multiply(at),
              ])
            ) as Record<Node, Matrix4>,
            usb: hungUsb.map(sideways(d)),
            tail: cables.tail.map(sideways(d)),
          }),
        },
      }),
      from: [0.32, 0.9, 0.24],
      up: X,
      focus: ['left', 'tail_plug', 'hub', 'joint_a', 'joint_b', 'camera_plug'],
      room: 1.05,
    },

    合上手柄: {
      have: open,
      come: [
        // first its nuts, while it is still in the hand
        { parts: ['right'], way: Y, far: 90, lift: 46, time: [0.26, 0.5] },
        // two are pushed into their slots from the inside of the grip
        ...([-1, 1] as const).map((side) => ({
          parts: [side < 0 ? 'joint_nut_2' : 'joint_nut_3'],
          path: (far: number): Triple => [
            0,
            -Math.max(0, far - 8),
            side * Math.min(far, 8),
          ],
          far: 30,
          lift: 17,
          on: 0,
          small: true,
          time: [0.03, 0.25] as const,
        })),
        {
          parts: ['joint_nut_0', 'joint_nut_1'],
          way: Y,
          far: 40,
          lift: 16,
          on: 0,
          small: true,
          time: [0.03, 0.25],
        },
        {
          parts: ['joint_screw_*'],
          way: back(Y),
          far: 60,
          lift: 26,
          small: true,
          turns: 6,
          time: [0.46, 0.7],
        },
        {
          parts: ['handle_nut_0', 'handle_nut_1'],
          way: Y,
          far: 50,
          lift: 26,
          on: 0,
          small: true,
          time: [0.68, 0.9],
        },
        {
          parts: ['handle_nut_2', 'handle_nut_3'],
          way: back(Y),
          far: 50,
          lift: 26,
          small: true,
          time: [0.68, 0.9],
        },
      ],
      stand: () => ({ lie: tool === 'yam' ? beyond : outside }),
      from: [-0.12, -0.38, -0.92],
      up: X,
      focus: ['left', 'right', 'joint_screw_*', 'joint_nut_*', 'handle_nut_*'],
      room: 1.02,
    },

    准备曲柄: {
      have: [],
      come: [
        { parts: ['crank'], far: 0 },
        { parts: ['bearing'], way: back(Z), far: 30, lift: 15, small: true },
        { parts: ['crank_pin'], way: back(Z), far: 36, lift: 20, small: true },
        { parts: ['roller'], way: back(Z), far: 50, lift: 38, small: true },
      ],
      from: [0.55, 0.4, -0.73],
      up: Z,
      room: 1.1,
    },

    插夹指线: {
      have: joined,
      come: [
        { parts: finger('a').cable, far: 12, lift: 12, hangs: true },
        { parts: finger('b').cable, far: 12, lift: 12, hangs: true },
      ],
      stand: ([a, b]) => ({
        lie: {
          ...waiting,
          fingers: { a: { off: 0, pull: a }, b: { off: 0, pull: b } },
        },
      }),
      from: [0.1, 0.42, -0.9],
      up: X,
      focus: ['bracket', 'box_plug_*', 'sleeve_*'],
      room: 1.02,
    },

    装相机: {
      have: joined,
      come: [
        { parts: ['camera'], way: C, far: 50, lift: 22 },
        { parts: ['camera_plug', 'camera_lead'], far: 0 },
        {
          parts: ['camera_screw_*'],
          way: C,
          far: 40,
          lift: 14,
          on: 0,
          small: true,
          turns: 6,
        },
      ],
      stand: ([d]) => ({
        lie: {
          nodes: { ...home, lens: along(Math.min(d, UP)) },
          up: Math.min(d, UP),
        },
      }),
      from: [0.62, -0.5, 0.6],
      up: X,
      focus: ['bracket', 'camera', 'camera_screw_*'],
      room: 1.25,
    },

    扣上后盖: {
      have: seen,
      come: [{ parts: ['cover'], way: C, far: 90, lift: 48 }],
      from: [0.62, 0.55, 0.45],
      up: X,
      focus: ['cover', 'bracket'],
      room: 1.3,
    },

    贴定位码: {
      have: [...seen, 'cover'],
      come: [
        { parts: ['tag_back'], way: back(C), far: 40, lift: 12 },
        // past the finger cables: from the front, close to the wall
        ...([-1, 1] as const).map((side) => ({
          parts: [side < 0 ? 'tag_left' : 'tag_right'],
          path: (far: number): Triple => {
            const front = c.clone().multiplyScalar(Math.max(0, far - 8))
            return [front.x, side * Math.min(far, 8), front.z]
          },
          far: 34,
          lift: 8,
        })),
        { parts: ['tag_top'], way: U, far: 40, lift: 12 },
        { parts: ['tag_handle'], way: [0.573, 0, -0.819], far: 40, lift: 12 },
      ],
      stand: () => ({ open: 34 }),
      from: [0.62, 0.55, 0.45],
      up: X,
    },
  })
  /** the joint boards and the ties. box: where the camera box is meanwhile */
  const fill = (
    box: Matrix4,
    joint: Pick<Act, 'from' | 'up'>,
    hold: Pick<Act, 'from' | 'up'>
  ): Readonly<Record<string, Act>> => ({
    放进小转接板: {
      have: [...front, ...BOX],
      come: [
        { parts: ['joint_a', 'lead_plug_a'], far: 40, lift: 18, hangs: true },
        { parts: ['joint_b', 'lead_plug_b'], far: 40, lift: 18, hangs: true },
        { parts: ['inner_*'], far: 0 },
      ],
      stand: ([a, b]) => {
        const { camera, lens } = ahead(box)
        return {
          lie: {
            box,
            through: 'sides',
            camera,
            nodes: {
              ...inBox(box),
              lens,
              a: box.clone().multiply(shift(0, a, 0)),
              b: box.clone().multiply(shift(0, -b, 0)),
            },
          },
        }
      },
      ...joint,
      focus: ['bracket', 'joint_a', 'joint_b'],
      room: 1.15,
    },

    扎住两条线: {
      have: [...front, ...BOX],
      come: [
        { parts: ['camera_lead', 'camera_plug'], far: UP, lift: 0 },
        { parts: TIES, far: 0, small: true },
      ],
      // the plug comes up through the square hole
      stand: ([d]) => ({
        lie: {
          box,
          up: UP - d,
          nodes: { ...inBox(box), lens: box.clone().multiply(along(UP - d)) },
        },
      }),
      ...hold,
      focus: ['bracket', 'camera_plug'],
      room: 1.15,
    },
  })
  /** PiPER, YAM: the camera box is filled in the hand and put on afterwards */
  const boxInHand = (): Readonly<Record<string, Act>> => ({
    ...fill(
      hand(1),
      { from: [0.62, 0.4, 0.72], up: Z },
      { from: [0.62, 0.42, 0.66], up: Z }
    ),
    放进集线小板: {
      have: front,
      come: [
        { parts: ['bracket'], far: 60 + DOWN, lift: 30 + DOWN },
        {
          parts: ['hub_screw'],
          way: C,
          far: 50,
          lift: 26,
          small: true,
          turns: 6,
        },
        { parts: BUNDLE, far: 0 },
      ],
      stand: ([d]) => {
        // the box goes over the hub. The end of the cable slides into the slot of its wall
        const box = hand(1).multiply(into(d).invert())
        return {
          lie: {
            box,
            through: 'front',
            nodes: {
              ...beside(hand(1)),
              usb: box.clone().multiply(dipping(past(d))),
            },
          },
        }
      },
      from: [0.3, 0.8, 0.62],
      up: Z,
      focus: ['bracket', 'hub_screw', 'joint_a', 'joint_b', 'camera_plug'],
      room: 1.0,
      // it hung in front of the handle, now it is held in the hand
      fresh: LOOSE,
    },

    装上相机盒: {
      have: [...front, ...BOX, ...TIES],
      come: [
        { parts: ['bracket'], far: 1, lift: 0.42, hangs: true },
        {
          parts: ['bracket_screw_*'],
          way: Z,
          far: 60,
          lift: 30,
          small: true,
          turns: 8,
        },
      ],
      stand: ([d]) => ({
        lie: {
          box: hand(d),
          up: UP,
          nodes: { ...inBox(hand(d)), lens: hand(d).multiply(along(UP)) },
        },
      }),
      from: [0.62, 0.6, 0.5],
      up: Z,
      focus: ['bracket', 'bracket_screw_*'],
      room: 1.35,
    },
  })
  /** PiPER, Metal: one crossbar, one rail */
  const oneRail = (): Readonly<Record<string, Act>> => ({
    装横梁: {
      have: shut,
      come: [
        { parts: ['bar'], way: Z, far: 90, lift: 40 },
        {
          parts: ['handle_screw_*'],
          way: Z,
          far: 60,
          lift: 20,
          on: 0,
          small: true,
          turns: 6,
        },
      ],
      stand: () => ({ lie: outside }),
      from: [0.5, 0.52, 0.7],
      up: X,
      focus: ['bar', 'handle_screw_*', 'left', 'right'],
      room: 1.0,
    },

    装曲柄和导轨: {
      have: boxed,
      come: [
        { parts: CRANK, way: Z, far: 60, lift: 28 },
        { parts: RAIL, way: Z, far: 100, lift: 58 },
        {
          parts: ['rail_screw_*'],
          way: Z,
          far: 50,
          lift: 16,
          on: 1,
          small: true,
          turns: 6,
        },
      ],
      stand: () => ({
        open: 3,
        crank: drawn,
        lie: waiting,
      }),
      from: [0.62, 0.5, 0.6],
      up: X,
      focus: ['bar', 'rail', 'rail_screw_*', 'crank'],
      room: 1.02,
    },
  })
  const outer = ['a', 'b'].flatMap((rail) =>
    [0, 3].map((k) => `rail_screw_${rail}_${k}`)
  )
  const own: Readonly<Record<Tool, () => Readonly<Record<string, Act>>>> = {
    piper: () => ({
      ...oneRail(),
      ...boxInHand(),
      给夹指装上连杆: {
        have: FINGERS,
        come: [
          { parts: ['link_0'], way: back(Z), far: 50, lift: 18 },
          { parts: ['link_1'], way: back(Z), far: 50, lift: 18 },
          ...[0, 1].map((k) => ({
            parts: [`link_screw_${k}`],
            way: back(Z),
            far: 50,
            lift: 18,
            on: k,
            small: true,
            turns: 6,
          })),
        ],
        stand: () => ({
          open: 32,
          lie: {
            fingers: {
              a: { off: 1, pull: 0, free: aside('a') },
              b: { off: 1, pull: 0, free: aside('b') },
            },
          },
        }),
        from: [0.72, 0.12, -0.68],
        up: Z,
        focus: ['finger_a', 'finger_b', 'link_*', 'link_screw_*'],
        room: 1.05,
      },

      装夹指: {
        have: railed,
        come: [
          { parts: whole('a'), way: Z, far: 90, lift: 34 },
          { parts: whole('b'), way: Z, far: 90, lift: 34 },
          ...[0, 1].map((k) => ({
            parts: [`link_${k}`, `link_screw_${k}`],
            way: Z,
            far: 90,
            lift: 34,
          })),
          ...[0, 1].flatMap((k) => [
            {
              parts: [`finger_washer_${'ab'[k]}_*`],
              way: Z,
              far: 60,
              lift: 20,
              on: k,
              small: true,
            },
            {
              parts: [`finger_screw_${'ab'[k]}_*`],
              way: Z,
              far: 70,
              lift: 28,
              on: k,
              small: true,
              turns: 6,
            },
          ]),
        ],
        stand: () => ({ open: 34, lie: { ...waiting, fingers: hung() } }),
        from: [0.62, 0.55, 0.55],
        up: X,
        focus: ['finger_a', 'finger_b', 'bar'],
        room: 1.02,
      },

      接上曲柄: {
        have: fingered,
        come: [
          {
            parts: ['crank_screw_*'],
            way: Z,
            far: 60,
            lift: 24,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({
          open: travel - 8,
          lie: { ...waiting, fingers: hung() },
        }),
        from: [0.3, 0.1, 0.95],
        up: X,
        focus: ['crank', 'link_*', 'crank_screw_*'],
        room: 1.25,
      },
    }),

    metal: () => ({
      ...oneRail(),
      ...fill(
        new Matrix4(),
        { from: [0.62, 0.4, 0.72], up: Z },
        { from: [0.62, 0.42, 0.66], up: Z }
      ),
      装上相机盒: {
        have: barred,
        come: [
          { parts: ['bracket'], way: X, far: 90, lift: 0 },
          {
            // laid in by hand through the gap between the box and its foot
            parts: ['bracket_screw_*'],
            path: (far) => [Math.min(far, 8.7), 0, Math.min(0, 8.7 - far)],
            far: 60,
            lift: 5.5,
            small: true,
            turns: 6,
          },
          {
            parts: ['hex_key_1'],
            way: X,
            far: 130,
            lift: 5.5,
            tool: true,
            turns: 6,
            about: [37.7, 10, -20.5],
          },
          {
            parts: ['hex_key_0'],
            way: X,
            far: 130,
            tool: true,
            turns: 6,
            about: [37.7, -10, -20.5],
          },
        ],
        stand: () => ({ lie: { nodes: beneath, boxed: 0 } }),
        from: [0.26, 0.77, -0.52],
        up: Z,
        focus: ['bracket', 'bracket_screw_*', 'hex_key_1'],
        room: 1.1,
        // on the way over the handle it would meet the plug of the camera's cable
        fresh: ['joint_a', 'lead_plug_a', 'inner_a_*'],
      },

      放进集线小板: {
        have: front,
        come: [
          { parts: BUNDLE, far: 36 + DOWN, lift: 28 + DOWN, hangs: true },
          {
            parts: ['hub_screw'],
            way: C,
            far: 50,
            lift: 26,
            small: true,
            turns: 6,
          },
        ],
        stand: ([d]) => ({
          lie: { nodes: aloft(d), through: 'front' },
        }),
        from: [0.3, 0.8, 0.62],
        up: Z,
        focus: ['bracket', 'hub_screw', 'hub', 'joint_a', 'camera_plug'],
        room: 1.05,
        fresh: LOOSE,
      },

      给转接板装上连杆: {
        have: ['plate_0', 'plate_1'],
        come: [
          { parts: ['link_0'], way: back(Z), far: 50, lift: 18 },
          { parts: ['link_1'], way: back(Z), far: 50, lift: 18 },
          ...[0, 1].map((k) => ({
            parts: [`link_screw_${k}`],
            way: back(Z),
            far: 50,
            lift: 18,
            on: k,
            small: true,
            turns: 6,
          })),
        ],
        stand: () => ({ open: 32 }),
        from: [0.72, 0.12, -0.68],
        up: Z,
        focus: ['plate_0', 'plate_1', 'link_*', 'link_screw_*'],
        room: 1.05,
      },

      装转接板: {
        have: railed,
        come: [
          ...[0, 1].map((k) => ({
            parts: [`plate_${k}`, `link_${k}`, `link_screw_${k}`],
            way: Z,
            far: 90,
            lift: 34,
          })),
          ...[0, 1].map((k) => ({
            parts: [`plate_screw_${'ab'[k]}_*`],
            way: Z,
            far: 60,
            lift: 20,
            on: k,
            small: true,
            turns: 6,
          })),
        ],
        stand: () => ({ open: 34, lie: waiting }),
        from: [0.62, 0.5, 0.6],
        up: X,
        focus: ['bar', 'plate_*'],
        room: 1.02,
      },

      接上曲柄: {
        have: plated.filter((name) => name !== 'crank_screw_*'),
        come: [
          {
            parts: ['crank_screw_*'],
            way: Z,
            far: 60,
            lift: 24,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({ open: travel, lie: waiting }),
        from: [0.3, 0.1, 0.95],
        up: X,
        focus: ['crank', 'link_*', 'crank_screw_*', 'plate_0', 'plate_1'],
        room: 1.05,
      },

      '装夹指，扎线': {
        have: plated,
        come: [
          // the picture shows A finished and B on its way
          { parts: bare('a'), way: Z, far: 90, lift: 0 },
          { parts: bare('b'), way: Z, far: 90, lift: 34 },
          ...[0, 1].map((k) => ({
            parts: [`finger_screw_${'ab'[k]}_*`],
            way: Z,
            far: 70,
            lift: k * 24,
            on: k,
            small: true,
            turns: 6,
          })),
          // the wires go over the head of the front screw and into the small box
          { parts: [], far: 1, lift: 0 },
          { parts: [], far: 1, lift: 1 },
          { parts: ['finger_tie_a'], far: 0, small: true },
          { parts: ['finger_tie_b'], far: 0, small: true },
        ],
        stand: ([, , , , a, b]) => ({
          open: 34,
          lie: {
            ...waiting,
            fingers: {
              a: { off: 1, pull: 0, untied: a, free: loose('a', a) },
              b: { off: 1, pull: 0, untied: b, free: loose('b', b) },
            },
          },
        }),
        from: [0.72, 0.3, 0.62],
        up: X,
        focus: ['finger_a', 'finger_b', 'bar'],
        room: 1.02,
      },
    }),

    yam: () => ({
      ...boxInHand(),
      装壳体: {
        have: shut,
        come: [
          { parts: ['case'], way: Z, far: 90, lift: 40 },
          {
            parts: ['handle_screw_*'],
            way: Z,
            far: 60,
            lift: 30,
            on: 0,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({ lie: beyond }),
        from: [0.5, 0.52, 0.7],
        up: X,
        focus: ['case', 'handle_screw_*', 'left', 'right'],
        room: 1.0,
      },

      装曲柄和连杆: {
        have: cased,
        come: [
          { parts: CRANK, way: Z, far: 60, lift: 26 },
          { parts: ['link_0', 'link_1'], way: Z, far: 90, lift: 48 },
          {
            parts: ['crank_screw_*'],
            way: Z,
            far: 50,
            lift: 16,
            on: 1,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({ lie: beyond }),
        from: [0.5, 0.42, 0.75],
        up: X,
        focus: ['case', 'crank', 'link_*', 'crank_screw_*'],
        room: 1.1,
      },

      装底座: {
        have: cranked,
        come: [
          { parts: ['block'], way: Z, far: 90, lift: 42 },
          {
            parts: ['case_screw_*'],
            way: back(Z),
            far: 60,
            lift: 26,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({ lie: beyond }),
        from: [0.55, 0.62, 0.55],
        up: X,
        focus: ['block', 'case', 'case_screw_*'],
        room: 1.1,
      },

      装相机横杆: {
        have: blocked,
        come: [
          { parts: ['camera_bar'], way: Z, far: 90, lift: 40 },
          {
            parts: ['bar_screw_0', 'bar_screw_2'],
            way: Y,
            far: 50,
            lift: 20,
            on: 0,
            small: true,
            turns: 6,
          },
          {
            parts: ['bar_screw_1', 'bar_screw_3'],
            way: back(Y),
            far: 50,
            lift: 20,
            on: 0,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({ lie: beyond }),
        from: [0.55, 0.5, 0.67],
        up: X,
        focus: ['block', 'case', 'camera_bar', 'bar_screw_*'],
        room: 1.05,
      },

      装导轨: {
        have: boxed,
        come: [
          { parts: RAIL, way: Z, far: 90, lift: 34, time: [0.05, 0.32] },
          {
            parts: outer,
            way: Z,
            far: 50,
            lift: 16,
            on: 0,
            small: true,
            turns: 6,
            time: [0.28, 0.52],
          },
          // the carriages are pushed aside: they hide the other holes
          { parts: [], far: 1, lift: 1, time: [0.52, 0.66] },
          {
            parts: ['rail_screw_*'],
            way: Z,
            far: 50,
            lift: 16,
            on: 0,
            small: true,
            turns: 6,
            time: [0.66, 0.9],
          },
        ],
        stand: ([, , middle]) => ({
          open: mix(51.2, 21, middle),
          crank: drawn,
          lie: waiting,
        }),
        from: [0.6, 0.42, 0.68],
        up: X,
        focus: ['block', 'camera_bar', 'rail_*', 'rail_screw_*'],
        room: 1.05,
      },

      给滑座装上夹指: {
        have: [],
        come: [
          { parts: whole('a'), way: Z, far: 80, lift: 34 },
          {
            parts: ['finger_nut_a'],
            way: back(Z),
            far: 40,
            lift: 12,
            small: true,
          },
          {
            parts: ['finger_screw_a_0'],
            way: Z,
            far: 60,
            lift: 26,
            on: 0,
            small: true,
            turns: 6,
          },
          {
            parts: ['finger_screw_a_1', 'finger_screw_a_2'],
            way: back(Z),
            far: 60,
            lift: 26,
            small: true,
            turns: 6,
          },
          { parts: ['jaw_0'], far: 0 },
        ],
        stand: () => ({
          lie: {
            fingers: {
              a: { off: 1, pull: 0, free: aside('a') },
              b: { off: 1, pull: 0 },
            },
          },
        }),
        from: [-0.62, 0.72, -0.2],
        up: Z,
        focus: ['finger_a', 'jaw_0', 'finger_screw_a_*', 'finger_nut_a'],
        room: 1.05,
      },

      装滑座: {
        have: railed,
        come: [
          { parts: ridden('a'), way: Z, far: 90, lift: 36 },
          { parts: ridden('b'), way: Z, far: 90, lift: 36 },
          ...(['a', 'b'] as const).map((side, k) => ({
            parts: [`jaw_screw_${side}_*`],
            way: Z,
            far: 60,
            lift: 22,
            on: k,
            small: true,
            turns: 6,
          })),
        ],
        stand: () => ({ open: 34, lie: { ...waiting, fingers: hung() } }),
        from: [0.62, 0.55, 0.55],
        up: X,
        focus: ['finger_a', 'finger_b', 'block', 'jaw_*'],
        room: 1.02,
      },

      接上滑座: {
        have: fingered,
        come: [
          {
            parts: ['link_screw_*'],
            way: back(Z),
            far: 60,
            lift: 24,
            small: true,
            turns: 6,
          },
        ],
        stand: () => ({
          open: travel,
          lie: { ...waiting, fingers: hung() },
        }),
        from: [0.42, 0.42, -0.8],
        up: X,
        focus: ['jaw_*', 'case', 'link_*', 'link_screw_*'],
        room: 1.05,
      },
    }),
  }
  return { ...common(), ...own[tool]() }
}
