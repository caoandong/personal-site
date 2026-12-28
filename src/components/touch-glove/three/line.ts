import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Group,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from 'three'
import { type Coat, LOOKS, makePiece, type Piece } from './coats'
import { clamp, smooth } from './ease'

/** Round things that follow a line: thread, cables, bundles of thin wires */

export type Way = readonly Vector3[]

export interface Line extends Piece {
  /** the part of it that can be seen, 0 to 1 */
  readonly draw: (amount: number) => void
  readonly follow: (way: Way) => void
}

export const halfway = (a: Way, b: Way, s: number): Way =>
  a.map((point, i) => point.clone().lerp(b[i] ?? point, s))

export const lengths = (way: Way): readonly number[] => {
  let sum = 0
  return way.map((point, i) => (sum += i ? point.distanceTo(way[i - 1]!) : 0))
}

/** `count` points at even distances along a line, and only the part of it between two places, in mm from its start */
export const along = (
  way: Way,
  count: number,
  from = 0,
  to = Infinity
): Way => {
  const s = lengths(way)
  const end = Math.min(to, s.at(-1) ?? 0)
  let k = 0
  return Array.from({ length: count }, (_, i) => {
    const at = from + ((end - from) * i) / (count - 1)
    while (k < way.length - 2 && (s[k + 1] ?? 0) < at) k++
    const [a, b] = [s[k] ?? 0, s[k + 1] ?? 0]
    return way[k]!.clone().lerp(way[k + 1]!, b > a ? (at - a) / (b - a) : 0)
  })
}

/** a smooth line through some points, `count` points at even distances */
export const curve = (points: Way, count: number): Way =>
  new CatmullRomCurve3([...points], false, 'centripetal').getSpacedPoints(
    count - 1
  )

/** a smooth line through some points, `fine` steps from one to the next */
export const soft = (points: Way, fine: number): Way => {
  const line = new CatmullRomCurve3([...points], false, 'centripetal')
  return line.getPoints((points.length - 1) * fine)
}

/** two directions across a line that do not turn about it */
export const across = (way: Way): readonly (readonly [Vector3, Vector3])[] => {
  let u = new Vector3(0, 0, 1)
  return way.map((point, i) => {
    const ahead = (way[i + 1] ?? point)
      .clone()
      .sub(way[i - 1] ?? point)
      .normalize()
    if (!i && Math.abs(u.dot(ahead)) > 0.9) u = new Vector3(1, 0, 0)
    u = u.clone().addScaledVector(ahead, -u.dot(ahead)).normalize()
    return [u, ahead.clone().cross(u)] as const
  })
}

/** the skin of a round thing: rings of points, `around` of them at every place */
const tube = (count: number, around: number, wires = 1): BufferGeometry => {
  const shape = new BufferGeometry()
  const all = wires * count * around
  for (const name of ['position', 'normal'])
    shape.setAttribute(name, new BufferAttribute(new Float32Array(3 * all), 3))
  // place by place, so that a part of the length can be drawn
  const faces: number[] = []
  for (let i = 0; i < count - 1; i++)
    for (let wire = 0; wire < wires; wire++) {
      const first = (wire * count + i) * around
      for (let k = 0; k < around; k++) {
        const [a, b] = [first + k, first + ((k + 1) % around)]
        faces.push(a, b, a + around, b, b + around, a + around)
      }
    }
  shape.setIndex(faces)
  return shape
}

const ring = (
  shape: BufferGeometry,
  first: number,
  around: number,
  centre: Vector3,
  [u, v]: readonly [Vector3, Vector3],
  radius: number
): void => {
  const [at, normal] = [
    shape.getAttribute('position'),
    shape.getAttribute('normal'),
  ]
  for (let k = 0; k < around; k++) {
    const angle = (2 * Math.PI * k) / around
    const [c, s] = [Math.cos(angle), Math.sin(angle)]
    const [x, y, z] = [c * u.x + s * v.x, c * u.y + s * v.y, c * u.z + s * v.z]
    normal.setXYZ(first + k, x, y, z)
    at.setXYZ(
      first + k,
      centre.x + radius * x,
      centre.y + radius * y,
      centre.z + radius * z
    )
  }
}

const finish = (
  mesh: Mesh,
  coats: readonly Coat[],
  follow: (way: Way) => void
): Line => {
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  const all = mesh.geometry.index?.count ?? 0
  let last: Way | undefined
  return {
    ...makePiece(new Group().add(mesh), coats),
    follow: (way) => {
      if (way === last) return
      last = way
      follow(way)
    },
    draw: (amount) => {
      mesh.geometry.setDrawRange(0, 6 * Math.round((clamp(amount) * all) / 6))
      mesh.visible = amount > 0.001
    },
  }
}

/** one round thing: thread, cable, jacket */
export const makeCord = (
  way: Way,
  radius: number,
  coat: Coat,
  around = 12
): Line => {
  const shape = tube(way.length, around)
  const follow = (next: Way): void => {
    const frames = across(next)
    next.forEach((point, i) => {
      const frame = frames[i]
      if (frame) ring(shape, i * around, around, point, frame, radius)
    })
    for (const name of ['position', 'normal'])
      shape.getAttribute(name).needsUpdate = true
  }
  follow(way)
  return finish(new Mesh(shape, coat.material), [coat], follow)
}

/** several threads in one, sewn one after the other */
export const makeSeam = (ways: readonly Way[], coat: Coat): Line => {
  const [radius, around] = [0.24, 7]
  const shape = new BufferGeometry()
  const single = ways.map((way) => tube(way.length, around))
  const points = ways.reduce((sum, way) => sum + way.length * around, 0)
  for (const name of ['position', 'normal'])
    shape.setAttribute(
      name,
      new BufferAttribute(new Float32Array(3 * points), 3)
    )
  const faces: number[] = []
  let first = 0
  ways.forEach((way, n) => {
    const frames = across(way)
    way.forEach((point, i) => {
      const frame = frames[i]
      if (frame) ring(shape, first + i * around, around, point, frame, radius)
    })
    for (const corner of single[n]?.index?.array ?? [])
      faces.push(corner + first)
    first += way.length * around
  })
  shape.setIndex(faces)
  return finish(new Mesh(shape, coat.material), [coat], () => undefined)
}

const WIRE = { radius: 0.31, out: 0.445, turn: 46, around: 7 }

/** Four thin wires, twisted a little. At their end they lie side by side in the direction `side`, as the plug wants them */
export const makeBundle = (
  way: Way,
  side: Vector3,
  looks: readonly (keyof typeof LOOKS)[]
): Line => {
  const { radius, out, turn, around } = WIRE
  const shape = tube(way.length, around, looks.length)
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    vertexColors: true,
  })
  const white = new Color(0xffffff)
  const colours = new BufferAttribute(
    new Float32Array(3 * looks.length * way.length * around),
    3
  )
  shape.setAttribute('color', colours)
  const paint = (dark: boolean): void => {
    looks.forEach((name, wire) => {
      const look = LOOKS[name]
      const colour = new Color(
        dark && 'night' in look ? look.night : look.color
      )
      for (let i = 0; i < way.length * around; i++)
        colours.setXYZ(
          wire * way.length * around + i,
          colour.r,
          colour.g,
          colour.b
        )
    })
    colours.needsUpdate = true
  }
  paint(false)
  const centre = new Vector3()
  const follow = (next: Way): void => {
    const frames = across(next)
    const s = lengths(next)
    const end = s.at(-1) ?? 0
    next.forEach((point, i) => {
      const frame = frames[i]
      if (!frame) return
      const flat = smooth(((s[i] ?? 0) - end + 7) / 4.5)
      for (let wire = 0; wire < looks.length; wire++) {
        const angle = 2 * Math.PI * ((s[i] ?? 0) / turn + wire / 4 + 0.125)
        centre
          .copy(point)
          .addScaledVector(frame[0], out * Math.cos(angle) * (1 - flat))
          .addScaledVector(frame[1], out * Math.sin(angle) * (1 - flat))
          .addScaledVector(side, (wire - 1.5) * flat)
        ring(
          shape,
          (wire * next.length + i) * around,
          around,
          centre,
          frame,
          radius
        )
      }
    })
    for (const name of ['position', 'normal'])
      shape.getAttribute(name).needsUpdate = true
  }
  follow(way)
  const line = finish(
    new Mesh(shape, material),
    [{ material, day: white, night: white, opacity: 1 }],
    follow
  )
  return { ...line, night: paint }
}

export interface Loom extends Piece {
  readonly inner: Group
  /** one line for every wire */
  readonly follow: (ways: readonly Way[]) => void
}

/** Thin wires that go their own ways. The first `bare` points of each are stripped: thin and tinned */
export const makeLoom = (
  looks: readonly (keyof typeof LOOKS)[],
  count: number,
  bare: number
): Loom => {
  const { radius, around } = WIRE
  // one more ring where the insulation begins
  const rings = count + 1
  const shape = tube(rings, around, looks.length)
  const colours = new BufferAttribute(
    new Float32Array(3 * looks.length * rings * around),
    3
  )
  shape.setAttribute('color', colours)
  const material = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.5,
    vertexColors: true,
  })
  const [white, tin] = [new Color(0xffffff), new Color(LOOKS.tin.color)]
  const paint = (dark: boolean): void => {
    looks.forEach((name, wire) => {
      const look = LOOKS[name]
      const own = new Color(dark && 'night' in look ? look.night : look.color)
      for (let i = 0; i < rings * around; i++) {
        const colour = i < bare * around ? tin : own
        const place = wire * rings * around + i
        colours.setXYZ(place, colour.r, colour.g, colour.b)
      }
    })
    colours.needsUpdate = true
  }
  paint(false)
  const mesh = new Mesh(shape, material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  const inner = new Group().add(mesh)
  return {
    ...makePiece(new Group().add(inner), [
      { material, day: white, night: white, opacity: 1 },
    ]),
    inner,
    night: paint,
    follow: (ways) => {
      ways.forEach((way, wire) => {
        const frames = across(way)
        for (let i = 0; i < rings; i++) {
          const k = i < bare ? i : i - 1
          const [point, frame] = [way[k], frames[k]]
          if (point && frame)
            ring(
              shape,
              (wire * rings + i) * around,
              around,
              point,
              frame,
              i < bare ? 0.18 : radius
            )
        }
      })
      for (const name of ['position', 'normal'])
        shape.getAttribute(name).needsUpdate = true
    },
  }
}
