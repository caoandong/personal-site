import {
  BufferAttribute,
  DataTexture,
  Group,
  type Matrix4,
  Mesh,
  NearestFilter,
  type Object3D,
  PlaneGeometry,
  RedFormat,
  SphereGeometry,
  Vector3,
} from 'three'
import {
  type Coat,
  filmCoat,
  flexCoat,
  LOOKS,
  makePiece,
  nubCoat,
  type Piece,
  plain,
} from './coats'
import {
  isPalm,
  makeFilm,
  makeSheet,
  onSheet,
  paintSheet,
  type Sheet,
  type Where,
} from './film'
import { data, frameOf, type Model, shapeOf } from './model'
import { makeNubs, nubsOf } from './nub'

/** One touch pad with everything on it: board, small parts, black film, silicone, cap. All of it is measured from its chip, so it goes along wherever the chip goes */

export type Who =
  | 'thumb'
  | 'index'
  | 'middle'
  | 'ring'
  | 'little'
  | 'palm-upper'
  | 'palm-heel'

export const PADS = data.pads.map((pad) => ({
  ...pad,
  who: pad.who as Who,
  where: pad.where as Where,
  name: `${pad.who}_${pad.k}`,
}))
export type PadData = (typeof PADS)[number]

export interface PadState {
  /** where the chip is */
  readonly frame: Matrix4
  /** 1: round the finger, 0: flat */
  readonly closed: number
  /** 1: before its rows are cut off */
  readonly whole: number
}

export interface TouchPoint {
  readonly row: number
  readonly column: number
  readonly at: Vector3
  readonly up: Vector3
}

export interface Pad {
  readonly name: string
  /** place of the chip on the finished glove, and on the sheet */
  readonly home: Matrix4
  readonly table: Matrix4
  /** how far it is closed when its touch points hang straight down beside the finger */
  readonly hang: number
  readonly root: Group
  readonly pieces: ReadonlyMap<string, Piece>
  readonly set: (state: PadState) => void
  /** touch points that light up, 0 to 1, row by row. Without a list: none */
  readonly press: (values?: ArrayLike<number>) => void
  /** size of the drop of solder between + and ground, 0 to 1 */
  readonly solder: (amount: number) => void
  /** the touch points that are left, on top of their nubs, where they are now */
  readonly points: () => readonly TouchPoint[]
}

export const SIDE = 16
/** heights above the middle of the board, mm */
const HEIGHT = { film: 0.14, coverLow: 0.16, coverHigh: 0.66, tape: -0.2 }

/** the 16 by 16 values of a pad as a picture for its black film */
export const makeValues = () => {
  const values = new Uint8Array(SIDE * SIDE)
  const picture = new DataTexture(values, SIDE, SIDE, RedFormat)
  picture.minFilter = picture.magFilter = NearestFilter
  picture.unpackAlignment = 1
  let lit = true
  return {
    picture,
    set: (list?: ArrayLike<number>): void => {
      if (!list && !lit) return
      lit = !!list
      for (let i = 0; i < values.length; i++)
        values[i] = Math.round(255 * Math.min(1, list?.[i] ?? 0))
      picture.needsUpdate = true
    },
  }
}

/** middle of the bridge between + and ground, measured from the chip */
export const BRIDGE = [-9.65, -8.6] as const
/** half its length and width, and its height */
const DROP = [0.74, 0.52, 0.42] as const

const UP = new Vector3(0, 0, 1)

export const solid = <T extends Object3D>(mesh: T): T => {
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export const makePad = (model: Model, own: PadData): Pad => {
  const { where, cut } = own
  const field = data.field[isPalm(where) ? 'palm' : 'finger']
  const film = makeFilm(where, own.net)
  const [home, table] = [frameOf(own.frame), onSheet(where)]
  const root = new Group()
  root.matrixAutoUpdate = false
  const pieces = new Map<string, Piece>()
  const bent: Pick<Sheet, 'follow'>[] = []

  const add = (
    name: string,
    coats: readonly Coat[],
    ...parts: Mesh[]
  ): void => {
    const group = new Group().add(...parts)
    root.add(group)
    pieces.set(`${name}_${own.name}`, makePiece(group, coats))
  }
  /** something thin that bends with the pad */
  const lay = (sheet: Sheet, { material }: Coat, order = 0): Mesh => {
    const mesh = new Mesh(sheet.shape, material)
    mesh.frustumCulled = false
    mesh.castShadow = mesh.receiveShadow = order === 0
    mesh.renderOrder = order
    bent.push(sheet)
    return mesh
  }
  const paint = () =>
    [flexCoat(model.pictures.top), flexCoat(model.pictures.bottom)] as const
  const board = (name: string, coats: ReturnType<typeof paint>): Mesh[] => {
    const flat = shapeOf(model, name)
    return coats.map((coat, i) => {
      const sheet = makeSheet(flat, (i ? -1 : 1) * (data.film / 2), {
        down: i === 1,
      })
      paintSheet(sheet.shape, flat, table)
      return lay(sheet, coat)
    })
  }

  // the index finger is the one that is cut out and glued in front of our eyes: it also has all its rows
  const lengths = own.who === 'index' && cut ? [cut, 0] : [cut]
  const variants: Mesh[][] = lengths.map(() => [])
  const vary = (make: (rows: number) => readonly Mesh[]): Mesh[] =>
    lengths.flatMap((rows, i) => {
      const meshes = make(rows)
      variants[i]?.push(...meshes)
      return meshes
    })

  const flex = paint()
  add('flex', flex, ...vary((rows) => board(`pad_${where}_${rows}`, flex)))

  const small = [...(model.shapes.get(`parts_${where}`) ?? [])].map(
    ([look, shape]) => {
      const coat = plain(LOOKS[look as keyof typeof LOOKS])
      return { coat, mesh: solid(new Mesh(shape, coat.material)) }
    }
  )
  add(
    'parts',
    small.map(({ coat }) => coat),
    ...small.map(({ mesh }) => mesh)
  )

  // MIDDLE and TIP have a drop of solder between + and ground
  const tin = plain({ ...LOOKS.tin, roughness: 0.22 })
  const joint = solid(new Mesh(new SphereGeometry(1, 32, 20), tin.material))
  if (where === 'middle' || where === 'tip') {
    bent.push({
      follow: ({ place }) => {
        const up = new Vector3()
        place(...BRIDGE, data.film / 2, joint.position, up)
        joint.quaternion.setFromUnitVectors(UP, up)
      },
    })
    add('joint', [tin], joint)
  }

  const values = makeValues()
  const black = filmCoat(values.picture)
  add(
    'black',
    [black],
    ...vary((rows) => {
      const flat = shapeOf(model, `black_${where}_${rows}`)
      const sheet = makeSheet(flat, HEIGHT.film)
      // every point knows in which cell of the touch points it lies
      const at = flat.getAttribute('position')
      const cell = new Float32Array(4 * at.count)
      for (let i = 0; i < at.count; i++) {
        const column = (at.getX(i) - (field.x[0] ?? 0)) / field.px + 0.5
        const row = (at.getY(i) - (field.y[0] ?? 0)) / field.py + 0.5
        cell.set([column, row, field.px, field.py], 4 * i)
      }
      sheet.shape.setAttribute('cell', new BufferAttribute(cell, 4))
      return [lay(sheet, black)]
    })
  )

  const [thin, thick] = [plain(LOOKS.silicone), nubCoat()]
  add(
    'cover',
    [thin, thick],
    ...vary((rows) => {
      const skin = makeSheet(
        shapeOf(model, `cover_${where}_${rows}`),
        HEIGHT.coverHigh,
        { wall: HEIGHT.coverLow }
      )
      const nubs = makeNubs(
        nubsOf(where, rows),
        HEIGHT.coverHigh - 0.02,
        thick.material
      )
      bent.push(nubs)
      return [lay(skin, thin, 2), nubs.mesh]
    })
  )

  const cap = plain(LOOKS.shell)
  add(
    'cap',
    [cap],
    solid(new Mesh(shapeOf(model, `cap_${own.cap}`), cap.material))
  )

  // double-sided tape below the pad
  const tape = plain(LOOKS.tape)
  add(
    'tape',
    [tape],
    lay(
      makeSheet(shapeOf(model, `cover_${where}_${cut}`), HEIGHT.tape, {
        down: true,
      }),
      tape
    )
  )
  if (own.who === 'index') {
    // small pieces of tape hold the corners of the black film
    const corner = plain(LOOKS.tape)
    const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] = field.opening
    const low = Math.max(y0, (field.body[1] ?? 0) + field.py * cut + 0.3)
    add(
      'corners',
      [corner],
      ...[x0, x1].flatMap((x) =>
        [low + 1.2, y1 - 1.2].map((y) =>
          lay(
            makeSheet(new PlaneGeometry(3, 2.2).translate(x, y, 0), 0.2),
            corner
          )
        )
      )
    )
    if (cut) {
      const gone = paint()
      add('off', gone, ...board(`off_${where}_${cut}`, gone))
    }
  }

  let last: { readonly closed: number; readonly whole: boolean } | undefined
  return {
    name: own.name,
    home,
    table,
    hang: film.hang,
    root,
    pieces,
    set: ({ frame, closed, whole }) => {
      root.matrix.copy(frame)
      root.matrixWorldNeedsUpdate = true
      const full = whole > 0.5
      if (last?.closed !== closed) {
        film.bend(closed)
        for (const one of bent) one.follow(film)
      }
      if (last?.whole !== full && variants.length > 1)
        variants.forEach((meshes, i) => {
          for (const mesh of meshes) mesh.visible = full === (i === 1)
        })
      last = { closed, whole: full }
    },
    press: values.set,
    solder: (amount) => {
      const s = Math.max(0.001, amount)
      joint.scale.set(DROP[0] * s, DROP[1] * s, DROP[2] * s)
    },
    points: () =>
      field.y.slice(cut).flatMap((y, i) =>
        field.x.map((x, column) => {
          const [at, up] = [new Vector3(), new Vector3()]
          film.place(x, y, HEIGHT.coverHigh + data.nub, at, up)
          return {
            row: i + cut,
            column,
            at: at.applyMatrix4(root.matrix),
            up: up.transformDirection(root.matrix),
          }
        })
      ),
  }
}
