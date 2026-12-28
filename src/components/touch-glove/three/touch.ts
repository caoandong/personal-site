import {
  BoxGeometry,
  BufferAttribute,
  CatmullRomCurve3,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  filmCoat,
  flexCoat,
  glassCoat,
  LOOKS,
  makePiece,
  nubCoat,
  type Piece,
  plain,
} from './coats'
import { clamp, ease } from './ease'
import type { Kit } from './kit'
import { data, type Model } from './model'
import { nubShape } from './nub'
import { makeValues, SIDE } from './pad'

/** A glass ball rolls over the palm. It rests on what it touches, and sinks into the soft skin by a fraction of a millimetre */
export interface Ball {
  readonly piece: Piece
  /** where it is after so many seconds, and what the skin feels. weight 0: nothing touches */
  readonly roll: (seconds: number, weight: number) => void
}

const RADIUS = 19
/** depth of the dent, mm */
const DENT = 0.9
/** time for one round, s */
const ROUND = 18
/** where the ball goes on the open hand, x and y */
const WAY = [
  [20, 18],
  [16, 42],
  [2, 74],
  [-7, 104],
  [-10, 130],
  [-9, 158],
  [-20, 178],
  [-35, 168],
  [-37, 140],
  [-33, 112],
  [-14, 84],
  [14, 62],
  [27, 38],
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
  const skins = [...kit.strips.values()].flatMap(({ pads }) =>
    pads.map((pad) => {
      const points = pad.points()
      return {
        pad,
        points,
        places: Float32Array.from(points.flatMap(({ at }) => at.toArray())),
        values: new Float32Array(SIDE * SIDE),
      }
    })
  )
  // the ball also rests on the bare cloth between the pads
  const cloth = kit.pieces.get('glove')?.group.children[0]
  const knit =
    cloth instanceof Mesh ? cloth.geometry.getAttribute('position').array : []

  /** height of the middle of the ball at x, y when it just touches. The palm looks towards −z */
  const rest = (x: number, y: number): number => {
    let height = -Infinity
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
    height = least
    return height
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
  const [centre, away] = [new Vector3(), new Vector3()]

  return {
    piece,
    roll: (seconds, weight) => {
      const at = ((((seconds / ROUND) % 1) + 1) % 1) * STEPS
      const i = Math.floor(at)
      const [a, b] = [path[i % STEPS], path[(i + 1) % STEPS]]
      if (!a || !b) return
      centre.lerpVectors(a, b, at - i)
      mesh.position.copy(centre)
      for (const { pad, points, values } of skins) {
        for (const { row, column, at: point, up } of points) {
          away.subVectors(centre, point)
          const dent = away.dot(up) > 0 ? RADIUS - away.length() : 0
          values[row * SIDE + column] =
            weight * clamp(Math.max(0, dent) / (1.5 * DENT)) ** 0.7
        }
        pad.press(values)
      }
    },
  }
}

/** Sixteen nubs from a fingertip and a glass plate that presses on them and pulls sideways. The layers are drawn to scale */
export interface Sample {
  readonly piece: Piece
  readonly show: (seconds: number | undefined) => void
}

const POINTS = 8
const HALF = POINTS / 2
/** layers from below, mm */
const LAYERS = { cloth: 0.9, flex: 0.11, film: 0.08, cover: 0.5, nub: 0.5 }
const PLATE = 0.9
/** a nub shortens by so much under the plate, and leans by so much when it is pulled: more than a real one, so that the eye sees it */
const PRESSED = 0.11
const LEAN = 0.42

export const makeSample = (model: Model): Sample => {
  const field = data.field.finger
  const [px, py] = [field.px, field.py]
  const [shell, flex, thin, thick, glass] = [
    plain(LOOKS.shell),
    flexCoat(model.pictures.top),
    plain(LOOKS.silicone),
    nubCoat(),
    glassCoat(0.9),
  ]
  const values = makeValues()
  const film = filmCoat(values.picture)

  const group = new Group()
  const add = (mesh: Mesh, z: number): Mesh => {
    mesh.position.z = z
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const [wide, long] = [POINTS * px, POINTS * py]
  const base = add(
    new Mesh(
      new RoundedBoxGeometry(wide + 1.2, long + 1.2, LAYERS.cloth, 4, 0.16),
      shell.material
    ),
    -LAYERS.cloth / 2
  )
  base.castShadow = true
  let z = 0
  const board = new PlaneGeometry(wide + 1.1, long + 1.1)
  const at = board.getAttribute('position')
  const uv = new Float32Array(2 * at.count)
  // the middle of the fingertip's touch points, on the sheet
  const [x0 = 0, y0 = 0] = data.sheet.finger
  const middle = [
    x0 + ((field.x[7] ?? 0) + (field.x[8] ?? 0)) / 2,
    y0 +
      (data.sheet.start[2] ?? 0) +
      ((field.y[7] ?? 0) + (field.y[8] ?? 0)) / 2,
  ] as const
  for (let i = 0; i < at.count; i++)
    uv.set(
      [(middle[0] + at.getX(i)) / 100, (middle[1] + at.getY(i)) / 100],
      2 * i
    )
  board.setAttribute('uv', new BufferAttribute(uv, 2))
  z += LAYERS.flex
  add(new Mesh(board, flex.material), z)

  z += LAYERS.film
  const black = new PlaneGeometry(wide + 0.4, long + 0.4)
  const cell = new Float32Array(4 * 4)
  const corner = black.getAttribute('position')
  for (let i = 0; i < 4; i++)
    cell.set(
      [corner.getX(i) / px + HALF, corner.getY(i) / py + HALF, px, py],
      4 * i
    )
  black.setAttribute('cell', new BufferAttribute(cell, 4))
  add(new Mesh(black, film.material), z)

  const cover = add(
    new Mesh(
      new BoxGeometry(wide + 0.4, long + 0.4, LAYERS.cover),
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
    new RoundedBoxGeometry(wide + 1.6, long + 1.6, PLATE, 5, 0.2),
    glass.material
  )
  plate.renderOrder = 6
  group.add(plate)
  const matrix = new Matrix4()
  const seen = new Float32Array(SIDE * SIDE)

  const set = (down: number, pull: number, lift: number): void => {
    const height = LAYERS.nub - PRESSED * down
    const lean = LEAN * pull
    for (let i = 0; i < count; i++) {
      const x = (2 * (i % HALF) - HALF + 1) * px
      const y = (2 * Math.floor(i / HALF) - HALF + 1) * py
      const [w, l] = [2.1 * (1 + 0.09 * down), 2 * (1 + 0.09 * down)]
      // prettier-ignore
      matrix.set(
        w, 0, lean, x,
        0, l, 0, y,
        0, 0, height, top,
        0, 0, 0, 1
      )
      nubs.setMatrixAt(i, matrix)
    }
    nubs.instanceMatrix.needsUpdate = true
    plate.position.set(lean, 0, top + height + PLATE / 2 + lift)
    for (let row = 0; row < POINTS; row++)
      for (let column = 0; column < POINTS; column++) {
        const ahead = column % 2 ? 1 : -1
        seen[row * SIDE + column] = clamp(0.62 * down + 0.36 * pull * ahead)
      }
    values.set(seen)
  }
  set(0, 0, 0)

  return {
    piece: makePiece(group, [shell, flex, film, thin, thick, glass]),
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
