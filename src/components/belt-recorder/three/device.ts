import {
  type Material,
  Matrix4,
  Mesh,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { mix, smooth } from '../../fisheye-head-recorder/three/ease'
import {
  buildKit,
  dropKit,
  type Kit,
} from '../../fisheye-head-recorder/three/kit'
import type { Page } from '../../fisheye-head-recorder/three/paint'
import {
  cableAt,
  cableSize,
  ENDS,
  fair,
  handAt,
  handLean,
  hubAt,
  type Lean,
  plateAt,
  PLUG_BESIDE,
  raisedAt,
  type Side,
  spotInside,
  spotOnHand,
  strapAt,
  WAYS,
  wireAt,
} from './shape'
import { type Cord, makeCord, makeStrap, makeTie, type Tie } from './soft'

/** How a part is seen and how far it is from its place. `at` is counted in the axes of its box, it turns about its own middle */
export interface Put {
  readonly alpha?: number
  readonly at?: Vector3
  readonly turn?: Quaternion
  /** 0: own colour, 1: paler */
  readonly pale?: number
  /** 1: orange */
  readonly mark?: number
}

/** What decides how the soft parts lie, and where the hub box is */
export interface Dials {
  /** 0: the strap lies flat, 1: it goes round the waist */
  readonly bend: number
  /** 1: the hub box lies on the table beside the recorder box, 0: it hangs on the strap */
  readonly rest: number
  /** the free end of the strap, mm from the middle of the recorder box */
  readonly tip: number
  /** the cable between the boxes, see Lie in shape.ts */
  readonly lay: number
  readonly hang: number
  readonly raise: number
  readonly loose: number
  /** degrees that the cables of the hands stand up behind their plugs */
  readonly left: number
  readonly right: number
}
export const FINISHED: Dials = {
  bend: 1,
  rest: 0,
  tip: ENDS[1],
  lay: 1,
  hang: 0,
  raise: 0,
  loose: 0,
  left: 0,
  right: 0,
}

/** everything at one moment. ties: 0: it comes, 1: tight and cut off */
export interface Moment {
  readonly put: (name: string) => Put
  readonly dials: Dials
  readonly tie: (name: string) => number
}

const ZERO = new Vector3()
/** a tie has its head at its own x and the cable along its own z */
const ACROSS = new Vector3(0, 1, 0)
const NONE = new Quaternion()
const seen = ({ put }: Moment, name: string): boolean =>
  (put(name).alpha ?? 1) > 0
/** What is only in one of the two moments stays where that one has it. What goes is nearly gone before what comes is there. late: the share of the time after which it comes */
const blendPut = (a: Put, b: Put, s: number, late: number): Put => {
  const [now, then] = [a.alpha ?? 1, b.alpha ?? 1]
  const [first, last] = [now > 0 ? a : b, then > 0 ? b : a]
  return {
    alpha:
      now > 0 && then > 0
        ? mix(now, then, s)
        : now * (1 - smooth(s / (1 - late))) +
          then * smooth((s - late) / (1 - late)),
    at: (first.at ?? ZERO).clone().lerp(last.at ?? ZERO, s),
    turn: (first.turn ?? NONE).clone().slerp(last.turn ?? NONE, s),
    pale: mix(first.pale ?? 0, last.pale ?? 0, s),
    mark: mix(first.mark ?? 0, last.mark ?? 0, s),
  }
}
/** which parts every dial moves */
const MOVES: Readonly<Record<keyof Dials, readonly string[]>> = (() => {
  const strap = ['strap', 'tray', 'hub', 'plug_hub', 'cable']
  const cable = ['cable', 'plug_hub', 'tie_outlet_0']
  return {
    bend: strap,
    rest: strap,
    tip: ['strap'],
    lay: cable,
    hang: cable,
    raise: cable,
    loose: cable,
    left: ['hand_left'],
    right: ['hand_right'],
  }
})()
/** A moment between two others. The cable that hangs from the computer doesn't swing over to its place in the box: it goes, then it comes there */
export const blend = (a: Moment, b: Moment, s: number, late = 0.3): Moment => ({
  put: (name) => {
    const own = blendPut(a.put(name), b.put(name), s, late)
    return name === 'cable' && a.dials.hang !== b.dials.hang
      ? { ...own, alpha: (own.alpha ?? 1) * smooth(Math.abs(2 * s - 1)) }
      : own
  },
  dials: Object.fromEntries(
    Object.entries(MOVES).map(([name, parts]) => {
      const dial = name as keyof Dials
      const [from, to] = [a.dials[dial], b.dials[dial]]
      if (dial === 'hang') return [name, s < 0.5 ? from : to]
      const stays = parts.some((part) => seen(a, part) && seen(b, part))
      const goes = parts.some((part) => seen(a, part))
      return [name, stays ? mix(from, to, s) : goes ? from : to]
    })
  ) as unknown as Dials,
  tie: (name) =>
    seen(a, name) && seen(b, name)
      ? mix(a.tie(name), b.tie(name), s)
      : (seen(a, name) ? a : b).tie(name),
})

export interface Device {
  readonly kit: Kit
  readonly names: readonly string[]
  readonly set: (moment: Moment) => void
  /** all points of some parts (x, y, z, x, ...) as they lie now */
  readonly cloud: (names: Iterable<string>) => number[]
  /** the hub box as it lies now */
  readonly hub: () => Matrix4
  readonly drop: () => void
}

export const loadBelt = async (): Promise<readonly Object3D[]> => {
  const url = new URL('../models/belt.glb', import.meta.url)
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  return (await loader.loadAsync(url.href)).scene.children
}

const BLACK = '#1b1c1e'
const JACKET = '#1f2124'
const METAL = '#c9cdd1'
const RED = '#b3261e'
/** parts that belong to the hub box and move with it */
export const IN_HUB =
  /^(tray|lid|hub|foam_\d|skin|plug_hub|plug_left|plug_right|hand_\w+|tie_(usb_c|left|right)_\d)$/
const TIE = /^tie_/
/** steps from one drawn point of a line to the next */
const FINE = { cable: 3, wire: 5 } as const

export const buildBelt = (nodes: readonly Object3D[], page?: Page): Device => {
  const nameOf = (node: Object3D): string => node.userData.name ?? node.name
  const places = new Map(
    nodes.flatMap((node) => {
      const at = node.userData.at as number[] | undefined
      return at ? [[nameOf(node), new Matrix4().fromArray(at)] as const] : []
    })
  )
  const drawn = nodes.filter((node) => {
    let solid = false
    node.traverse((item) => {
      solid ||= item instanceof Mesh
    })
    return solid
  })

  // ---- what bends
  const flat = strapAt(0)
  const strap = makeStrap(
    'strap',
    flat.knots.length,
    WAYS.strap.size,
    WAYS.strap.z,
    BLACK
  )
  const nowhere = new Matrix4()
  const start: Parameters<typeof cableAt>[0] = {
    ...FINISHED,
    start: ZERO,
    end: ZERO,
  }
  const count = (points: number, fine: number): number =>
    (points - 1) * fine + 1
  const cable = makeCord('cable', [
    {
      count: count(cableAt(start, nowhere).length, FINE.cable),
      around: 14,
      color: JACKET,
    },
  ])
  const hands = (['left', 'right'] as const).map((side) => ({
    side,
    cord: makeCord(`hand_${side}`, [
      {
        count: handAt(side, nowhere, 0).length,
        around: 14,
        color: JACKET,
      },
    ]),
  }))
  const wires = Object.entries(WAYS.wires).map(([name, pieces]) => ({
    name,
    sizes: pieces.map(([size]) => size),
    cord: makeCord(
      name,
      pieces.map(([, points], piece) => ({
        count: count(points.length, FINE.wire),
        around: 10,
        color: piece ? METAL : name === 'power_red' ? RED : BLACK,
        metal: piece > 0,
      }))
    ),
  }))
  const ties = new Map<string, Tie>(
    [...places.keys()]
      .filter((name) => TIE.test(name))
      .map((name) => {
        const round = name.startsWith('tie_belt')
          ? WAYS.strap.size
          : /left|right/.test(name)
            ? 4
            : WAYS.cable.size
        return [name, makeTie(name, round, BLACK)]
      })
  )
  const soft: readonly Object3D[] = [
    strap.node,
    cable.node,
    ...hands.map(({ cord }) => cord.node),
    ...wires.map(({ cord }) => cord.node),
    ...[...ties.values()].map(({ node }) => node),
  ]
  const kit = buildKit([...drawn, ...soft], page)

  // ---- places
  /** the ties that go with a cable: how far from its plug they are. sign: 1: their own z goes away from the plug, -1: it goes to the plug */
  const spots = new Map(
    [...places].flatMap(([name, seat]) => {
      const side = /^tie_(outlet|left|right)_/.exec(name)?.[1]
      if (!side) return []
      const point = new Vector3().setFromMatrixPosition(seat)
      const { s, ahead } =
        side === 'outlet' ? spotInside(point) : spotOnHand(side as Side, point)
      const own = new Vector3().setFromMatrixColumn(seat, 2)
      const sign = Math.sign(own.dot(ahead))
      return [[name, { s, side: side as Side | 'outlet', sign }] as const]
    })
  )
  let hub = hubAt(1, 0)
  /** The end of the strap that a buckle half sits on: x away from the strap. When the buckle is shut, both halves lie in one line */
  const line = 180 / Math.abs(strapAt(1).at(ENDS[1]).head)
  const endOf = (bend: number, at: number, sign: 1 | -1): Matrix4 => {
    const { x, y, head } = strapAt(bend).at(at)
    const angle = (line * head * Math.PI) / 180 + (sign < 0 ? Math.PI : 0)
    return new Matrix4().makeRotationZ(angle).setPosition(x, y, WAYS.strap.z)
  }
  /** a cable tie round the strap beside the plate of the hub box, its head to the body */
  const stopAt = (bend: number, k: number): Matrix4 => {
    const [into, out] = plateAt(bend)
    const { x, y, head } = strapAt(bend).at(k ? out + 6.1 : into - 5.8)
    const angle = (head * Math.PI) / 180
    const body = new Vector3(Math.sin(angle), -Math.cos(angle), 0)
    const down = new Vector3(0, 0, -1)
    return new Matrix4()
      .makeBasis(body, down, body.clone().cross(down))
      .setPosition(x, y, WAYS.strap.z)
  }

  /** how a part is moved from its place: `at` away, and turned about its middle */
  const moved = (name: string, { at = ZERO, turn = NONE }: Put): Matrix4 => {
    const { x, y, z } = kit.bodies.get(name)?.middle ?? ZERO
    const [out, back] = [new Matrix4(), new Matrix4()]
    return out
      .makeTranslation(at.x + x, at.y + y, at.z + z)
      .multiply(back.makeRotationFromQuaternion(turn))
      .multiply(back.makeTranslation(-x, -y, -z))
  }

  /** a tie lies on its cable, wherever that is */
  const lean = (
    name: string,
    { raise, left, right }: Dials,
    put: (name: string) => Put
  ): Lean & { readonly sign: number } => {
    const spot = spots.get(name)
    if (!spot) return { at: ZERO, steeper: 0, sign: 1 }
    const { s, side, sign } = spot
    const own =
      side === 'outlet'
        ? raisedAt(s, raise)
        : handLean(
            side,
            s,
            moved(`plug_${side}`, put(`plug_${side}`)),
            side === 'left' ? left : right
          )
    return { ...own, sign }
  }

  const [matrix, step] = [new Matrix4(), new Matrix4()]
  const place = (
    name: string,
    seat: Matrix4,
    own: Matrix4 | undefined,
    { alpha = 1, at = ZERO, turn = NONE, pale = 0, mark = 0 }: Put
  ): void => {
    const body = kit.bodies.get(name)
    if (!body) return
    body.fade(alpha)
    body.pale(pale)
    body.mark(mark)
    const { x, y, z } = body.middle
    matrix.copy(seat).multiply(step.makeTranslation(at))
    if (own) matrix.multiply(own)
    body.group.matrix
      .copy(matrix)
      .multiply(step.makeTranslation(x, y, z))
      .multiply(step.makeRotationFromQuaternion(turn))
      .multiply(step.makeTranslation(-x, -y, -z))
    body.group.matrixWorldNeedsUpdate = true
  }

  /** what every soft part was laid with, so that nothing is worked out twice */
  const known = new Map<string, string>()
  const fresh = (name: string, ...by: readonly unknown[]): boolean => {
    const key = JSON.stringify(by)
    if (known.get(name) === key) return false
    known.set(name, key)
    return true
  }
  const fine = (
    cord: Cord,
    piece: number,
    way: readonly Vector3[],
    k: number
  ) => [cord, piece, fair(way, k)] as const

  const set = ({ put, dials, tie }: Moment): void => {
    const { bend, rest, tip } = dials
    const there = (name: string): boolean => (put(name).alpha ?? 1) > 0.004
    const at = (name: string): Vector3 => put(name).at ?? ZERO
    hub = hubAt(bend, rest)

    if (there('strap') && fresh('strap', bend, tip))
      strap.lay(strapAt(bend), ENDS[0], tip)
    const lie = { ...dials, start: at('plug_computer'), end: at('plug_hub') }
    if (there('cable') && fresh('cable', lie)) {
      const [cord, piece, way] = fine(cable, 0, cableAt(lie, hub), FINE.cable)
      cord.lay(piece, way, cableSize(dials.lay * (1 - dials.hang)))
    }
    for (const { side, cord } of hands) {
      const plug = moved(`plug_${side}`, put(`plug_${side}`))
      if (there(`hand_${side}`) && fresh(`hand_${side}`, plug, dials[side]))
        cord.lay(0, handAt(side, plug, dials[side]), 4)
    }
    for (const { name, sizes, cord } of wires) {
      const ends = name.startsWith('power')
        ? ['plug_board', 'computer']
        : ['antenna_plug', 'antenna']
      const by = at(ends[0]!).clone().sub(at(ends[1]!))
      if (there(name) && fresh(name, by))
        sizes.forEach((size, piece) =>
          cord.lay(piece, fair(wireAt(name, piece, by), FINE.wire), size)
        )
    }
    for (const [name, part] of ties)
      if (there(name) && fresh(name, tie(name))) part.lay(tie(name))

    for (const name of kit.bodies.keys()) {
      const own = put(name)
      const seat = IN_HUB.test(name) ? hub : nowhere
      if (name === 'buckle_a')
        place(name, endOf(bend, ENDS[0], -1), undefined, own)
      else if (name === 'buckle_b')
        place(name, endOf(bend, tip, 1), undefined, own)
      else if (name.startsWith('tie_belt'))
        place(name, stopAt(bend, Number(name.at(-1))), undefined, own)
      else if (name === 'plug_hub' && dials.loose > 0.5)
        place(name, PLUG_BESIDE, undefined, own)
      else if (TIE.test(name)) {
        const { at: by, steeper, sign } = lean(name, dials, put)
        place(name, seat, places.get(name), {
          ...own,
          at: at(name).clone().add(by),
          turn: new Quaternion().setFromAxisAngle(ACROSS, sign * steeper),
        })
      } else if (name.startsWith('power'))
        place(name, seat, undefined, {
          ...own,
          at: at(name).clone().add(at('computer')),
        })
      else if (name === 'antenna_lead')
        place(name, seat, undefined, { ...own, at: at('antenna') })
      else if (/^(hand_\w+|cable|strap)$/.test(name))
        place(name, seat, undefined, { ...own, at: ZERO })
      else place(name, seat, undefined, own)
    }
  }

  return {
    kit,
    names: [...kit.bodies.keys()],
    set,
    hub: () => hub.clone(),
    cloud: (names) => {
      const points: number[] = []
      const point = new Vector3()
      for (const name of names) {
        const group = kit.bodies.get(name)?.group
        if (!group) throw new Error(`the belt has no ${name}`)
        group.updateMatrixWorld(true)
        const back = new Matrix4()
          .copy(group.matrixWorld)
          .invert()
          .premultiply(group.matrix)
        group.traverse((item) => {
          if (!(item instanceof Mesh)) return
          const corners = item.geometry.getAttribute('position')
          const every = Math.max(1, Math.floor(corners.count / 400))
          const own = back.clone().multiply(item.matrixWorld)
          for (let i = 0; i < corners.count; i += every)
            point
              .fromBufferAttribute(corners, i)
              .applyMatrix4(own)
              .toArray(points, points.length)
        })
      }
      return points
    },
    drop: () => {
      dropKit(kit)
      for (const node of soft)
        node.traverse((item) => {
          if (item instanceof Mesh) (item.material as Material).dispose()
        })
    },
  }
}
