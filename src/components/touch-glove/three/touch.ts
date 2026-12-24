import {
  BoxGeometry,
  CatmullRomCurve3,
  DataTexture,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  NearestFilter,
  PlaneGeometry,
  RedFormat,
  SphereGeometry,
  type Texture,
  Vector3,
  BufferAttribute,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import data from '../data/strips.json'
import {
  filmCoat,
  flexCoat,
  glassCoat,
  LOOKS,
  makePiece,
  nubCoat,
  plain,
  type Piece,
} from './coats'
import { clamp, ease } from './ease'
import type { Kit } from './kit'
import { STRIPS, type StripName } from './sheet'
import { nubShape } from './strip'

/** A glass ball rolls over the hand. It rests on what it touches, and sinks into the soft skin by a fraction of a millimetre */
export interface Ball {
  readonly piece: Piece
  /** where it is after so many seconds, and what the skin feels. weight 0: nothing touches */
  readonly roll: (seconds: number, weight: number) => void
}

const RADIUS = 21
/** depth of the dent, mm */
const DENT = 0.9
/** time for one round, s */
const ROUND = 17
/** where the ball goes on the open hand */
const WAY = [
  [-14, 34],
  [-15, 62],
  [-17, 92],
  [-20, 122],
  [-19, 148],
  [-6, 164],
  [7, 148],
  [9, 122],
  [14, 94],
  [27, 72],
  [26, 44],
  [8, 26],
] as const

export const makeBall = (kit: Kit): Ball => {
  const glass = glassCoat()
  const mesh = new Mesh(new SphereGeometry(RADIUS, 72, 48), glass.material)
  mesh.renderOrder = 6
  mesh.castShadow = true
  const piece = makePiece(new Group().add(mesh), [glass])
  const way = new CatmullRomCurve3(
    WAY.map(([x, y]) => new Vector3(x, y, 0)),
    true,
    'centripetal'
  )
  const skins = STRIPS.flatMap((name) => {
    const strip = kit.strips.get(name)
    if (!strip) return []
    const { places, normals } = strip.feel()
    return [
      {
        strip,
        places: places.slice(),
        normals: normals.slice(),
        values: new Float32Array(strip.contacts.length),
      },
    ]
  })
  // the ball also rests on the bare cloth between the strips
  const cloth = kit.pieces.get('glove')?.group.children[0]
  const knit =
    cloth instanceof Mesh ? cloth.geometry.getAttribute('position').array : []

  /** height of the middle of the ball above x, y when it just touches */
  const rest = (x: number, y: number): number => {
    let least = Infinity
    const feel = (list: ArrayLike<number>, dent: number): void => {
      for (let i = 0; i < list.length; i += 3) {
        const dx = (list[i] ?? 0) - x
        const dy = (list[i + 1] ?? 0) - y
        const left = RADIUS * RADIUS - dx * dx - dy * dy
        if (left <= 0) continue
        const z = (list[i + 2] ?? 0) - Math.sqrt(left) + dent
        if (z < least) least = z
      }
    }
    for (const { places } of skins) feel(places, DENT)
    feel(knit, 0)
    return least
  }

  // heights along the way once and for all, a little smoothed: the ball has some mass
  const STEPS = 360
  const raw = Array.from({ length: STEPS }, (_, i) => {
    const { x, y } = way.getPointAt(i / STEPS)
    return new Vector3(x, y, rest(x, y))
  })
  const path = raw.map((point, i) => {
    let [sum, weight] = [0, 0]
    for (let d = -5; d <= 5; d++) {
      const w = Math.exp((-d * d) / 9)
      sum += w * (raw[(i + d + STEPS) % STEPS]?.z ?? point.z)
      weight += w
    }
    return new Vector3(point.x, point.y, sum / weight)
  })
  const centre = new Vector3()

  return {
    piece,
    roll: (seconds, weight) => {
      const at = ((((seconds / ROUND) % 1) + 1) % 1) * STEPS
      const i = Math.floor(at)
      const [a, b] = [path[i % STEPS], path[(i + 1) % STEPS]]
      if (!a || !b) return
      centre.lerpVectors(a, b, at - i)
      mesh.position.copy(centre)
      for (const { strip, places, normals, values } of skins) {
        for (let k = 0; k < values.length; k++) {
          const dx = centre.x - (places[3 * k] ?? 0)
          const dy = centre.y - (places[3 * k + 1] ?? 0)
          const dz = centre.z - (places[3 * k + 2] ?? 0)
          const far = Math.hypot(dx, dy, dz)
          const facing =
            dx * (normals[3 * k] ?? 0) +
              dy * (normals[3 * k + 1] ?? 0) +
              dz * (normals[3 * k + 2] ?? 0) >
            0
          const dent = facing ? RADIUS - far : 0
          values[k] = weight * clamp(Math.max(0, dent) / (1.5 * DENT)) ** 0.7
        }
        strip.press(values)
      }
    },
  }
}

/** Sixteen nubs from a fingertip and a glass plate that presses on them and pulls sideways. The layers are drawn to scale */
export interface Sample {
  readonly piece: Piece
  readonly show: (seconds: number | undefined) => void
  /** corners for the camera */
  readonly points: readonly number[]
}

const POINTS = 8
const HALF = POINTS / 2
/** layers from below, mm */
const LAYERS = { shell: 0.9, flex: 0.11, film: 0.05, cover: 0.2, nub: 0.5 }
const PLATE = 0.9
/** a nub shortens by so much under the plate, and leans by so much when it is pulled: more than a real one, so that the eye sees it */
const PRESSED = 0.11
const LEAN = 0.42
/** touch points of the fingertip that the picture on the board is taken from, mm */
const CORNER = [
  data.points.finger[2]?.x[0] ?? 0,
  data.points.finger[2]?.y[0] ?? 0,
] as const

export const makeSample = (front: Texture): Sample => {
  const [shell, flex, thin, thick, glass] = [
    plain(LOOKS.shell),
    flexCoat(front),
    plain(LOOKS.silicone),
    nubCoat(),
    glassCoat(0.9),
  ]
  const values = new Uint8Array(POINTS * POINTS)
  const picture = new DataTexture(values, POINTS, POINTS, RedFormat)
  picture.minFilter = picture.magFilter = NearestFilter
  picture.unpackAlignment = 1
  const film = filmCoat(picture)

  const group = new Group()
  const add = (mesh: Mesh, z: number): Mesh => {
    mesh.position.z = z
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const wide = POINTS + 1.1
  const base = add(
    new Mesh(
      new RoundedBoxGeometry(wide, wide, LAYERS.shell, 4, 0.16),
      shell.material
    ),
    -LAYERS.shell / 2
  )
  base.castShadow = true
  let z = 0
  const board = new PlaneGeometry(wide - 0.1, wide - 0.1)
  const at = board.getAttribute('position')
  const uv = new Float32Array(2 * at.count)
  for (let i = 0; i < at.count; i++)
    uv.set(
      [
        (CORNER[0] + 7.5 + at.getX(i)) / 100,
        (CORNER[1] + 7.5 + at.getY(i)) / 100,
      ],
      2 * i
    )
  board.setAttribute('uv', new BufferAttribute(uv, 2))
  z += LAYERS.flex
  add(new Mesh(board, flex.material), z)

  z += LAYERS.film
  const black = new PlaneGeometry(POINTS + 0.4, POINTS + 0.4)
  const cell = new Float32Array(4 * 4)
  const corner = black.getAttribute('position')
  for (let i = 0; i < 4; i++)
    cell.set([corner.getX(i) + HALF, corner.getY(i) + HALF, 1, 1], 4 * i)
  black.setAttribute('cell', new BufferAttribute(cell, 4))
  add(new Mesh(black, film.material), z)

  const cover = add(
    new Mesh(
      new BoxGeometry(POINTS + 0.4, POINTS + 0.4, LAYERS.cover),
      thin.material
    ),
    z + LAYERS.cover / 2 + 0.01
  )
  cover.renderOrder = 2
  z += LAYERS.cover + 0.01
  const top = z
  const count = (POINTS / 2) ** 2
  const nubs = new InstancedMesh(nubShape(), thick.material, count)
  nubs.renderOrder = 3
  nubs.castShadow = nubs.receiveShadow = true
  nubs.frustumCulled = false
  group.add(nubs)

  const plate = new Mesh(
    new RoundedBoxGeometry(POINTS + 1.6, POINTS + 1.6, PLATE, 5, 0.2),
    glass.material
  )
  plate.renderOrder = 6
  group.add(plate)
  const matrix = new Matrix4()

  const set = (down: number, pull: number, lift: number): void => {
    const height = LAYERS.nub - PRESSED * down
    const lean = LEAN * pull
    for (let i = 0; i < count; i++) {
      const x = 2 * (i % (POINTS / 2)) - HALF + 1
      const y = 2 * Math.floor(i / (POINTS / 2)) - HALF + 1
      const fat = 1.7 * (1 + 0.09 * down)
      // prettier-ignore
      matrix.set(
        fat, 0, lean, x,
        0, fat, 0, y,
        0, 0, height, top,
        0, 0, 0, 1
      )
      nubs.setMatrixAt(i, matrix)
    }
    nubs.instanceMatrix.needsUpdate = true
    plate.position.set(lean, 0, top + height + PLATE / 2 + lift)
    for (let i = 0; i < values.length; i++) {
      const ahead = (i % POINTS) % 2 ? 1 : -1
      values[i] = Math.round(255 * clamp(0.62 * down + 0.36 * pull * ahead))
    }
    picture.needsUpdate = true
  }
  set(0, 0, 0)

  const half = POINTS / 2 + 1.1
  return {
    piece: makePiece(group, [shell, flex, film, thin, thick, glass]),
    points: [-half, half].flatMap((x) =>
      [-half, half].flatMap((y) =>
        [-LAYERS.shell, top + LAYERS.nub + PLATE + 1.4].flatMap((h) => [
          x,
          y,
          h,
        ])
      )
    ),
    show: (seconds) => {
      if (seconds === undefined) return set(1, 1, 0)
      // press, let go, press and pull, let go
      const t = (((seconds % 7) + 7) % 7) / 7
      const down =
        ease(t, 0.06, 0.14) -
        ease(t, 0.32, 0.38) +
        ease(t, 0.5, 0.58) -
        ease(t, 0.92, 0.98)
      const pull = ease(t, 0.62, 0.7) - ease(t, 0.86, 0.92)
      const lift =
        1.3 *
        (1 -
          ease(t, 0, 0.07) +
          ease(t, 0.37, 0.43) -
          ease(t, 0.44, 0.51) +
          ease(t, 0.97, 1))
      set(down, pull, lift)
    },
  }
}

/** the touch points of a fingertip, for the camera and for the place of the sample */
export const tipOf = (
  kit: Kit,
  name: StripName
): { readonly points: readonly number[] } => {
  const strip = kit.strips.get(name)
  if (!strip) return { points: [] }
  const { places } = strip.feel()
  const tip = strip.contacts.flatMap(({ row }, i) => (row >= 22 ? [i] : []))
  return { points: tip.flatMap((i) => [...places.slice(3 * i, 3 * i + 3)]) }
}
