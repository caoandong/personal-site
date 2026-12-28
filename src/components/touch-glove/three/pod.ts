import {
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Quaternion,
  Vector2,
  Vector3,
} from 'three'
import { LOOKS, makePiece, nearestOnly, plain } from './coats'
import { ease, mix, smooth } from './ease'
import { dressed, type Kit, pieceOf, SMALL } from './kit'
import {
  across,
  along,
  type Loom,
  makeCord,
  makeLoom,
  soft,
  type Way,
} from './line'
import { data, type Model } from './model'
import { solid, type Who } from './pad'
import type { Id, Put } from './story'
import { TABLE } from './strip'
import { makeTape, makeTie, TIE } from './tie'
import {
  BOARDS,
  type Cable,
  CABLES,
  finer,
  type Frames,
  framesAt,
  GROUND,
  soldered,
  type State,
  stateAt,
  waysAt,
} from './wires'

/** The small box on the table while it is being built: a sleeve that is closed at the wrist, a soft front cap, two hub boards and all their wires. The sleeve stays where it is, everything else comes to it.
 *  Measured from the middle of the closed box: x across the hand, y to the fingers, z away from the hand. On the table the fingers are on the right.
 *  t runs through six steps of the guide: to 1 the wires are pushed through, to 2 three cables are soldered on, to 3 the others, to 4 the USB cable gets its ties, to 5 the wires are pressed flat, to 6 the box is closed */

const { pod } = data
const to = (x: number, y: number, z: number): Matrix4 =>
  new Matrix4().makeTranslation(x, y, z)
const PLACE = TABLE.clone()
  .multiply(to(50, 42, 0.9))
  .multiply(new Matrix4().makeRotationZ(-Math.PI / 2))
/** a direction of the box on the table */
const facing = (x: number, y: number, z: number): Vector3 =>
  new Vector3(x, y, z).transformDirection(PLACE)

/** wires of the cable to the computer, in the order of the pads: ground, D+, D−, 5 V */
const USB = ['wire-black', 'wire-green', 'wire-white', 'wire-red'] as const

type Through = Who | 'usb'
/** when a cable is pushed through its hole */
const PUSHED: Readonly<Record<Through, readonly [number, number]>> = {
  usb: [0.03, 0.27],
  thumb: [0.18, 0.4],
  index: [0.34, 0.58],
  middle: [0.42, 0.66],
  ring: [0.5, 0.74],
  little: [0.58, 0.82],
  'palm-upper': [0.66, 0.9],
  'palm-heel': [0.74, 0.98],
}
/** when both boards are laid down, and when the pieces of tape and the two ties come */
type Two<T> = Readonly<Record<0 | 1, T>>
type Range = readonly [number, number]
const COME: Two<Range> = [
  [1.02, 1.11],
  [1.05, 1.14],
]
const TAPED: Two<Range> = [
  [3.03, 3.17],
  [3.09, 3.23],
]
const TIED: Two<Range> = [
  [3.26, 3.6],
  [3.62, 3.96],
]

/** points of a wire beyond its hole, and how much of it is there, in mm */
const OUTER = 56
const LONG = 128
/** how far a cable is away before it is pushed through */
const AWAY = 118
/** the stripped end, in points of a wire */
const BARE = 3
const ZERO = new Vector3()

const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)
const middleOf = (points: Way): Vector3 =>
  points
    .reduce((sum, point) => sum.add(point), v(0, 0, 0))
    .multiplyScalar(1 / Math.max(1, points.length))

/** From its place inside the box a cable goes straight through its hole and then down onto the table. ahead: 1 to the fingers, −1 to the wrist. half: half its thickness */
const outside = (
  from: Vector3,
  ahead: number,
  mouth: number,
  half: number
): Way => {
  const { x, y, z } = from
  const [hole, down] = [pod.hole, GROUND + half]
  const at = (far: number): number => mouth + ahead * far
  return along(
    soft(
      [
        from,
        v(x, mix(y, mouth, 0.35), mix(z, hole, 0.3)),
        v(x, mix(y, mouth, 0.7), mix(z, hole, 0.85)),
        v(x, at(0), hole),
        v(x * 1.05, at(8), hole - 0.7),
        v(x * 1.2, at(21), mix(down, hole, 0.42)),
        v(x * 1.45, at(40), down + 0.3),
        v(x * 1.9, at(75), down),
        v(x * 2.5, at(130), down),
        v(x * 3.3, at(200), down),
      ],
      12
    ),
    260
  )
}

/** the four wires of a cable about its middle line, twisted a little. They begin as they come out of the box */
const twisted = (way: Way): readonly Way[] => {
  const frames = across(way)
  let far = 0
  const turns = way.map((point, i) => {
    far += i ? point.distanceTo(way[i - 1] ?? point) : 0
    return far / 46
  })
  return [0, 1, 2, 3].map((k) =>
    way.map((point, i) => {
      const [up, side] = frames[i] ?? [ZERO, ZERO]
      const angle = 2 * Math.PI * ((turns[i] ?? 0) + k / 4 + 0.125)
      return point
        .clone()
        .addScaledVector(up, 0.445 * Math.cos(angle))
        .addScaledVector(side, 0.445 * Math.sin(angle))
    })
  )
}

/** The jacket of the USB cable, from its end inside the box */
const jacketAt = ({ lead, sink }: State): Way =>
  outside(v(0, lead, pod.hole - sink), -1, -pod.end, 1.75)

/** the ways of the four wires of a cable, the stripped ends first */
const wiresAt = (
  cable: Cable,
  t: number,
  state: State,
  frames: Frames
): readonly Way[] => {
  const inner = waysAt(cable, t, frames).map(finer)
  if (cable === 'link') return inner
  const front = cable !== 'usb' && pod.cables[cable].front
  const outer =
    cable === 'usb'
      ? jacketAt(state)
      : outside(
          middleOf(inner.map((way) => way.at(-1) ?? ZERO)),
          front ? 1 : -1,
          front ? state.front + pod.end : -pod.end,
          0.76
        )
  const push = AWAY * (1 - ease(t, ...PUSHED[cable]))
  if (!push) {
    const rest = twisted(along(outer, OUTER, 0, LONG))
    return inner.map((way, k) => [...way, ...(rest[k] ?? []).slice(1)])
  }
  // the whole cable moves along the way on which it will lie
  const rest = twisted(outer)
  return inner.map((way, k) => {
    const whole = [...way, ...(rest[k] ?? []).slice(1)]
    return [
      ...along(whole, BARE, push, push + 2.8),
      ...along(
        whole,
        way.length + OUTER - 1 - BARE,
        push + 3.4,
        push + 18 + LONG
      ),
    ]
  })
}

/** a joint: solder that runs up a wire a little */
const DROP = new LatheGeometry(
  (
    [
      [0.8, 0],
      [0.7, 0.14],
      [0.52, 0.36],
      [0.4, 0.68],
      [0.34, 0.95],
      [0.2, 1.05],
      [0, 1.08],
    ] as const
  ).map(([r, h]) => new Vector2(r, h)),
  20
).rotateX(-Math.PI / 2)

/** the holes of a board that are used, and the cable that is soldered into them */
const padsOf = (board: 0 | 1) =>
  CABLES.flatMap((cable) => {
    const own =
      cable === 'usb'
        ? { board: 0, port: 'USB_IN' }
        : cable === 'link'
          ? { board, port: board ? 'USB_IN' : 'USB4' }
          : pod.cables[cable]
    return own.board === board
      ? pod.ports[own.port as keyof typeof pod.ports].map((pad, k) => ({
          cable,
          k,
          pad,
        }))
      : []
  })

/** Where a board lies in the directions of framesAt: its own zero is on the side without chips. Board B points the other way */
const SEATS = [0, 1].map((k) =>
  to(0, pod.seats[k as 0 | 1]?.[10] ?? 0, -(pod.board[2] ?? 0)).multiply(
    new Matrix4().makeRotationZ(k * Math.PI)
  )
)
/** top of the crystal, from the side with the chips */
const CRYSTAL = { x: -0.24, y: 8.92, top: 4.5 }

/** corners of the space round both ties and the bare ends of the wires, on the table */
const aroundTies = (): number[] => {
  const { lead, sink } = stateAt(4)
  return [-6, 6].flatMap((x) =>
    [lead - 11, lead + 9].flatMap((y) =>
      [-6, 6].flatMap((z) =>
        v(x, y, pod.hole - sink + z)
          .applyMatrix4(PLACE)
          .toArray()
      )
    )
  )
}

export const layPod = (kit: Pick<Kit, 'add'>, model: Model) => {
  const lay = (name: string, part: string): void =>
    kit.add(name, pieceOf(model, part, PLACE))
  lay('tube', 'sleeve')
  lay('stopper_front', 'front')

  // the boards, and on them the solder joints
  const joints = ([0, 1] as const).map((board) => {
    const parts = dressed(model, 'hub')
    const tin = plain({ ...LOOKS.tin, roughness: 0.24 })
    const all = padsOf(board)
    const drops = solid(new InstancedMesh(DROP, tin.material, all.length))
    drops.frustumCulled = false
    const hub = nearestOnly(
      makePiece(new Group().add(...parts.map(({ mesh }) => mesh)), [
        ...parts.map(({ coat }) => coat),
        tin,
      ])
    )
    hub.group.add(drops)
    kit.add(`hub_${board}`, hub)
    const step = new Matrix4()
    return (t: number): void => {
      all.forEach(({ cable, k, pad: [x = 0, y = 0] }, i) => {
        const [a, b] = soldered(cable)
        const from = a + (b - a) * (0.62 + 0.095 * k)
        const s = Math.max(0.001, ease(t, from, from + 0.12 * (b - a)))
        step.makeScale(s, s, s).setPosition(x, y, -0.04)
        drops.setMatrixAt(i, step)
      })
      drops.instanceMatrix.needsUpdate = true
    }
  })

  const looms = new Map<Cable, Loom>()
  for (const cable of CABLES) {
    const looks = cable === 'usb' || cable === 'link' ? USB : SMALL
    const [first] = wiresAt(cable, 1, stateAt(1), framesAt(stateAt(1)))
    const loom = makeLoom(looks, first?.length ?? 2, BARE)
    loom.inner.applyMatrix4(PLACE)
    kit.add(`loom_${cable}`, loom)
    looms.set(cable, loom)
  }
  const black = plain(LOOKS.black)
  const jacket = makeCord(along(jacketAt(stateAt(0)), 260), 1.75, black, 18)
  jacket.group.children[0]?.applyMatrix4(PLACE)
  kit.add('jacket', makePiece(new Group().add(jacket.group), [black]))

  const tapes = [0, 1].map((board) => {
    const tape = makeTape([9.6, 4.62, 1.5], plain(LOOKS.black))
    kit.add(`tape2_${board}`, tape)
    return tape
  })
  const ties = [0, 1].map((k) => {
    const tie = makeTie(1.75, pod.tie, pod.head, plain(LOOKS.nylon))
    kit.add(`tie_${k}`, tie)
    return tie
  })

  let last = -1
  const set = (t: number): void => {
    if (t === last) return
    last = t
    const state = stateAt(t)
    const frames = framesAt(state)
    for (const joint of joints) joint(t)
    for (const [cable, loom] of looms)
      loom.follow(wiresAt(cable, t, state, frames))
    const away = AWAY * (1 - ease(t, ...PUSHED.usb))
    jacket.follow(along(jacketAt(state), 260, away, away + LONG + 60))
    tapes.forEach((tape, k) => {
      const [a, b] = TAPED[k as 0 | 1]
      tape.fold(ease(t, mix(a, b, 0.55), b))
    })
    ties.forEach((tie, k) => {
      const [a, b] = TIED[k as 0 | 1]
      tie.pull(Math.min(1, Math.max(0, (t - a) / (b - a))))
    })
  }

  /** a piece that was drawn in the directions `frame` */
  const placed = (frame: Matrix4, alpha = 1, lift = 0): Put => {
    const [at, turn] = [v(0, 0, 0), new Quaternion()]
    PLACE.clone()
      .multiply(frame)
      .decompose(at, turn, v(0, 0, 0))
    return { alpha, at: at.setZ(at.z + lift), turn }
  }

  /** the pieces of the box at the time t */
  const put = ({ kind, who }: Id, t: number): Put | undefined => {
    const state = stateAt(t)
    const k: 0 | 1 = who === '1' ? 1 : 0
    switch (kind) {
      case 'tube':
        return {}
      case 'stopper':
        return { at: facing(0, 1, 0).multiplyScalar(state.front) }
      case 'hub': {
        const s = ease(t, ...COME[k])
        const frame = framesAt(state)[BOARDS[k]]
        return placed(
          frame.multiply(SEATS[k] ?? to(0, 0, 0)),
          ease(s, 0, 0.4),
          32 * (1 - s)
        )
      }
      case 'tape2': {
        const [a, b] = TAPED[k]
        const s = ease(t, a, mix(a, b, 0.55))
        const frame = framesAt(state)
          [BOARDS[k]].multiply(SEATS[k] ?? to(0, 0, 0))
          .multiply(
            to(CRYSTAL.x, CRYSTAL.y, (pod.board[2] ?? 0) + CRYSTAL.top + 0.08)
          )
        return placed(frame, ease(s, 0, 0.3), 16 * (1 - s))
      }
      case 'tie': {
        const [a, b] = TIED[k]
        const p = (t - a) / (b - a)
        // the head of the second one is turned down before it is pulled tight
        const turn = k
          ? mix(0.5, 1, smooth((p - TIE.round) / (TIE.tight - TIE.round)))
          : 0
        // the cable runs along the tie's z, its head points along its x
        const frame = to(
          0,
          state.lead + (pod.ties[1 - k] ?? 0) - pod.jacket,
          pod.hole - state.sink
        )
          .multiply(new Matrix4().makeRotationX(-Math.PI / 2))
          .multiply(new Matrix4().makeRotationZ(Math.PI * (turn - 0.5)))
        return placed(frame, ease(p, 0, 0.08))
      }
      case 'jacket':
        return { alpha: ease(t, PUSHED.usb[0], PUSHED.usb[0] + 0.03) }
      case 'loom': {
        if (who === 'link') {
          // pushed in between the boards and the table, then up through the holes
          const [a, b] = soldered('link')
          const [in_, up] = [
            ease(t, a, mix(a, b, 0.42)),
            ease(t, mix(a, b, 0.42), mix(a, b, 0.6)),
          ]
          return {
            alpha: ease(in_, 0, 0.35),
            at: facing(0, 1, 0)
              .multiplyScalar(26 * (1 - in_))
              .add(v(0, 0, -2.6 * (1 - up))),
          }
        }
        const [a] = PUSHED[who as Through]
        return { alpha: ease(t, a, a + 0.03) }
      }
      default:
        return undefined
    }
  }
  return { set, put, ties: aroundTies }
}
export type Pod = ReturnType<typeof layPod>
