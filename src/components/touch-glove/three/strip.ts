import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  NearestFilter,
  RedFormat,
  type Side,
  FrontSide,
  Vector3,
} from 'three'
import data from '../data/strips.json'
import {
  filmCoat,
  LOOKS,
  makePiece,
  nubCoat,
  plain,
  type Coat,
  type Piece,
} from './coats'
import { ACROSS, FLEX, makeRibbon } from './ribbon'
import {
  drawingOf,
  FOLDED_TO,
  isPalm,
  makePatch,
  makeSheet,
  WORN,
  type Drawing,
  type Patch,
  type Shape,
  type Sheet,
  type StripName,
} from './sheet'

/** heights above the middle of the flex board, mm: outside of the black film, and of the silicone between its nubs */
const FILM = 0.13
const COVER = 0.34
export const NUB = 0.5

/** size of the flat picture of a strip */
const PICTURE = 100

export interface Contact {
  readonly x: number
  readonly y: number
  /** column and row in the picture of all pressures */
  readonly column: number
  readonly row: number
}

interface Field {
  /** opening in the yellow film: left, lower, right, upper edge */
  readonly window: readonly number[]
  /** first point, distance and number across and along the strip */
  readonly x: readonly number[]
  readonly y: readonly number[]
  /** row of the first point in the picture of all pressures */
  readonly row: number
}

const fieldsOf = (name: StripName): readonly Field[] => {
  const { cut } = drawingOf(name)
  let row = 0
  return data.points[isPalm(name) ? 'palm' : 'finger'].map(
    ({ window, x, y }) => {
      const first = row
      row += y[2] ?? 0
      const top = window[3] ?? 0
      return {
        window: [
          window[0] ?? 0,
          window[1] ?? 0,
          window[2] ?? 0,
          cut && top < FOLDED_TO ? cut : top,
        ],
        x,
        y,
        row: first,
      }
    }
  )
}

export const contactsOf = (name: StripName): readonly Contact[] =>
  fieldsOf(name).flatMap(({ window, x, y, row }) =>
    Array.from({ length: (x[2] ?? 0) * (y[2] ?? 0) }, (_, i): Contact => {
      const column = i % (x[2] ?? 1)
      const line = Math.floor(i / (x[2] ?? 1))
      return {
        x: (x[0] ?? 0) + column * (x[1] ?? 0),
        y: (y[0] ?? 0) + line * (y[1] ?? 0),
        column,
        row: row + line,
      }
    }).filter(({ y: height }) => height < (window[3] ?? 0))
  )

/** flat places on a grid with the drawing's own lines inside a rectangle */
const gridIn = (
  { rows, cols }: Drawing,
  [x0, y0, x1, y1]: readonly [number, number, number, number],
  skip: readonly [number, number] = [0, 0]
): { readonly xs: readonly number[]; readonly ys: readonly number[] } => {
  const inside = (
    list: readonly number[],
    low: number,
    high: number
  ): number[] => [
    low,
    ...list.filter((v) => v > low + 0.05 && v < high - 0.05),
    high,
  ]
  return {
    xs: inside(cols, x0, x1),
    ys: inside(rows, y0, y1).filter((y) => y <= skip[0] || y >= skip[1]),
  }
}

const faces = (rows: number, across: number, first = 0): number[] =>
  Array.from({ length: (rows - 1) * (across - 1) }, (_, i) => {
    const a = first + Math.floor(i / (across - 1)) * across + (i % (across - 1))
    return [a, a + 1, a + across + 1, a, a + across + 1, a + across]
  }).flat()

/** a surface whose points move */
interface Skin {
  readonly geometry: BufferGeometry
  readonly refresh: () => void
}

const skinOf = (
  places: Float32Array,
  normals: Float32Array,
  index: readonly number[],
  more: Readonly<Record<string, BufferAttribute>> = {}
): Skin => {
  const geometry = new BufferGeometry()
  const at = new BufferAttribute(places, 3).setUsage(DynamicDrawUsage)
  const facing = new BufferAttribute(normals, 3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('position', at)
  geometry.setAttribute('normal', facing)
  for (const [name, attribute] of Object.entries(more))
    geometry.setAttribute(name, attribute)
  geometry.setIndex([...index])
  return {
    geometry,
    refresh: () => {
      at.needsUpdate = true
      facing.needsUpdate = true
    },
  }
}

/** a nub: a low block of rubber with round corners, 1 x 1 x 1 */
export const nubShape = (): BufferGeometry => {
  const around = 12
  const rings = [
    [0, 0.5],
    [0.6, 0.465],
    [0.88, 0.41],
    [1, 0.29],
  ] as const
  const places: number[] = []
  const normals: number[] = []
  const slopes = [0.06, 0.12, 0.62, 0.97] as const
  rings.forEach(([height, half], r) => {
    const up = slopes[r] ?? 0
    for (let i = 0; i < around; i++) {
      const a = (2 * Math.PI * (i + 0.5)) / around
      const [c, s] = [Math.cos(a), Math.sin(a)]
      const wide = half / (Math.abs(c) ** 4 + Math.abs(s) ** 4) ** 0.25
      const flat = Math.sqrt(1 - up * up)
      places.push(c * wide, s * wide, height)
      const n = Math.hypot(c ** 3, s ** 3)
      normals.push((flat * c ** 3) / n, (flat * s ** 3) / n, up)
    }
  })
  places.push(0, 0, 1)
  normals.push(0, 0, 1)
  const index: number[] = []
  for (let r = 0; r + 1 < rings.length; r++)
    for (let i = 0; i < around; i++) {
      const [a, b] = [r * around + i, r * around + ((i + 1) % around)]
      index.push(a, b, b + around, a, b + around, a + around)
    }
  const top = (rings.length - 1) * around
  for (let i = 0; i < around; i++)
    index.push(top + i, top + ((i + 1) % around), top + around)
  const shape = new BufferGeometry()
  shape.setAttribute(
    'position',
    new BufferAttribute(new Float32Array(places), 3)
  )
  shape.setAttribute(
    'normal',
    new BufferAttribute(new Float32Array(normals), 3)
  )
  shape.setIndex(index)
  return shape
}

/** one nub over every 2 x 2 touch points: middle and size. Where the number of rows is odd, the last ones are half as long */
export const nubsOf = (
  name: StripName
): readonly (readonly [number, number, number, number])[] =>
  fieldsOf(name).flatMap(({ window, x, y }) => {
    const [x0, dx, nx] = [x[0] ?? 0, x[1] ?? 1, x[2] ?? 0]
    const [y0, dy, ny] = [y[0] ?? 0, y[1] ?? 1, y[2] ?? 0]
    return Array.from({ length: Math.ceil(ny / 2) * (nx / 2) }, (_, i) => {
      const column = i % (nx / 2)
      const line = Math.floor(i / (nx / 2))
      const half = 2 * line + 1 === ny
      return [
        x0 + dx * (2 * column + 0.5),
        y0 + dy * (2 * line + (half ? 0 : 0.5)),
        1.7 * dx,
        (half ? 0.8 : 1.7) * dy,
      ] as const
    }).filter(([, height]) => height < (window[3] ?? 0) - 0.4)
  })

export interface StripState {
  readonly shape: Shape
  /** 0: tail straight, 1: folded back */
  readonly fold: number
  /** 0: loose, 6: in its socket */
  readonly plug: number
}

/** on the glove and in its socket */
export const DONE: StripState = { shape: WORN, fold: 1, plug: 6 }

export interface Strip {
  readonly name: StripName
  readonly sheet: Sheet
  /** the yellow board with its tail */
  readonly flex: Piece
  readonly film: Piece
  readonly cover: Piece
  readonly set: (state: StripState) => void
  /** pressure at every touch point, 0 to 1, in the order of `contacts` */
  readonly contacts: readonly Contact[]
  readonly press: (values: Float32Array) => void
  /** place and outward normal of all touch points, on top of the silicone */
  readonly feel: () => Patch
  /** all of it, tail and all, as it lies now: x, y, z, x, ... */
  readonly outline: () => readonly number[]
}

export interface StripMasks {
  readonly front: Coat
  readonly back: Coat
}

export const makeStrip = (name: StripName, masks: StripMasks): Strip => {
  const drawing = drawingOf(name)
  const sheet = makeSheet(drawing)
  sheet.set(WORN)
  const ribbon = makeRibbon(name, sheet)
  const { rows, cols, wide, cut } = drawing
  const nc = cols.length
  const main = cols.filter((x) => x <= wide + 0.01).length
  const foot = rows.filter((y) => y <= 8.41).length

  // the board itself: one skin for its outside, one for its inside, half its thickness apart
  const quads = [
    ...faces(rows.length, nc).filter((_, i) => {
      const quad = Math.floor(i / 6)
      return quad % (nc - 1) < main - 1 || quad < (foot - 1) * (nc - 1)
    }),
    ...faces(ribbon.rows, ACROSS, rows.length * nc),
  ]
  const count = rows.length * nc + ribbon.places.length / 3
  const uv = new Float32Array(2 * count)
  rows.forEach((y, j) =>
    cols.forEach((x, k) => uv.set([x / PICTURE, y / PICTURE], 2 * (j * nc + k)))
  )
  ribbon.flat.forEach((v, i) => (uv[2 * rows.length * nc + i] = v / PICTURE))
  const side = (which: Side): { skin: Skin; mesh: Mesh; shift: number } => {
    const own = (which === FrontSide ? masks.front : masks.back).material
    own.side = which
    const skin = skinOf(
      new Float32Array(3 * count),
      new Float32Array(3 * count),
      quads,
      { uv: new BufferAttribute(uv, 2) }
    )
    const mesh = new Mesh(skin.geometry, own)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = true
    return { skin, mesh, shift: which === FrontSide ? FLEX / 2 : -FLEX / 2 }
  }
  const sides = [side(FrontSide), side(BackSide)]

  // the black film over every opening
  const fields = fieldsOf(name)
  const film = fields.map(({ window, x, y, row }) => {
    const [x0, y0, x1, y1] = [
      (window[0] ?? 0) - 1,
      (window[1] ?? 0) - 0.9,
      (window[2] ?? 0) + 1,
      (window[3] ?? 0) + 0.9,
    ]
    const { xs, ys } = gridIn(drawing, [x0, y0, x1, y1])
    const flat = ys.flatMap((v) => xs.flatMap((u) => [u, v]))
    const cell = ys.flatMap((v) =>
      xs.flatMap((u) => [
        (u - (x[0] ?? 0)) / (x[1] ?? 1) + 0.5,
        (v - (y[0] ?? 0)) / (y[1] ?? 1) + 0.5 + row,
        x[1] ?? 1,
        y[1] ?? 1,
      ])
    )
    const patch = makePatch(drawing, flat)
    const skin = skinOf(
      patch.places,
      patch.normals,
      faces(ys.length, xs.length),
      { cell: new BufferAttribute(new Float32Array(cell), 4) }
    )
    return { patch, skin }
  })
  const lines = Math.max(...fields.map(({ y, row }) => row + (y[2] ?? 0)))
  const columns = 24
  const pressures = new Uint8Array(columns * lines)
  const picture = new DataTexture(pressures, columns, lines, RedFormat)
  picture.minFilter = picture.magFilter = NearestFilter
  picture.unpackAlignment = 1
  picture.needsUpdate = true
  const black = filmCoat(picture)
  const filmGroup = new Group()
  for (const { skin } of film) {
    const mesh = new Mesh(skin.geometry, black.material)
    mesh.frustumCulled = false
    mesh.receiveShadow = true
    filmGroup.add(mesh)
  }

  // the silicone: a thin sheet, and a nub over every four points
  const skip = cut ? ([cut, FOLDED_TO] as const) : undefined
  const { xs, ys } = gridIn(
    drawing,
    isPalm(name)
      ? [0.4, 8.7, wide - 0.2, drawing.end - 0.2]
      : [0.2, 6.9, wide - 0.2, drawing.end - 0.1],
    skip
  )
  const coverPatch = makePatch(
    drawing,
    ys.flatMap((v) => xs.flatMap((u) => [u, v]))
  )
  const coverSkin = skinOf(
    coverPatch.places,
    coverPatch.normals,
    faces(ys.length, xs.length)
  )
  const [thin, thick] = [plain(LOOKS.silicone), nubCoat()]
  const sheetMesh = new Mesh(coverSkin.geometry, thin.material)
  sheetMesh.frustumCulled = false
  sheetMesh.receiveShadow = true
  sheetMesh.renderOrder = 2
  const nubs = nubsOf(name)
  const nubMesh = new InstancedMesh(nubShape(), thick.material, nubs.length)
  nubMesh.instanceMatrix.setUsage(DynamicDrawUsage)
  nubMesh.frustumCulled = false
  nubMesh.receiveShadow = true
  nubMesh.renderOrder = 3
  // two places beside each nub give its direction
  const nubPatch = makePatch(
    drawing,
    nubs.flatMap(([x, y]) => [x - 0.4, y, x + 0.4, y])
  )

  const contacts = contactsOf(name)
  const contactPatch = makePatch(
    drawing,
    contacts.flatMap(({ x, y }) => [x, y])
  )

  const [left, right, n, up, middle] = Array.from(
    { length: 5 },
    () => new Vector3()
  ) as [Vector3, Vector3, Vector3, Vector3, Vector3]
  const matrix = new Matrix4()
  const same = (a: Shape, b: Shape | undefined): boolean =>
    a.bend === b?.bend &&
    a.roll === b.roll &&
    a.flap === b.flap &&
    a.pack === b.pack
  let last: StripState | undefined

  const set = (state: StripState): void => {
    const lies = same(state.shape, last?.shape)
    if (lies && state.fold === last?.fold && state.plug === last.plug) return
    last = state
    if (!lies) sheet.set(state.shape)
    ribbon.set(state.fold, state.plug)
    for (const { skin, shift } of sides) {
      const at = skin.geometry.getAttribute('position').array
      const facing = skin.geometry.getAttribute('normal').array
      const copy = (
        places: Float32Array,
        normals: Float32Array,
        first: number
      ): void => {
        for (let i = 0; i < places.length; i++) {
          at[first + i] = (places[i] ?? 0) + (normals[i] ?? 0) * shift
          facing[first + i] = normals[i] ?? 0
        }
      }
      if (!lies) copy(sheet.places, sheet.normals, 0)
      copy(ribbon.places, ribbon.normals, sheet.places.length)
      skin.refresh()
    }
    if (lies) return
    for (const { patch, skin } of film) {
      patch.follow(sheet, FILM)
      skin.refresh()
    }
    coverPatch.follow(sheet, COVER)
    coverSkin.refresh()
    nubPatch.follow(sheet, COVER)
    nubs.forEach(([, , across, along], i) => {
      left.fromArray(nubPatch.places, 6 * i)
      right.fromArray(nubPatch.places, 6 * i + 3)
      middle.copy(left).add(right).multiplyScalar(0.5)
      n.fromArray(nubPatch.normals, 6 * i)
        .add(up.fromArray(nubPatch.normals, 6 * i + 3))
        .normalize()
      right.sub(left).normalize()
      up.crossVectors(n, right)
      matrix.makeBasis(
        right.multiplyScalar(across),
        up.multiplyScalar(along),
        n.multiplyScalar(NUB)
      )
      nubMesh.setMatrixAt(i, matrix.setPosition(middle))
    })
    nubMesh.instanceMatrix.needsUpdate = true
  }

  const flex = makePiece(
    new Group().add(...sides.map(({ mesh }) => mesh)),
    [masks.front, masks.back],
    true
  )
  const filmPiece = makePiece(filmGroup, [black], true)
  const cover = makePiece(
    new Group().add(sheetMesh, nubMesh),
    [thin, thick],
    true
  )
  set(DONE)

  return {
    name,
    sheet,
    flex,
    film: filmPiece,
    cover,
    set,
    contacts,
    press: (values) => {
      let any = 0
      contacts.forEach(({ column, row }, i) => {
        const v = Math.round(255 * (values[i] ?? 0))
        const cell = row * columns + column
        any |= v | (pressures[cell] ?? 0)
        pressures[cell] = v
      })
      if (any) picture.needsUpdate = true
    },
    feel: () => {
      contactPatch.follow(sheet, COVER + NUB)
      return contactPatch
    },
    outline: () => [...sheet.places, ...ribbon.places],
  }
}
