import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three'
import { mix, smooth } from './ease'
import type { Page } from './paint'
import { type Look, makeLook } from './parts'

/** Cables. They are the only parts that bend, so they are not in the model file but made here, as tubes along a line. Millimetres */

/** points along the middle of a cable, close enough together to join them with straight pieces */
export type Way = readonly Vector3[]

/** one ring of a tube: how far along it, its radius and colour */
interface Ring {
  readonly s: number
  readonly r: number
  readonly colour: Color
  /** the flat end: -1 at the beginning, 1 at the end */
  readonly end?: -1 | 1
  /** braided: every second corner is a little lighter */
  readonly braid?: boolean
}

export interface Rope {
  readonly group: Group
  readonly look: Look
  /** length for which it was made */
  readonly long: number
  /** lays it along a line. up: which way its first corner looks */
  readonly lay: (way: Way, up?: Vector3) => void
  /** some points on its middle: x, y, z, x, ... */
  readonly points: () => readonly number[]
}

/** a smooth line through some points */
export const curve = (points: Way, step = 1.5): Way => {
  const line = new CatmullRomCurve3([...points], false, 'centripetal')
  return line.getSpacedPoints(Math.max(4, Math.ceil(line.getLength() / step)))
}

/** length of a line up to each of its points */
export const lengths = (way: Way): readonly number[] => {
  let all = 0
  return way.map((point, i) => (all += i ? point.distanceTo(way[i - 1]) : 0))
}

/** the point at the length s */
export const pointAt = (
  way: Way,
  far: readonly number[],
  s: number,
  out = new Vector3()
): Vector3 => {
  let i = 1
  while (i < way.length - 1 && far[i] < s) i++
  const [a, b] = [far[i - 1], far[i]]
  return out.lerpVectors(way[i - 1], way[i], b > a ? (s - a) / (b - a) : 0)
}

/** the same line with n pieces of one length */
export const resample = (way: Way, n: number): Vector3[] => {
  const far = lengths(way)
  const all = far.at(-1) ?? 1
  return Array.from({ length: n + 1 }, (_, i) =>
    pointAt(way, far, (all * i) / n)
  )
}

/** the piece of a line between two lengths */
export const piece = (way: Way, from: number, to: number): Way => {
  const far = lengths(way)
  return [
    pointAt(way, far, from),
    ...way.filter((_, i) => far[i] > from + 0.01 && far[i] < to - 0.01),
    pointAt(way, far, to),
  ]
}

/** direction of a line at its beginning or its end, always along the line */
export const heading = (way: Way, end: 'start' | 'end'): Vector3 => {
  const [a, b] =
    end === 'start' ? [way[0], way[1]] : [way[way.length - 2], way.at(-1)!]
  return b.clone().sub(a).normalize()
}

/** the longest of a growing measure that is still allowed */
const solve = (
  low: number,
  high: number,
  fits: (value: number) => boolean
): number => {
  let [a, b] = [low, high]
  for (let i = 0; i < 22; i++) {
    const middle = (a + b) / 2
    if (fits(middle)) a = middle
    else b = middle
  }
  return a
}

/** A free piece of cable between two ends. It leaves both in the given directions and is as long as it is: what is too much hangs out in a soft bow */
export const span = (
  from: Vector3,
  out: Vector3,
  to: Vector3,
  into: Vector3,
  long: number,
  steps = Math.max(24, Math.ceil(long / 0.8)),
  /** how far it goes in its first direction. Thin wires bend at once: less than 1 */
  firm = 1
): Way => {
  const chord = to.clone().sub(from)
  const apart = chord.length()
  chord.normalize()
  const flat = (way: Vector3): Vector3 =>
    way.addScaledVector(chord, -way.dot(chord))
  const side = flat(out.clone().sub(into))
  if (side.length() < 0.25) flat(side.set(-1, 0, 0))
  if (side.length() < 0.25) flat(side.set(0, -1, 0))
  side.normalize()
  const at = (stretch: number, bow: number): Way =>
    Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps
      const [t2, t3] = [t * t, t * t * t]
      return new Vector3()
        .addScaledVector(from, 2 * t3 - 3 * t2 + 1)
        .addScaledVector(out, firm * stretch * (t3 - 2 * t2 + t))
        .addScaledVector(to, 3 * t2 - 2 * t3)
        .addScaledVector(into, stretch * (t3 - t2))
        .addScaledVector(side, bow * Math.sin(Math.PI * t) ** 2)
    })
  const fits = (stretch: number, bow: number): boolean =>
    (lengths(at(stretch, bow)).at(-1) ?? 0) < long
  const usual = Math.max(apart, long * 0.6)
  return fits(usual, 0)
    ? at(
        usual,
        solve(0, long, (bow) => fits(usual, bow))
      )
    : at(
        solve(long * 0.04, usual, (stretch) => fits(stretch, 0)),
        0
      )
}

/** A drawn piece of cable whose two ends have been moved. As long as they stay together it keeps its drawn shape, further apart it hangs freely between them.
 *  long: how long it really is, when more of it is folded away in the drawing */
export const moved = (
  way: Way,
  start: Matrix4,
  end: Matrix4,
  long = lengths(way).at(-1) ?? 1,
  firm = 1
): Way => {
  const n = way.length - 1
  const far = lengths(way)
  const drawn = far.at(-1) ?? 1
  const last = way[n].clone().applyMatrix4(end)
  const apart = last.distanceTo(way[n].clone().applyMatrix4(start))
  const held = way.map((point, i) =>
    point
      .clone()
      .applyMatrix4(start)
      .lerp(point.clone().applyMatrix4(end), smooth(far[i] / drawn))
  )
  const hangs = smooth(apart / 12)
  if (hangs < 0.001) return held
  const free = span(
    way[0].clone().applyMatrix4(start),
    heading(way, 'start').transformDirection(start),
    last,
    heading(way, 'end').transformDirection(end),
    mix(drawn, long, hangs),
    n,
    firm
  )
  return held.map((point, i) => point.lerp(free[i], hangs))
}
/** A cable that lies fast at its end, and only the first piece of it goes with something that is moved a little */
export const lifted = (
  way: Way,
  start: Matrix4,
  end: Matrix4,
  within: number
): Way => {
  const far = lengths(way)
  const long = Math.min(within, far.at(-1) ?? 1)
  return way.map((point, i) =>
    point
      .clone()
      .applyMatrix4(start)
      .lerp(point.clone().applyMatrix4(end), smooth(far[i] / long))
  )
}

const alike = (a: Way, b: Way): boolean =>
  a === b ||
  (a.length === b.length &&
    a.every((point, i) => point.distanceToSquared(b[i]) < 1e-6))

const plain = (
  long: number,
  r: number,
  colour: Color,
  step: number
): Ring[] => {
  const n = Math.max(2, Math.ceil(long / step))
  return Array.from({ length: n + 1 }, (_, i) => ({
    s: (long * i) / n,
    r,
    colour,
  }))
}
const closed = (rings: readonly Ring[]): Ring[] => {
  const [first, last] = [rings[0], rings[rings.length - 1]]
  return [
    { ...first, r: 0, end: -1, braid: false },
    { ...first, end: -1, braid: false },
    ...rings,
    { ...last, end: 1, braid: false },
    { ...last, r: 0, end: 1, braid: false },
  ]
}

const makeRope = (
  page: Page,
  rings: readonly Ring[],
  sides: number,
  rough: number
): Rope => {
  const group = new Group()
  const { look, keep } = makeLook(group, page)
  const row = sides + 1
  const place = new BufferAttribute(new Float32Array(rings.length * row * 3), 3)
  const normal = new BufferAttribute(
    new Float32Array(rings.length * row * 3),
    3
  )
  const colour = new BufferAttribute(
    new Float32Array(rings.length * row * 3),
    3
  )
  const faces: number[] = []
  rings.forEach((ring, i) => {
    for (let k = 0; k < row; k++) {
      const shade = ring.braid ? ((i + k) % 2 ? 1.9 : 0.62) : 1
      colour.setXYZ(
        i * row + k,
        ring.colour.r * shade,
        ring.colour.g * shade,
        ring.colour.b * shade
      )
      if (!i || k === sides) continue
      const [a, b] = [(i - 1) * row + k, i * row + k]
      faces.push(a, a + 1, b, b, a + 1, b + 1)
    }
  })
  const shape = new BufferGeometry()
  shape.setAttribute('position', place)
  shape.setAttribute('normal', normal)
  shape.setAttribute('color', colour)
  shape.setIndex(faces)
  const mesh = new Mesh(
    shape,
    keep(new MeshStandardMaterial({ roughness: rough, vertexColors: true }))
  )
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  group.add(mesh)
  const long = rings[rings.length - 1].s
  let middle: readonly number[] = []
  let last: Way = []

  return {
    group,
    look,
    long,
    points: () => middle,
    lay: (way, up) => {
      if (alike(way, last)) return
      last = way
      const far = lengths(way)
      const stretch = (far.at(-1) ?? 1) / long
      const [before, here, after] = [
        new Vector3(),
        new Vector3(),
        new Vector3(),
      ]
      const [ahead, n, b] = [new Vector3(), new Vector3(), new Vector3()]
      const list: number[] = []
      rings.forEach((ring, i) => {
        const s = ring.s * stretch
        pointAt(way, far, s, here)
        pointAt(way, far, Math.max(0, s - 0.35), before)
        pointAt(way, far, Math.min(far.at(-1) ?? 0, s + 0.35), after)
        ahead.subVectors(after, before).normalize()
        if (!i) {
          n.copy(up ?? new Vector3(0, 1, 0))
          if (Math.abs(n.dot(ahead)) > 0.95) n.set(ahead.y, ahead.z, ahead.x)
        }
        n.addScaledVector(ahead, -n.dot(ahead)).normalize()
        b.crossVectors(ahead, n)
        for (let k = 0; k < row; k++) {
          const angle = (2 * Math.PI * k) / sides
          const [c, d] = [Math.cos(angle), Math.sin(angle)]
          const at = i * row + k
          const [x, y, z] = [
            n.x * c + b.x * d,
            n.y * c + b.y * d,
            n.z * c + b.z * d,
          ]
          place.setXYZ(
            at,
            here.x + x * ring.r,
            here.y + y * ring.r,
            here.z + z * ring.r
          )
          if (ring.end)
            normal.setXYZ(
              at,
              ahead.x * ring.end,
              ahead.y * ring.end,
              ahead.z * ring.end
            )
          else normal.setXYZ(at, x, y, z)
        }
        if (i % 6 === 0 || i === rings.length - 1)
          list.push(here.x, here.y, here.z)
      })
      place.needsUpdate = normal.needsUpdate = true
      middle = list
    },
  }
}

/** a round cable of one colour */
export const makeCable = (
  page: Page,
  long: number,
  r: number,
  colour: string,
  step = 1.6
): Rope =>
  makeRope(
    page,
    closed(plain(long, r, new Color(colour), step)),
    r > 1 ? 14 : 8,
    r > 1 ? 0.5 : 0.42
  )

const SLEEVE = new Color('#26282b')
const SHRINK = new Color('#141517')
/** A braided sleeve over four wires. It begins with a short piece of heat-shrink tube, half on the wires and half on the braid, and ends open: there the braid stands a little apart */
export const makeSleeve = (page: Page, long: number): Rope => {
  const tube = 10
  const open = 5
  const shrink = plain(tube, 1.8, SHRINK, 0.8).map((ring) => ({
    ...ring,
    r: mix(1.25, ring.r, smooth((ring.s - tube / 2 + 1.6) / 1.6)),
  }))
  const braid = plain(long - tube, 1.55, SLEEVE, 1.05).map((ring) => ({
    ...ring,
    s: ring.s + tube,
    r: ring.r + 0.4 * smooth((ring.s - (long - tube - open)) / open),
    braid: true,
  }))
  return makeRope(page, closed([...shrink, ...braid]), 12, 0.88)
}

/** Four loose wires that keep together, from where they leave the finger to the sleeve that holds them. starts: where each of them begins, beside the first point of the way */
export const bundle = (way: Way, starts: Way): readonly Way[] => {
  const far = lengths(way)
  const long = far.at(-1) ?? 1
  // the offsets are carried along without turning about the cable
  const turns: Quaternion[] = [new Quaternion()]
  for (let i = 1; i < way.length - 1; i++)
    turns.push(
      new Quaternion()
        .setFromUnitVectors(
          way[i]
            .clone()
            .sub(way[i - 1])
            .normalize(),
          way[i + 1].clone().sub(way[i]).normalize()
        )
        .multiply(turns[i - 1])
    )
  turns.push(turns[turns.length - 1])
  const ahead = heading(way, 'start')
  return starts.map((start, k) => {
    const off = start.clone().sub(way[0])
    off.addScaledVector(ahead, -off.dot(ahead))
    return way.map((point, i) => {
      const t = far[i] / long
      const loose =
        1 +
        (0.04 + 0.04 * k) * Math.min(1, long / 16) * Math.sin(Math.PI * t) ** 2
      return point
        .clone()
        .add(off.clone().multiplyScalar(loose).applyQuaternion(turns[i]))
    })
  })
}
