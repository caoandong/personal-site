import {
  BufferAttribute,
  type BufferGeometry,
  Group,
  Matrix4,
  Mesh,
  Quaternion,
  Vector3,
} from 'three'
import { flexCoat, makePiece, type Piece } from './coats'
import { mix } from './ease'
import { paintSheet } from './film'
import { data, type Model, numbers, shapeOf } from './model'
import { makePad, type Pad, PADS, type PadState, type Who } from './pad'

/** Everything for one finger: three pads and the two soft ribbons between their chips. A piece for the palm has one pad */
export interface Strip {
  readonly who: Who
  readonly pads: readonly Pad[]
  readonly pieces: ReadonlyMap<string, Piece>
  readonly root: Group
  readonly set: (state: StripState) => void
  readonly state: () => StripState | undefined
}

export interface StripState {
  readonly pads: readonly PadState[]
  /** 1: the finger pushes the ribbons outwards, as on the finished glove */
  readonly worn: number
}

/** The table stands above the hand, so that what is made on it comes down onto the glove */
export const TABLE = new Matrix4().makeTranslation(-50, 60, 96)

/** as on the finished glove, and as on the table */
export const worn = ({ pads }: Pick<Strip, 'pads'>): StripState => ({
  pads: pads.map(({ home }) => ({ frame: home, closed: 1, whole: 0 })),
  worn: 1,
})
export const flat = ({ pads }: Pick<Strip, 'pads'>, whole = 1): StripState => ({
  pads: pads.map(({ table }) => ({
    frame: TABLE.clone().multiply(table),
    closed: 0,
    whole,
  })),
  worn: 0,
})
/** the same, moved by `by` */
export const shifted = (state: StripState, by: Vector3): StripState => ({
  ...state,
  pads: state.pads.map((pad) => ({
    ...pad,
    frame: new Matrix4().makeTranslation(by).multiply(pad.frame),
  })),
})

const ONE = new Vector3(1, 1, 1)
const parts = (frame: Matrix4) => {
  const [at, turn] = [new Vector3(), new Quaternion()]
  frame.decompose(at, turn, new Vector3())
  return { at, turn }
}
export const betweenFrames = (a: Matrix4, b: Matrix4, s: number): Matrix4 => {
  const [from, to] = [parts(a), parts(b)]
  return new Matrix4().compose(
    from.at.lerp(to.at, s),
    from.turn.slerp(to.turn, s),
    ONE
  )
}
/** halfway between two states */
export const betweenStrips = (
  a: StripState,
  b: StripState,
  s: number
): StripState => ({
  worn: mix(a.worn, b.worn, s),
  pads: a.pads.map((from, k) => {
    const to = b.pads[k] ?? from
    return {
      frame: betweenFrames(from.frame, to.frame, s),
      closed: mix(from.closed, to.closed, s),
      whole: mix(from.whole, to.whole, s),
    }
  }),
})

const [COLUMNS = 0, ROWS = 0] = data.ribbon.size

/** the ribbon between the chips `one` and `two`. Its ends go straight on from both boards */
const makeRibbon = (model: Model, joint: 0 | 1, push: string) => {
  const flatShape = shapeOf(model, `ribbon_${joint}`)
  const shape: BufferGeometry = flatShape.clone()
  const below: BufferGeometry = flatShape.clone()
  const index = [...(flatShape.index?.array ?? [])]
  below.setIndex(
    index.map(
      (_, i) => index[i % 3 === 0 ? i : i % 3 === 1 ? i + 1 : i - 1] ?? 0
    )
  )
  const from = flatShape.getAttribute('position')
  const away = numbers(push, data.unit.net)
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = data.ribbon.x[joint] ?? []
  const long = y1 - y0
  const [p0, p1, d0, d1] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ]
  const [head, foot] = [data.sheet.head, data.sheet.foot]
  const place = (
    one: Matrix4,
    two: Matrix4,
    worn: number,
    x: number,
    y: number,
    out: Vector3
  ): Vector3 => {
    const all = (y - y0) / long
    const w = Math.min(1, Math.max(0, all))
    p0.set(x, head, 0).applyMatrix4(one)
    p1.set(x, foot, 0).applyMatrix4(two)
    d0.setFromMatrixColumn(one, 1)
    d1.setFromMatrixColumn(two, 1)
    const reach = p0.distanceTo(p1)
    const [w2, w3] = [w * w, w * w * w]
    out
      .copy(p0)
      .multiplyScalar(2 * w3 - 3 * w2 + 1)
      .addScaledVector(p1, 3 * w2 - 2 * w3)
      .addScaledVector(d0, (w3 - 2 * w2 + w) * reach)
      .addScaledVector(d1, (w3 - w2) * reach)
      .addScaledVector(all < 0.5 ? d0 : d1, (all - w) * long)
    if (!worn) return out
    const u = Math.min(1, Math.max(0, (x - x0) / (x1 - x0))) * (COLUMNS - 1)
    const v = w * (ROWS - 1)
    const [i, j] = [
      Math.min(COLUMNS - 2, Math.floor(u)),
      Math.min(ROWS - 2, Math.floor(v)),
    ]
    const [s, t] = [u - i, v - j]
    const at = (n: number, axis: number): number => away[3 * n + axis] ?? 0
    const k = i * ROWS + j
    const off = (axis: number): number =>
      worn *
      ((1 - s) * ((1 - t) * at(k, axis) + t * at(k + 1, axis)) +
        s * ((1 - t) * at(k + ROWS, axis) + t * at(k + ROWS + 1, axis)))
    out.x += off(0)
    out.y += off(1)
    out.z += off(2)
    return out
  }

  const [at, ahead, right, up] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ]
  const layers = [shape, below].map((one, i) => {
    const count = from.count
    one.setAttribute(
      'position',
      new BufferAttribute(new Float32Array(3 * count), 3)
    )
    one.setAttribute(
      'normal',
      new BufferAttribute(new Float32Array(3 * count), 3)
    )
    return { one, side: i ? -1 : 1 }
  })
  return {
    shape,
    below,
    flatShape,
    set: (one: Matrix4, two: Matrix4, worn: number): void => {
      for (let i = 0; i < from.count; i++) {
        const [x, y] = [from.getX(i), from.getY(i)]
        place(one, two, worn, x, y, at)
        place(one, two, worn, x, y + 0.1, ahead).sub(at)
        place(one, two, worn, x + 0.1, y, right).sub(at)
        up.crossVectors(right, ahead).normalize()
        for (const { one: layer, side } of layers) {
          const off = (side * data.film) / 2
          layer
            .getAttribute('position')
            .setXYZ(i, at.x + off * up.x, at.y + off * up.y, at.z + off * up.z)
          layer
            .getAttribute('normal')
            .setXYZ(i, side * up.x, side * up.y, side * up.z)
        }
      }
      for (const { one: layer } of layers)
        for (const name of ['position', 'normal'])
          layer.getAttribute(name).needsUpdate = true
    },
  }
}

export const makeStrip = (model: Model, who: Who): Strip => {
  const pads = PADS.filter((pad) => pad.who === who).map((pad) =>
    makePad(model, pad)
  )
  const root = new Group().add(...pads.map((pad) => pad.root))
  const pieces = new Map(pads.flatMap((pad) => [...pad.pieces]))
  const pushes: readonly string[] =
    who === 'palm-upper' || who === 'palm-heel' ? [] : data.ribbons[who]
  const ribbons = pushes.map((push, joint) => {
    const ribbon = makeRibbon(model, joint as 0 | 1, push)
    const coats = [
      flexCoat(model.pictures.top),
      flexCoat(model.pictures.bottom),
    ] as const
    const group = new Group()
    ;[ribbon.shape, ribbon.below].forEach((shape, i) => {
      paintSheet(shape, ribbon.flatShape, pads[joint]?.table ?? new Matrix4())
      const mesh = new Mesh(shape, coats[i as 0 | 1].material)
      mesh.castShadow = mesh.receiveShadow = true
      mesh.frustumCulled = false
      group.add(mesh)
    })
    root.add(group)
    pieces.set(`ribbon_${who}_${joint}`, makePiece(group, coats))
    return ribbon
  })
  let now: StripState | undefined
  const same = (a: StripState, b: StripState): boolean =>
    a.worn === b.worn &&
    a.pads.every((pad, k) => {
      const other = b.pads[k]
      return (
        !!other &&
        pad.closed === other.closed &&
        pad.whole === other.whole &&
        pad.frame.equals(other.frame)
      )
    })
  return {
    who,
    pads,
    pieces,
    root,
    state: () => now,
    set: (state) => {
      if (now && same(now, state)) return
      now = state
      pads.forEach((pad, k) => {
        const own = state.pads[k]
        if (own) pad.set(own)
      })
      ribbons.forEach((ribbon, joint) => {
        const [one, two] = [state.pads[joint], state.pads[joint + 1]]
        if (one && two) ribbon.set(one.frame, two.frame, state.worn)
      })
    },
  }
}
