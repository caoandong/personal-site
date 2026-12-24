import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Quaternion,
  SphereGeometry,
  type Texture,
  TextureLoader,
  TubeGeometry,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import data from '../data/strips.json'
import {
  boardCoat,
  flexCoat,
  knitCoat,
  LOOKS,
  makePiece,
  nearestOnly,
  plain,
  type Coat,
  type Piece,
} from './coats'
import { clamp } from './ease'
import { isPalm, STRIPS, type StripName } from './sheet'
import { makeStrip, type Strip } from './strip'

/** what is on disk: all shapes by name, and the pictures of the copper. Shared by both pictures of the page */
export interface Model {
  readonly shapes: ReadonlyMap<string, BufferGeometry>
  readonly masks: Readonly<Record<Mask, Texture>>
}

const MODELS = [
  new URL('../models/glove.glb', import.meta.url),
  new URL('../models/printed.glb', import.meta.url),
  new URL('../models/reader.glb', import.meta.url),
] as const
const MASKS = {
  board: new URL('../models/board.webp', import.meta.url),
  fingerFront: new URL('../models/finger-front.webp', import.meta.url),
  fingerBack: new URL('../models/finger-back.webp', import.meta.url),
  palmFront: new URL('../models/palm-front.webp', import.meta.url),
  palmBack: new URL('../models/palm-back.webp', import.meta.url),
} as const
type Mask = keyof typeof MASKS

/** the shape in millimetres, as drawn. On disk it is stored in whole numbers and scaled */
const unpack = (mesh: Mesh): BufferGeometry => {
  const shape = new BufferGeometry()
  const read = (name: string): Float32Array => {
    const from = mesh.geometry.getAttribute(name)
    const list = new Float32Array(3 * from.count)
    for (let i = 0; i < from.count; i++)
      list.set([from.getX(i), from.getY(i), from.getZ(i)], 3 * i)
    return list
  }
  shape.setAttribute('position', new BufferAttribute(read('position'), 3))
  shape.setAttribute('normal', new BufferAttribute(read('normal'), 3))
  shape.setIndex(mesh.geometry.index)
  return shape.applyMatrix4(mesh.matrixWorld)
}

let model: Promise<Model> | undefined

export const loadModel = (): Promise<Model> => {
  if (model) return model
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const pictures = new TextureLoader()
  const shapes = Promise.all(
    MODELS.map(async (url) => {
      const { scene } = await loader.loadAsync(url.href)
      scene.updateMatrixWorld(true)
      const found: (readonly [string, BufferGeometry])[] = []
      scene.traverse((item) => {
        if (item instanceof Mesh) found.push([item.name, unpack(item)])
      })
      return found
    })
  )
  const mask = async (name: Mask): Promise<Texture> => {
    const picture = await pictures.loadAsync(MASKS[name].href)
    picture.anisotropy = 8
    return picture
  }
  const next = Promise.all([
    shapes,
    mask('board'),
    mask('fingerFront'),
    mask('fingerBack'),
    mask('palmFront'),
    mask('palmBack'),
  ]).then(
    ([lists, board, fingerFront, fingerBack, palmFront, palmBack]): Model => ({
      shapes: new Map(lists.flat()),
      masks: { board, fingerFront, fingerBack, palmFront, palmBack },
    })
  )
  next.catch(() => {
    model = undefined
  })
  model = next
  return next
}

export const SHELLS = Object.keys(data.holes)
/** printed shell of which strip */
export const ownerOf = (shell: string): StripName =>
  STRIPS.find((name) => shell.startsWith(`${name}_`)) ?? 'index'

/** the board with its parts, in the order in which they are soldered */
export const BOARD_PIECES = [
  'pcb',
  'small',
  'chips',
  'sockets',
  'module',
] as const
const ON_BOARD: Readonly<
  Record<(typeof BOARD_PIECES)[number], readonly string[]>
> = {
  pcb: ['pcb'],
  small: ['pack', 'small'],
  chips: ['so16', 'tssop14'],
  sockets: ['fpc60', 'flap'],
  module: ['module'],
}

/** something that is drawn from one end to the other: a wire, a cable */
export interface Line extends Piece {
  /** the part that can be seen, 0 to 1 */
  readonly draw: (amount: number) => void
}
/** thread through the holes of a printed part */
export interface Seam extends Piece {
  readonly sew: (amount: number) => void
}

export interface Kit {
  readonly root: Group
  readonly pieces: ReadonlyMap<string, Piece>
  readonly strips: ReadonlyMap<StripName, Strip>
  readonly wires: ReadonlyMap<StripName, Line>
  readonly seams: ReadonlyMap<string, Seam>
  /** also takes in what a scene brings along */
  readonly add: (name: string, piece: Piece) => void
  readonly night: (on: boolean) => void
}

const vector = (v: readonly number[], first = 0): Vector3 =>
  new Vector3(v[first] ?? 0, v[first + 1] ?? 0, v[first + 2] ?? 0)

const tube = (
  points: readonly Vector3[],
  radius: number,
  steps: number,
  around: number
): TubeGeometry =>
  new TubeGeometry(
    new CatmullRomCurve3([...points], false, 'centripetal'),
    steps,
    radius,
    around
  )

const line = (shape: BufferGeometry, coat: Coat): Line => {
  const mesh = new Mesh(shape, coat.material)
  mesh.castShadow = mesh.receiveShadow = true
  const all = shape.index?.count ?? 0
  return {
    ...makePiece(new Group().add(mesh), [coat]),
    draw: (amount) => {
      shape.setDrawRange(0, 6 * Math.round((clamp(amount) * all) / 6))
      mesh.visible = amount > 0.001
    },
  }
}

const THREAD = new CapsuleGeometry(0.24, 1, 3, 7)

const seam = (rows: readonly (readonly (readonly number[])[])[]): Seam => {
  const coat = plain(LOOKS.thread)
  const stitches = rows.flatMap((row) =>
    row.slice(1).map((next, i) => [row[i] ?? next, next] as const)
  )
  const mesh = new InstancedMesh(THREAD, coat.material, stitches.length)
  mesh.castShadow = mesh.receiveShadow = true
  const matrix = new Matrix4()
  const turn = new Quaternion()
  const [upright, zero] = [new Vector3(0, 1, 0), new Vector3()]
  let sewn = -1
  const sew = (amount: number): void => {
    if (amount === sewn) return
    sewn = amount
    stitches.forEach(([a, b], i) => {
      const grown = clamp(amount * stitches.length - i)
      const [from, to] = [vector(a), vector(b)]
      const lift = vector(a, 3)
        .add(vector(b, 3))
        .normalize()
        .multiplyScalar(0.12)
      to.lerpVectors(from, to, grown)
      const way = to.clone().sub(from)
      const length = way.length()
      mesh.setMatrixAt(
        i,
        matrix.compose(
          from.add(to).multiplyScalar(0.5).add(lift),
          turn.setFromUnitVectors(upright, way.normalize()),
          grown > 0 ? new Vector3(1, length, 1) : zero
        )
      )
    })
    mesh.instanceMatrix.needsUpdate = true
  }
  sew(1)
  mesh.frustumCulled = false
  return { ...makePiece(new Group().add(mesh), [coat]), sew }
}

/** a ceramic disc: brass plate outside, white ceramic with two solder dots towards the hand */
const disc = (frame: readonly (readonly number[])[]): Piece => {
  const [brass, white, solder] = [
    plain(LOOKS.brass),
    plain(LOOKS.ceramic),
    plain(LOOKS.tin),
  ]
  const plate = (
    radius: number,
    thick: number,
    top: number,
    coat: Coat
  ): Mesh => {
    const mesh = new Mesh(
      new CylinderGeometry(radius, radius, thick, 48)
        .rotateX(Math.PI / 2)
        .translate(0, 0, top - thick / 2),
      coat.material
    )
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  const dot = (x: number, y: number, z: number): Mesh => {
    const mesh = new Mesh(
      new SphereGeometry(0.75, 14, 10).scale(1, 1, 0.42).translate(x, y, z),
      solder.material
    )
    mesh.castShadow = true
    return mesh
  }
  const [c, r, u, n] = [0, 1, 2, 3].map((i) => vector(frame[i] ?? [])) as [
    Vector3,
    Vector3,
    Vector3,
    Vector3,
  ]
  const own = new Group().add(
    plate(6, 0.2, 0, brass),
    plate(4.5, 0.13, -0.2, white),
    dot(-1.9, 0.8, -0.33),
    dot(-5.2, -0.6, -0.2)
  )
  own.applyMatrix4(new Matrix4().makeBasis(r, u, n).setPosition(c))
  return makePiece(new Group().add(own), [brass, white, solder])
}

/** the cable from its plug beside the box down along the arm */
const cablePoints = (): readonly Vector3[] => {
  const [x, y, z] = [data.plug[0] ?? 0, data.plug[1] ?? 0, data.plug[2] ?? 0]
  return [
    new Vector3(x + 20.4, y, z),
    new Vector3(x + 25, y - 0.4, z),
    new Vector3(x + 31, y - 5, z - 0.4),
    new Vector3(x + 34, y - 16, z - 1.4),
    new Vector3(x + 32, y - 40, z - 4),
    new Vector3(x + 25, y - 72, z - 8),
    new Vector3(x + 19, y - 104, z - 11),
    new Vector3(x + 17, y - 140, z - 12),
  ]
}

/** the same points, but the triangles in two lists: those whose middle is in some region, and the others */
const split = (
  shape: BufferGeometry,
  inside: (x: number, y: number) => boolean
): readonly [BufferGeometry, BufferGeometry] => {
  const [at, index] = [shape.getAttribute('position'), shape.index]
  const lists: readonly [number[], number[]] = [[], []]
  for (let i = 0; i < (index?.count ?? 0); i += 3) {
    const corners = [0, 1, 2].map((k) => index?.getX(i + k) ?? 0)
    const middle = (axis: 'getX' | 'getY'): number =>
      corners.reduce((sum, c) => sum + at[axis](c) / 3, 0)
    lists[inside(middle('getX'), middle('getY')) ? 0 : 1].push(...corners)
  }
  const part = (list: number[]): BufferGeometry => {
    const some = new BufferGeometry()
    some.attributes = shape.attributes
    some.setIndex(list)
    return some
  }
  return [part(lists[0]), part(lists[1])]
}
const isIndex = (x: number, y: number): boolean =>
  y > 104 && x > -54 && x < -18.5

export const buildKit = ({ shapes, masks }: Model): Kit => {
  const pieces = new Map<string, Piece>()
  const add = (name: string, piece: Piece): void => {
    pieces.set(name, piece)
  }
  const mesh = (name: string, coat: Coat): Mesh => {
    const shape = shapes.get(name)
    if (!shape) throw new Error(`${name} is missing`)
    const made = new Mesh(shape, coat.material)
    made.castShadow = made.receiveShadow = true
    return made
  }

  const [knit, own] = [knitCoat(), knitCoat()]
  const lining = knitCoat(0x8f9297, 0x77797d)
  const hem = plain({ color: 0x7f8287, roughness: 0.9, night: 0x6f7276 })
  const [hand, finger] = [mesh('glove', knit), mesh('glove', own)]
  ;[finger.geometry, hand.geometry] = split(hand.geometry, isIndex)
  add(
    'glove',
    nearestOnly(
      makePiece(
        new Group().add(hand, mesh('lining', lining), mesh('hem', hem)),
        [knit, lining, hem]
      )
    )
  )
  // the index finger can stand alone in a close-up
  add('glove_finger', nearestOnly(makePiece(new Group().add(finger), [own])))
  for (const name of [...SHELLS, 'base', 'lid', 'mould']) {
    const coat = plain(name === 'mould' ? LOOKS.mould : LOOKS.shell)
    add(name, makePiece(new Group().add(mesh(name, coat)), [coat]))
  }

  for (const name of BOARD_PIECES) {
    const coats = new Map<string, Coat>()
    const group = new Group()
    for (const shape of shapes.keys()) {
      const [kind, look] = [
        shape.slice(0, shape.lastIndexOf('_')),
        shape.slice(shape.lastIndexOf('_') + 1),
      ]
      if (!ON_BOARD[name].includes(kind)) continue
      const coat =
        coats.get(look) ??
        (look === 'paint'
          ? boardCoat(masks.board)
          : plain(LOOKS[look as keyof typeof LOOKS]))
      coats.set(look, coat)
      const part = mesh(shape, coat)
      if (look === 'paint') {
        const at = part.geometry.getAttribute('position')
        const uv = new Float32Array(2 * at.count)
        for (let i = 0; i < at.count; i++)
          uv.set(
            [
              (at.getX(i) - (data.board[0] ?? 0)) / 100,
              (at.getY(i) - (data.board[1] ?? 0)) / 100,
            ],
            2 * i
          )
        part.geometry.setAttribute('uv', new BufferAttribute(uv, 2))
      }
      group.add(part)
    }
    add(name, makePiece(group, [...coats.values()]))
  }

  const black = plain(LOOKS.black)
  const tin = plain(LOOKS.tin)
  const cable = new Mesh(tube(cablePoints(), 1.7, 160, 14), black.material)
  cable.castShadow = cable.receiveShadow = true
  add(
    'cable',
    makePiece(
      new Group().add(mesh('plug', black), mesh('plug_tin', tin), cable),
      [black, tin]
    )
  )

  const wires = new Map<StripName, Line>()
  const seams = new Map<string, Seam>()
  const strips = new Map<StripName, Strip>()
  for (const name of STRIPS) {
    add(`disc_${name}`, disc(data.discs[name]))
    const way = data.wires[name].map((p) => vector(p))
    const wire = line(tube(way, 0.2, 4 * way.length, 6), plain(LOOKS.wire))
    wires.set(name, wire)
    add(`wire_${name}`, wire)
    const palm = isPalm(name)
    const strip = makeStrip(name, {
      front: flexCoat(palm ? masks.palmFront : masks.fingerFront),
      back: flexCoat(palm ? masks.palmBack : masks.fingerBack),
    })
    strips.set(name, strip)
    add(`flex_${name}`, strip.flex)
    add(`film_${name}`, strip.film)
    add(`cover_${name}`, strip.cover)
  }
  for (const [name, rows] of Object.entries(data.holes)) {
    const thread = seam(rows)
    seams.set(name, thread)
    add(`seam_${name}`, thread)
  }
  const floor = seam(data.floor)
  seams.set('base', floor)
  add('seam_base', floor)

  const root = new Group()
  for (const { group } of pieces.values()) root.add(group)
  return {
    root,
    add: (name, piece) => {
      add(name, piece)
      root.add(piece.group)
    },
    pieces,
    strips,
    wires,
    seams,
    night: (on) => {
      for (const piece of pieces.values()) piece.night(on)
    },
  }
}

/** frees what the kit holds on the graphics card. Shared shapes are sent there again when another kit needs them */
export const dropKit = (kit: Kit): void => {
  kit.root.removeFromParent()
  kit.root.traverse((item) => {
    if (!(item instanceof Mesh)) return
    const { material } = item
    for (const one of Array.isArray(material) ? material : [material])
      one.dispose()
    item.geometry.dispose()
    if (item instanceof InstancedMesh) item.dispose()
  })
}
