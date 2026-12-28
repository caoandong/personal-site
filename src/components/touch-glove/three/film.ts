import { BufferAttribute, BufferGeometry, Matrix4, Vector3 } from 'three'
import { data, numbers } from './model'

/** The thin parts of a touch pad: board, black film, silicone, paper. They all lie on the same bent surface.
 *
 *  A pad is measured from its chip: x across the finger, y towards the fingertip, z away from the hand. Under the chip it is flat. From
 *  EDGE outwards it goes round the finger, as a net of points says that was calculated for the finished glove. */

export type Where = 'lower' | 'middle' | 'tip' | 'palm'
export const isPalm = (where: Where): boolean => where === 'palm'

const [COLUMNS = 0, ROWS = 0] = data.net.size
/** how steeply a pad is held up, and how long its bow is, mm */
const FLAP = { angle: 1.15, bow: 8 } as const

/** a surface over the flat pad, and how it lies now */
export interface Film {
  /** closed 0: flat, 1: round the finger. In between it already lies on the finger near its chip, and goes on straight from there. -1: held up like a flap */
  readonly bend: (closed: number) => void
  /** how far it is closed when its end points straight down, away from the back of the hand */
  readonly hang: number
  /** point x, y of the flat pad, `off` mm above the middle of the board. Fills `at` and the direction `up` that leads away from it */
  readonly place: (
    x: number,
    y: number,
    off: number,
    at: Vector3,
    up: Vector3
  ) => void
}

export const makeFilm = (where: Where, net: string): Film => {
  const [edge = 0, end = 0, low = 0, high = 0] =
    data.net[isPalm(where) ? 'palm' : 'finger']
  const worn = numbers(net, data.unit.net)
  const cell = (i: number, j: number): number => 3 * (i * ROWS + j)
  // every row across the finger is a chain of short links: how long each one is, and how far it has turned downwards
  const turn = new Float32Array(COLUMNS * ROWS)
  const long = new Float32Array(COLUMNS * ROWS)
  for (let j = 0; j < ROWS; j++) {
    let last = 0
    for (let i = 1; i < COLUMNS; i++) {
      const [a, b] = [cell(i - 1, j), cell(i, j)]
      const dx = (worn[a] ?? 0) - (worn[b] ?? 0)
      const dz = (worn[b + 2] ?? 0) - (worn[a + 2] ?? 0)
      let angle = Math.atan2(dz, dx)
      angle += 2 * Math.PI * Math.round((last - angle) / (2 * Math.PI))
      last = angle
      turn[i * ROWS + j] = angle
      long[i * ROWS + j] = Math.hypot(dx, dz)
    }
  }
  const most = turn.reduce((a, b) => Math.max(a, Math.abs(b)), 0)
  const places = new Float32Array(3 * COLUMNS * ROWS)
  const ups = new Float32Array(3 * COLUMNS * ROWS)
  const [dx, dy, up] = [new Vector3(), new Vector3(), new Vector3()]

  const bend = (closed: number): void => {
    const limit = Math.max(0, closed) * most
    const flap = Math.max(0, -closed) * FLAP.angle
    for (let j = 0; j < ROWS; j++) {
      const flat = low + ((high - low) * j) / (ROWS - 1)
      let [x, z] = [worn[cell(0, j)] ?? 0, worn[cell(0, j) + 2] ?? 0]
      let out = 0
      for (let i = 0; i < COLUMNS; i++) {
        const k = cell(i, j)
        const full = turn[i * ROWS + j] ?? 0
        const link = long[i * ROWS + j] ?? 0
        out += link
        const angle =
          Math.min(limit, Math.max(-limit, full)) +
          flap * Math.min(1, out / FLAP.bow)
        x -= link * Math.cos(angle)
        z += link * Math.sin(angle)
        // it also shifts along the finger, as far as it has turned
        const there = Math.min(1, limit / Math.max(Math.abs(full), 0.05))
        places[k] = x
        places[k + 1] = there * (worn[k + 1] ?? 0) + (1 - there) * flat
        places[k + 2] = z
      }
    }
    for (let i = 0; i < COLUMNS; i++)
      for (let j = 0; j < ROWS; j++) {
        dx.fromArray(places, cell(Math.max(0, i - 1), j))
        dx.sub(up.fromArray(places, cell(Math.min(COLUMNS - 1, i + 1), j)))
        dy.fromArray(places, cell(i, Math.min(ROWS - 1, j + 1)))
        dy.sub(up.fromArray(places, cell(i, Math.max(0, j - 1))))
        up.crossVectors(dx, dy).normalize().toArray(ups, cell(i, j))
      }
  }
  bend(1)

  /** the four corners of the net round a point */
  const mixed = (
    list: Float32Array,
    k: number,
    s: number,
    t: number,
    out: Vector3
  ): Vector3 => {
    const [a, b] = [(1 - s) * (1 - t), (1 - s) * t]
    const [c, d] = [s * (1 - t), s * t]
    const next = 3 * ROWS
    const axis = (n: number): number =>
      a * (list[k + n] ?? 0) +
      b * (list[k + 3 + n] ?? 0) +
      c * (list[k + next + n] ?? 0) +
      d * (list[k + next + 3 + n] ?? 0)
    return out.set(axis(0), axis(1), axis(2))
  }

  return {
    bend,
    hang: Math.min(1, Math.PI / 2 / most),
    place: (x, y, off, at, normal) => {
      if (x >= edge) {
        at.set(x, y, off)
        normal.set(0, 0, 1)
        return
      }
      const u = ((edge - x) / (edge - end)) * (COLUMNS - 1)
      const v = ((y - low) / (high - low)) * (ROWS - 1)
      const i = Math.min(COLUMNS - 2, Math.floor(u))
      const j = Math.min(ROWS - 2, Math.max(0, Math.floor(v)))
      const k = cell(i, j)
      mixed(ups, k, u - i, Math.min(1.5, Math.max(-0.5, v - j)), normal)
      mixed(places, k, u - i, v - j, at)
      at.addScaledVector(normal.normalize(), off)
    },
  }
}

/** a flat shape that lies on a film and goes with it */
export interface Sheet {
  readonly shape: BufferGeometry
  readonly follow: (film: Pick<Film, 'place'>) => void
}

/** edges of a shape that belong to one triangle only, in the order in which its inside lies to the left */
const rimOf = (index: ArrayLike<number>): (readonly [number, number])[] => {
  const seen = new Map<string, readonly [number, number]>()
  for (let i = 0; i < index.length; i += 3)
    for (let k = 0; k < 3; k++) {
      const [a, b] = [index[i + k] ?? 0, index[i + ((k + 1) % 3)] ?? 0]
      if (!seen.delete(`${b},${a}`)) seen.set(`${a},${b}`, [a, b])
    }
  return [...seen.values()]
}

/** off: how high above the middle of the board. down: seen from below. wall: with narrow sides that reach down to this height */
export const makeSheet = (
  flat: BufferGeometry,
  off: number,
  { down = false, wall }: { down?: boolean; wall?: number } = {}
): Sheet => {
  const from = flat.getAttribute('position')
  const index = flat.index?.array ?? []
  const rim = wall === undefined ? [] : rimOf(index)
  const count = from.count + 4 * rim.length
  // for every point: its place on the flat pad and its height. The points of the walls stand twice, because they look to the side
  const [flatX, flatY, height] = [
    new Float32Array(count),
    new Float32Array(count),
    new Float32Array(count),
  ]
  const side = new Float32Array(2 * count)
  for (let i = 0; i < from.count; i++) {
    flatX[i] = from.getX(i)
    flatY[i] = from.getY(i)
    height[i] = off
  }
  const faces = down
    ? Array.from(index, (_, i) => index[i + [0, 1, -1][i % 3]!] ?? 0)
    : [...index]
  rim.forEach(([a, b], i) => {
    const first = from.count + 4 * i
    const [dx, dy] = [from.getX(b) - from.getX(a), from.getY(b) - from.getY(a)]
    const long = Math.hypot(dx, dy) || 1
    ;[a, b, a, b].forEach((corner, k) => {
      flatX[first + k] = from.getX(corner)
      flatY[first + k] = from.getY(corner)
      height[first + k] = k < 2 ? off : (wall ?? 0)
      side[2 * (first + k)] = dy / long
      side[2 * (first + k) + 1] = -dx / long
    })
    faces.push(first, first + 2, first + 1, first + 1, first + 2, first + 3)
  })
  const shape = new BufferGeometry()
  const places = new BufferAttribute(new Float32Array(3 * count), 3)
  const normals = new BufferAttribute(new Float32Array(3 * count), 3)
  shape.setAttribute('position', places)
  shape.setAttribute('normal', normals)
  shape.setIndex(faces)
  const [at, up, near, none] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ]
  return {
    shape,
    follow: (film) => {
      for (let i = 0; i < count; i++) {
        const [x, y] = [flatX[i] ?? 0, flatY[i] ?? 0]
        film.place(x, y, height[i] ?? 0, at, up)
        const [sx, sy] = [side[2 * i] ?? 0, side[2 * i + 1] ?? 0]
        if (sx || sy) {
          film.place(x + 0.2 * sx, y + 0.2 * sy, height[i] ?? 0, near, none)
          up.copy(near).sub(at).normalize()
        } else if (down) up.negate()
        places.setXYZ(i, at.x, at.y, at.z)
        normals.setXYZ(i, up.x, up.y, up.z)
      }
      places.needsUpdate = normals.needsUpdate = true
    },
  }
}

const START: Readonly<Record<Where, number>> = {
  lower: data.sheet.start[0] ?? 0,
  middle: data.sheet.start[1] ?? 0,
  tip: data.sheet.start[2] ?? 0,
  palm: 0,
}

/** where a pad lies on the sheet, measured from the corner of the sheet */
export const onSheet = (where: Where): Matrix4 => {
  const [x = 0, y = 0] = isPalm(where) ? data.sheet.palm : data.sheet.finger
  return isPalm(where)
    ? new Matrix4().makeRotationZ(Math.PI / 2).setPosition(x, y, data.film / 2)
    : new Matrix4().makeTranslation(x, y + START[where], data.film / 2)
}

/** Every point of a flat shape reads the picture of the copper where it lies on the sheet, 100 mm wide */
export const paintSheet = (
  shape: BufferGeometry,
  flat: BufferGeometry,
  to: Matrix4
): BufferGeometry => {
  const from = flat.getAttribute('position')
  const uv = new Float32Array(2 * from.count)
  const at = new Vector3()
  for (let i = 0; i < from.count; i++) {
    at.fromBufferAttribute(from, i).applyMatrix4(to)
    uv.set([at.x / 100, at.y / 100], 2 * i)
  }
  return shape.setAttribute('uv', new BufferAttribute(uv, 2))
}
