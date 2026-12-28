import { Matrix4, Vector3 } from 'three'
import { clamp, mix, smooth } from './ease'
import type { Kit } from './parts'
import {
  curve,
  heading,
  lengths,
  lifted,
  bundle,
  makeCable,
  makeSleeve,
  moved,
  piece,
  pointAt,
  resample,
  type Rope,
  span,
  type Way,
} from './ropes'
import { shift } from './travel'

/** The cables of a tool, and what hangs on them until it is in its place */

/** what is soldered to the cable, or plugged into it, in the camera box */
export type Node =
  /** the hub board with its solder joints */
  | 'hub'
  /** the cut end of the USB cable's jacket */
  | 'usb'
  /** the cut end and the plug of the camera's cable */
  | 'lead'
  | 'lens'
  /** the two joint boards */
  | 'a'
  | 'b'

/** how the cables lie. All matrices say how far something is from its place in the finished tool */
export interface Lie {
  /** how far each jaw is open */
  readonly open: number
  readonly nodes: Readonly<Record<Node, Matrix4>>
  /** 1: the USB cable goes through the slot and the seat of the camera box, 0: it hangs */
  readonly boxed: number
  /** the camera box itself */
  readonly box: Matrix4
  /** finger cables. off: 0 plugged into the camera box, 1 hanging free. pull: how far the plug is out of its window, mm. at: the finger isn't on its jaw but somewhere else */
  readonly fingers: Readonly<Record<'a' | 'b', FingerLie>>
  /** the USB cable behind the handle: its middle in the axes of the tool */
  readonly tail: Way
  /** the way of the USB cable before it lies in the handle */
  readonly usb?: Way
  /** how far the plug of the camera's cable is pulled up through the square hole, mm. Without it the cable hangs between its ends */
  readonly up?: number
  /** the way of the camera's cable, where it hangs out of the box */
  readonly camera?: Way
  /** The joint boards are outside the box. sides: the wires of A go out of its open side, those of B through the opening in the wall. front: all go out of its open front */
  readonly through?: 'sides' | 'front'
}
export interface FingerLie {
  readonly off: number
  readonly pull: number
  readonly at?: Matrix4
  /** how far the touch board with its plug is from its seat */
  readonly board?: Matrix4
  /** the shape of the free cable, in the axes of the finished tool with the jaw where it is drawn */
  readonly free?: Way
  /** the wires aren't tied to the finger yet: 1, they go straight out of its groove. Only on the Metal, there the tie comes last */
  readonly untied?: number
}

const NONE = new Matrix4()
const nothing: Readonly<Record<Node, Matrix4>> = {
  hub: NONE,
  usb: NONE,
  lead: NONE,
  lens: NONE,
  a: NONE,
  b: NONE,
}
/** everything in the camera box moves with it */
export const inBox = (box: Matrix4): Readonly<Record<Node, Matrix4>> => ({
  hub: box,
  usb: box,
  lead: box,
  lens: box,
  a: box,
  b: box,
})

/** where the parts on the cables go */
export interface Laid {
  readonly boxPlugs: Readonly<Record<'a' | 'b', Matrix4>>
  /** the plug at the far end of the USB cable */
  readonly usbPlug: Matrix4
}

const FOUR = [0, 1, 2, 3] as const
const WIRES = ['v5', 'minus', 'plus', 'ground'] as const
const COLOURS = ['#d8b53a', '#3565a8', '#b3392f', '#26282b'] as const
/** the wires from the hub board to a joint board, from the pad to the plug. Most of it is folded away in the box, the drawing has only 14 mm */
const INNER = 40
/** they are thin and bend where they leave the board */
const FIRM = 0.4
/** The black part of a finger cable: 70 mm of sleeve that begins right at the plug for the camera box, and 10 mm of heat-shrink tube, half on the other end of the sleeve, half on the wires. No tube at the plug: the cable bends there. The rest is bare */
const SLEEVE = 75
/** On the Metal the groove for the wires ends here, before the front screw. x, mm */
const GROOVE = 12.8
/** and so far they are bent aside until that screw is in, mm: `by` within `within` */
const ASIDE = { by: 2.7, within: 2.2 } as const

/** a matrix that puts a point somewhere and turns it so that its two directions look elsewhere */
export const carry = (
  from: { readonly at: Vector3; readonly x: Vector3; readonly y: Vector3 },
  to: { readonly at: Vector3; readonly x: Vector3; readonly y: Vector3 }
): Matrix4 => {
  const axes = ({ at, x, y }: typeof from): Matrix4 => {
    const a = x.clone().normalize()
    const b = y.clone().addScaledVector(a, -y.dot(a)).normalize()
    return new Matrix4().makeBasis(a, b, a.clone().cross(b)).setPosition(at)
  }
  return axes(to).multiply(axes(from).invert())
}

export interface Cables {
  readonly ropes: ReadonlyMap<string, Rope>
  /** box axes to tool axes */
  readonly box: Matrix4
  /** a point of the camera box, and a direction in it, in the axes of the finished tool */
  readonly spot: (u: number, y: number, c: number) => Vector3
  readonly way: (u: number, y: number, c: number) => Vector3
  /** the way of the USB cable in the finished tool, and where it goes into the handle */
  readonly usb: { readonly way: Way; readonly mouth: number }
  /** how it goes on behind the tail plug, in a soft bow to the front */
  readonly tail: Way
  /** the way of the camera's cable in the finished tool */
  readonly camera: Way
  /** how these two run while the cables lie like this */
  readonly usbOf: (lie: Lie) => Way
  readonly cameraOf: (lie: Lie) => Way
  /** wanted: only these cables. The others stay as they are */
  readonly lay: (lie: Lie, wanted?: (name: string) => boolean) => Laid
  /** length of the free part of a finger cable. It is longer while the wires aren't tied to the finger yet */
  readonly free: (side: 'a' | 'b', untied?: number) => number
  /** y of the front of each touch board, and of the back of each finger */
  readonly front: Readonly<Record<'a' | 'b', number>>
  readonly back: Readonly<Record<'a' | 'b', number>>
  /** how the free part of a finger cable runs in the finished tool */
  readonly loop: (side: 'a' | 'b', open: number) => Way
  /** where it begins, tied or not tied yet */
  readonly start: (side: 'a' | 'b', untied?: number) => Vector3
  readonly home: typeof nothing
}

export const makeCables = (kit: Kit, drawn: number): Cables => {
  const { facts, page, root } = kit
  const box = new Matrix4().fromArray(facts.box)
  const spot = (u: number, y: number, c: number): Vector3 =>
    new Vector3(u, y, c).applyMatrix4(box)
  const direction = (u: number, y: number, c: number): Vector3 =>
    new Vector3(u, y, c).transformDirection(box)
  const lines = new Map(
    Object.entries(facts.cables).map(
      ([name, { points }]) =>
        [
          name,
          name === 'usb'
            ? points.map((point) => new Vector3(...point))
            : curve(
                points.map((point) => new Vector3(...point)),
                0.4
              ),
        ] as const
    )
  )
  const ropes = new Map<string, Rope>()
  const add = (name: string, rope: Rope): void => {
    ropes.set(name, rope)
    root.add(rope.group)
  }
  const line = (name: string): Way => lines.get(name) ?? []
  const long = (name: string): number => lengths(line(name)).at(-1) ?? 1

  // the USB cable: from the camera box to the tail plug, and from there on
  const usb = line('usb')
  const usbFar = lengths(usb)
  const leaves = usb.findIndex(
    (point) => point.distanceTo(spot(-24, 2, -17.9)) < 0.7
  )
  // the first point that lies well inside the handle's groove
  const mouth = usb.findIndex((point, i) => i > leaves && point.x < 37.4)
  const last = usb[usb.length - 1]
  const tail = curve(
    [
      [0, 0, 0],
      [-12, 0, 0],
      [-30, 0, 6],
      [-43, 0, 22],
      [-48, 0, 46],
      [-47, 0, 76],
      [-44, 0, 108],
      [-41, 0, 150],
    ].map(([x, y, z]) => new Vector3(last.x + x, last.y + y, last.z + z))
  )
  add('usb', makeCable(page, usbFar.at(-1) ?? 1, 2, '#2b2d30'))
  for (const wire of WIRES)
    for (const cable of ['usb', 'camera']) {
      const name = `${cable}_${wire}`
      const { r, colour } = facts.cables[name]
      add(name, makeCable(page, long(name), r, colour, 1))
    }
  add(
    'camera_lead',
    makeCable(page, long('camera'), facts.cables.camera.r, '#17191b')
  )
  for (const side of ['a', 'b'] as const)
    for (const k of FOUR) {
      const name = `inner_${side}_${k}`
      const { r, colour } = facts.cables[name]
      add(name, makeCable(page, long(name), r, colour, 1))
    }

  // the finger cables
  const loops = (['a', 'b'] as const).map((side) =>
    facts.loops[side].map((points) =>
      curve(
        points.map((point) => new Vector3(...point)),
        1.6
      )
    )
  )
  const loop = (side: 'a' | 'b', open: number): Way => {
    const { open: at } = facts.loops
    const list = loops[side === 'a' ? 0 : 1]
    const last = at.length - 1
    const k = clamp(at.findIndex((v) => v >= open) - 1, 0, last - 1)
    const next = open >= at[last] ? last - 1 : k
    const t = clamp((open - at[next]) / (at[next + 1] - at[next]))
    return list[next].map((point, i) =>
      point.clone().lerp(list[next + 1][i], t)
    )
  }
  const { unplugged } = facts.loops
  const steps = [0, ...unplugged.by]
  const out = (side: 'a' | 'b'): readonly Way[] =>
    [
      loop(side, drawn),
      ...unplugged[side].map((points) =>
        curve(points.map((point) => new Vector3(...point)))
      ),
    ].map((way) => resample(way, 60))
  const pulledOut = { a: out('a'), b: out('b') }
  /** The same with its plug so far in front of the socket. These shapes are known for the jaws as they are drawn: elsewhere the cable goes along with its finger */
  const loopOut = (side: 'a' | 'b', pull: number, open: number): Way => {
    const i = Math.max(0, steps.findIndex((by) => by >= pull) - 1)
    const t = (pull - steps[i]) / (steps[i + 1] - steps[i])
    const out = pulledOut[side][i].map((point, k) =>
      point.clone().lerp(pulledOut[side][i + 1][k], t)
    )
    if (open === drawn) return out
    const [here, there] = [drawn, open].map((at) =>
      resample(loop(side, at), 60)
    )
    return out.map((point, k) => point.add(there[k]).sub(here[k]))
  }
  const hangs = {
    a: lengths(loop('a', drawn)).at(-1) ?? 1,
    b: lengths(loop('b', drawn)).at(-1) ?? 1,
  }
  /** The four wires in the finger. While they aren't tied they go on past the front screw, on the side of the other finger */
  const leads = (side: 'a' | 'b', untied: number): readonly Way[] =>
    FOUR.map((k) => {
      const way = line(`lead_${side}_${k}`)
      if (facts.tool !== 'metal' || untied <= 0) return way
      const i = way.findIndex(({ x }) => x > GROOVE)
      const [here, end] = [way[i], way[way.length - 1]]
      const tied = resample(way.slice(i), 48)
      return [
        ...way.slice(0, i),
        ...tied.map((point, j) => {
          const x = mix(here.x, end.x, j / 48)
          const by = ASIDE.by * smooth((x - here.x) / ASIDE.within)
          const out = here
            .clone()
            .setX(x)
            .setY(here.y + (side === 'a' ? -by : by))
          // on its way between the two it is lifted over the walls of the small box
          const over = 7 * Math.sin(Math.PI * untied) * smooth(j / 16)
          return out
            .lerp(point, 1 - untied)
            .add(new Vector3(0, 0, over * (untied < 1 ? 1 : 0)))
        }),
      ]
    })
  /** where the four wires leave the finger */
  const leaving = (side: 'a' | 'b', untied = 0): Way =>
    leads(side, untied).map((way) => way[way.length - 1])
  const shown = (side: 'a' | 'b'): number =>
    average(leaving(side)).distanceTo(loop(side, drawn)[0])
  const free = (side: 'a' | 'b', untied = 0): number =>
    hangs[side] +
    (untied > 0
      ? (lengths(line(`lead_${side}_0`)).at(-1) ?? 0) -
        (lengths(leads(side, untied)[0]).at(-1) ?? 0)
      : 0)
  const start = (side: 'a' | 'b', untied = 0): Vector3 =>
    loop(side, drawn)[0]
      .clone()
      .add(average(leaving(side, untied)))
      .sub(average(leaving(side)))
  for (const side of ['a', 'b'] as const) {
    add(`sleeve_${side}`, makeSleeve(page, SLEEVE))
    // the bare piece from the finger into the tube
    const bare = hangs[side] - SLEEVE - shown(side)
    for (const k of FOUR)
      add(`wire_${side}_${k}`, makeCable(page, bare + 3, 0.45, COLOURS[k], 0.9))
  }
  const tailLong = 152
  add('cord', makeCable(page, tailLong, 2, '#2b2d30', 2.2))
  // a ring of paper tape, just outside the tail plug: it shows whether the cable slips
  const TAPE = 8
  add('tape', makeCable(page, TAPE, 2.45, '#e7dcc0', 2))
  for (const side of ['a', 'b'] as const)
    for (const k of FOUR) {
      const name = `lead_${side}_${k}`
      const { r, colour } = facts.cables[name]
      add(name, makeCable(page, long(name), r, colour, 0.9))
    }

  const usbOf = ({ nodes, boxed, usb: given }: Lie): Way => {
    if (given) return given
    const { usb: by } = nodes
    if (by.equals(NONE) && boxed === 1) return usb
    const rest = usb.slice(mouth + 1)
    const end = heading(usb.slice(mouth, mouth + 2), 'start')
    const between = (from: number): Way =>
      span(
        usb[from].clone().applyMatrix4(by),
        heading(usb.slice(from, from + 2), 'start').transformDirection(by),
        usb[mouth],
        end,
        usbFar[mouth] - usbFar[from]
      )
    const hangs = [...between(0), ...rest]
    if (boxed === 0) return hangs
    const lies = [
      ...usb.slice(0, leaves).map((point) => point.clone().applyMatrix4(by)),
      ...between(leaves),
      ...rest,
    ]
    if (boxed === 1) return lies
    const to = resample(lies, 200)
    return resample(hangs, 200).map((point, i) => point.lerp(to[i], boxed))
  }

  /** the camera's cable with its plug pulled up through the hole: the bow under the plate gets smaller */
  const camera = line('camera')
  const cameraFar = lengths(camera)
  const cameraLong = cameraFar.at(-1) ?? 1
  const up = direction(0, 0, 1)
  const pulled = (by: number): Way => {
    const at = (tight: number): Way => {
      const [a, b] = [9, cameraLong - 11]
      const [from, to] = [
        pointAt(camera, cameraFar, a),
        pointAt(camera, cameraFar, b),
      ]
      return camera.map((point, i) => {
        const s = cameraFar[i]
        const t = clamp((s - a) / (b - a))
        return point
          .clone()
          .lerp(from.clone().lerp(to, t), tight * Math.sin(Math.PI * t) ** 0.7)
          .addScaledVector(up, by * smooth((s - b + 4) / 13))
      })
    }
    let [low, high] = [0, 1]
    for (let i = 0; i < 20; i++) {
      const middle = (low + high) / 2
      if ((lengths(at(middle)).at(-1) ?? 0) > cameraLong) low = middle
      else high = middle
    }
    return by > 0 ? at(low) : camera
  }
  const cameraOf = ({ nodes, camera: given, up: by }: Lie): Way =>
    given ??
    (by === undefined
      ? moved(camera, nodes.lead, nodes.lens)
      : pulled(by).map((point) => point.clone().applyMatrix4(nodes.lead)))
  const boxBack = box.clone().invert()
  /** how far a wire lies beside the middle of its four, along u */
  const beside = (side: 'a' | 'b', k: number): number => {
    const all = FOUR.map(
      (i) => line(`inner_${side}_${i}`)[0].clone().applyMatrix4(boxBack).x
    )
    return all[k] - all.reduce((sum, u) => sum + u / 4, 0)
  }
  /** a wire of a joint board that is beside the box: out through the opening, and back to the plug outside */
  const through = (
    side: 'a' | 'b',
    k: number,
    start: Matrix4,
    end: Matrix4
  ): Way => {
    const way = line(`inner_${side}_${k}`)
    const near = way[0].clone().applyMatrix4(start)
    const last = way[way.length - 1].clone().applyMatrix4(end)
    const apart = last.distanceTo(
      way[way.length - 1].clone().applyMatrix4(start)
    )
    const inside = moved(way, start, end, INNER, FIRM)
    const out = smooth((apart - 2) / 12)
    if (out < 0.001) return inside
    const into = heading(way, 'end').transformDirection(end)
    const [sign, off] = [side === 'a' ? 1 : -1, beside(side, k)]
    const place = (u: number, y: number, c: number): Vector3 =>
      spot(u + 0.4 * off, sign * y, c).applyMatrix4(start)
    const outside = resample(
      curve(
        [
          near,
          near
            .clone()
            .addScaledVector(up.clone().transformDirection(start), 1.2),
          place(12, 12.4, -18.4),
          place(12.6, 17.4, -18.4),
          last
            .clone()
            .addScaledVector(into, -7)
            .lerp(place(15, 21, -18.4), 0.5),
          last.clone().addScaledVector(into, -5),
          last,
        ],
        1
      ),
      40
    )
    return resample(inside, 40).map((point, i) => point.lerp(outside[i], out))
  }

  /** The wires of a joint board that hangs in front of the box: out between its two plates. The one from the first pad goes straight, the others beside it */
  const ahead = (
    side: 'a' | 'b',
    k: number,
    start: Matrix4,
    end: Matrix4
  ): Way => {
    const way = line(`inner_${side}_${k}`)
    const pad = way[0].clone().applyMatrix4(boxBack)
    const y = pad.y + (side === 'a' ? 3 - k : k)
    const first = curve(
      [
        [pad.x, pad.y, pad.z],
        [pad.x + 0.3, pad.y, pad.z + 1.3],
        [mix(pad.x, 21, 0.45), y, -18.2],
        [21, y, -17.8],
      ].map(([u, v, c]) => spot(u, v, c).applyMatrix4(start)),
      0.8
    )
    const rest = span(
      first[first.length - 1],
      heading(first, 'end'),
      way[way.length - 1].clone().applyMatrix4(end),
      heading(way, 'end').transformDirection(end),
      INNER - (lengths(first).at(-1) ?? 0)
    )
    return [...first, ...rest.slice(1)]
  }

  /** the largest or the smallest y of a body */
  const edge = (name: string, sign: 1 | -1): number => {
    const all = (kit.bodies.get(name)?.points ?? []).filter(
      (_, i) => i % 3 === 1
    )
    return sign * all.reduce((most, y) => Math.max(most, sign * y), -Infinity)
  }

  return {
    ropes,
    box,
    spot,
    way: direction,
    usb: { way: usb, mouth },
    tail,
    camera,
    free,
    front: { a: edge('board_0', -1), b: edge('board_1', 1) },
    back: { a: edge('finger_a', 1), b: edge('finger_b', -1) },
    loop,
    start,
    home: nothing,
    usbOf,
    cameraOf,
    lay: (lie, wanted = () => true) => {
      const { nodes, open } = lie
      const lay = (name: string, way: () => Way): void => {
        if (wanted(name)) ropes.get(name)?.lay(way())
      }
      lay('usb', () => usbOf(lie))
      for (const wire of WIRES) {
        lay(`usb_${wire}`, () =>
          moved(line(`usb_${wire}`), nodes.hub, nodes.usb)
        )
        lay(`camera_${wire}`, () =>
          moved(line(`camera_${wire}`), nodes.hub, nodes.lead)
        )
      }
      lay('camera_lead', () => cameraOf(lie))
      for (const side of ['a', 'b'] as const)
        for (const k of FOUR)
          lay(`inner_${side}_${k}`, () =>
            lie.through
              ? { sides: through, front: ahead }[lie.through](
                  side,
                  k,
                  nodes.hub,
                  nodes[side]
                )
              : moved(
                  line(`inner_${side}_${k}`),
                  nodes.hub,
                  nodes[side],
                  INNER,
                  FIRM
                )
          )

      const plugs = (['a', 'b'] as const).map((side) => {
        const {
          off,
          pull,
          at,
          board,
          free: hung,
          untied = 0,
        } = lie.fingers[side]
        const parts = [`sleeve_${side}`, `box_plug_${side}`, `lead_${side}_0`]
        if (!parts.some(wanted)) return NONE
        const jaw = at ?? shift(0, (side === 'a' ? 1 : -1) * (open - drawn), 0)
        const seat = board ? jaw.clone().multiply(board) : jaw
        leads(side, untied).forEach((way, k) =>
          lay(`lead_${side}_${k}`, () => lifted(way, seat, jaw, 9))
        )
        const plugged =
          pull > 0
            ? loopOut(side, pull, at ? drawn : open)
            : loop(side, at ? drawn : open)
        const tied = lifted(plugged, NONE, lie.box, Infinity)
        const loosely = (hung ?? plugged).map((point) =>
          point.clone().applyMatrix4(jaw)
        )
        const hanging = off > 0 && off < 1 ? resample(loosely, 60) : []
        const way =
          off <= 0
            ? tied
            : off >= 1
              ? loosely
              : resample(tied, 60).map((point, i) =>
                  point.lerp(hanging[i], off)
                )
        const all = lengths(way).at(-1) ?? 1
        const scale = all / free(side, untied)
        const from = all - SLEEVE * scale
        lay(`sleeve_${side}`, () => piece(way, from, all))
        bundle(
          piece(way, shown(side), from + 3 * scale),
          leaving(side, untied).map((point) => point.clone().applyMatrix4(jaw))
        ).forEach((wire, k) => lay(`wire_${side}_${k}`, () => wire))
        // the plug: its nose looks along the cable, its broad side stays as it is in the box
        const into = heading(way, 'end')
        const home = direction(1, 0, 0)
        const broad = direction(0, 0, 1).multiplyScalar(side === 'a' ? 1 : -1)
        return carry(
          {
            at: spot(-18.3, side === 'a' ? 15.55 : -15.55, -16.8),
            x: home,
            y: broad,
          },
          {
            at: way[way.length - 1],
            x: into,
            y:
              at && off >= 1
                ? broad.clone().transformDirection(at)
                : broad.clone().transformDirection(lie.box),
          }
        )
      })
      const cord = piece(
        lie.tail,
        0,
        Math.min(tailLong, lengths(lie.tail).at(-1) ?? 1)
      )
      lay('cord', () => cord)
      lay('tape', () => piece(cord, 0.4, 0.4 + TAPE))
      const [stop, on] = [cord[cord.length - 1], heading(cord, 'end')]
      return {
        boxPlugs: { a: plugs[0], b: plugs[1] },
        usbPlug: carry(
          {
            at: new Vector3(-33, 0, 0),
            x: new Vector3(1, 0, 0),
            y: new Vector3(0, 1, 0),
          },
          { at: stop, x: on, y: new Vector3(0, 0, 1) }
        ),
      }
    },
  }
}

const average = (points: Way): Vector3 =>
  points
    .reduce((sum, point) => sum.add(point), new Vector3())
    .multiplyScalar(1 / points.length)
