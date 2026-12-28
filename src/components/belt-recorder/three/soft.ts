import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineSegments,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three'
import {
  clamp,
  mix,
  smooth,
  span,
} from '../../fisheye-head-recorder/three/ease'
import type { Strap, Way } from './shape'

/** Parts that bend. They are made here, go into the kit like the drawn ones, and can be laid anew at any time.
 *  Like those they have their colour in their corners, and thin lines on sharp edges */

/** corners that are written anew whenever the part moves */
interface Pen {
  readonly to: (x: number, y: number, z: number) => void
  readonly out: (x: number, y: number, z: number) => void
  readonly end: () => void
}
/** begins at the first corner */
const pen = (shape: BufferGeometry): Pen => {
  const at = shape.getAttribute('position') as BufferAttribute
  const normal = shape.getAttribute('normal') as BufferAttribute | undefined
  let [i, k] = [0, 0]
  return {
    to: (x, y, z) => void at.setXYZ(i++, x, y, z),
    out: (x, y, z) => void normal?.setXYZ(k++, x, y, z),
    end: () => {
      at.needsUpdate = true
      if (normal) normal.needsUpdate = true
    },
  }
}

const shapeOf = (
  corners: number,
  index: readonly number[],
  color: string,
  faces: boolean
): BufferGeometry => {
  const shape = new BufferGeometry()
  const list = (): BufferAttribute =>
    new BufferAttribute(new Float32Array(3 * corners), 3)
  shape.setAttribute('position', list())
  if (faces) shape.setAttribute('normal', list())
  const own = new Color(color)
  const colors = list()
  for (let i = 0; i < corners; i++) colors.setXYZ(i, own.r, own.g, own.b)
  shape.setAttribute('color', colors)
  shape.setIndex([...index])
  return shape
}
const faces = (
  corners: number,
  index: readonly number[],
  color: string,
  [roughness, metalness]: readonly [number, number]
): Mesh<BufferGeometry, MeshStandardMaterial> => {
  const mesh = new Mesh(
    shapeOf(corners, index, color, true),
    new MeshStandardMaterial({ roughness, metalness })
  )
  mesh.frustumCulled = false
  return mesh
}
const edges = (
  corners: number,
  index: readonly number[],
  color: string
): LineSegments<BufferGeometry> => {
  const lines = new LineSegments(shapeOf(corners, index, color, false))
  lines.frustumCulled = false
  return lines
}
const named = (name: string, ...parts: readonly Object3D[]): Object3D => {
  const node = new Group().add(...parts)
  node.name = name
  return node
}

// ---------------------------------------------------------------- cables and wires
/** one round piece: how many places along it, how many corners round it */
export interface Core {
  readonly count: number
  readonly around: number
  readonly color: string
  readonly metal?: boolean
}
export interface Cord {
  readonly node: Object3D
  /** size: its diameter at a point */
  readonly lay: (
    piece: number,
    way: Way,
    size: number | ((at: Vector3) => number)
  ) => void
}

/** a cable or wire of one or more round pieces */
export const makeCord = (name: string, cores: readonly Core[]): Cord => {
  const meshes = cores.map(({ count, around, color, metal }) => {
    const index: number[] = []
    for (let i = 0; i < count - 1; i++)
      for (let k = 0; k < around; k++) {
        const [a, b] = [i * around + k, i * around + ((k + 1) % around)]
        index.push(a, b, a + around, b, b + around, a + around)
      }
    // both ends are cut straight off
    for (const [first, turned] of [
      [count * around, true],
      [(count + 1) * around, false],
    ] as const)
      for (let k = 1; k < around - 1; k++)
        index.push(
          first,
          first + (turned ? k + 1 : k),
          first + (turned ? k : k + 1)
        )
    return faces(
      (count + 2) * around,
      index,
      color,
      metal ? [0.45, 0.9] : [0.6, 0]
    )
  })
  return {
    node: named(name, ...meshes),
    lay: (piece, way, size) => {
      const { count, around } = cores[piece]!
      if (way.length !== count)
        throw new Error(`${name}: ${way.length} points in place of ${count}`)
      const { to, out, end } = pen(meshes[piece]!.geometry)
      const ahead = way.map((point, i) =>
        (way[i + 1] ?? point)
          .clone()
          .sub(way[i - 1] ?? point)
          .normalize()
      )
      let u = new Vector3(0, 0, 1)
      if (Math.abs(u.dot(ahead[0]!)) > 0.9) u = new Vector3(1, 0, 0)
      const rings = way.map((point, i) => {
        const along = ahead[i]!
        u = u.clone().addScaledVector(along, -u.dot(along)).normalize()
        const v = along.clone().cross(u)
        const r = (typeof size === 'number' ? size : size(point)) / 2
        return Array.from({ length: around }, (_, k) => {
          const angle = (2 * Math.PI * k) / around
          const side = u
            .clone()
            .multiplyScalar(Math.cos(angle))
            .addScaledVector(v, Math.sin(angle))
          return { side, at: point.clone().addScaledVector(side, r) }
        })
      })
      for (const ring of rings)
        for (const { side, at } of ring) {
          to(at.x, at.y, at.z)
          out(side.x, side.y, side.z)
        }
      for (const [ring, along, sign] of [
        [rings[0]!, ahead[0]!, -1],
        [rings.at(-1)!, ahead.at(-1)!, 1],
      ] as const)
        for (const { at } of ring) {
          to(at.x, at.y, at.z)
          out(sign * along.x, sign * along.y, sign * along.z)
        }
      end()
    },
  }
}

// ---------------------------------------------------------------- flat strips
/** Corners of a flat strip with sharp edges: 8 at every place, and 4 at each end. across x out has to point along the strip */
const strip = (count: number): readonly number[] => {
  const index: number[] = []
  for (let i = 0; i < count - 1; i++)
    for (let side = 0; side < 4; side++) {
      const a = 8 * i + 2 * side
      index.push(a, a + 1, a + 8, a + 1, a + 9, a + 8)
    }
  const [first, last] = [8 * count, 8 * count + 4]
  index.push(first, first + 2, first + 1, first, first + 3, first + 2)
  index.push(last, last + 1, last + 2, last, last + 2, last + 3)
  return index
}
const stripEdges = (count: number): readonly number[] => {
  const index: number[] = []
  for (let i = 0; i < count - 1; i++)
    for (let k = 0; k < 4; k++) index.push(4 * i + k, 4 * i + 4 + k)
  for (const end of [0, 4 * (count - 1)])
    for (let k = 0; k < 4; k++) index.push(end + k, end + ((k + 1) % 4))
  return index
}
/** One place on a strip. across: half its width, out: half its thickness, both with their direction */
interface Rib {
  readonly at: Vector3
  readonly across: Vector3
  readonly out: Vector3
}
const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const

/** a flat strip with sharp edges, in one colour */
const makeStrip = (
  count: number,
  color: string,
  look: readonly [number, number]
) => {
  const skin = faces(8 * count + 8, strip(count), color, look)
  const lines = edges(4 * count, stripEdges(count), color)
  return {
    parts: [skin, lines] as const,
    draw: (ribs: readonly Rib[]): void => {
      const [face, line] = [pen(skin.geometry), pen(lines.geometry)]
      const all = ribs.map(({ at, across, out }) =>
        CORNERS.map(([a, o]) =>
          at.clone().addScaledVector(across, a).addScaledVector(out, o)
        )
      )
      const flat = new Vector3()
      all.forEach((corners, i) => {
        const { across, out } = ribs[i]!
        corners.forEach((corner, side) => {
          // sides: outward, one edge, inward, the other edge
          flat
            .copy(side % 2 ? across : out)
            .multiplyScalar(side === 0 || side === 3 ? 1 : -1)
            .normalize()
          for (const p of [corner, corners[(side + 1) % 4]!]) {
            face.to(p.x, p.y, p.z)
            face.out(flat.x, flat.y, flat.z)
          }
          line.to(corner.x, corner.y, corner.z)
        })
      })
      for (const [end, sign] of [
        [0, -1],
        [ribs.length - 1, 1],
      ] as const) {
        const { across, out } = ribs[end]!
        flat.crossVectors(across, out).normalize().multiplyScalar(sign)
        for (const p of all[end]!) {
          face.to(p.x, p.y, p.z)
          face.out(flat.x, flat.y, flat.z)
        }
      }
      face.end()
      line.end()
    },
  }
}

export interface StrapPart {
  readonly node: Object3D
  /** only the piece between two distances from the middle of the recorder box is there */
  readonly lay: (strap: Strap, from: number, to: number) => void
}
/** a strap that stands on its edge. count: places at which it bends */
export const makeStrap = (
  name: string,
  count: number,
  [wide = 0, thick = 0]: readonly number[],
  z: number,
  color: string
): StrapPart => {
  const { parts, draw } = makeStrip(count, color, [0.82, 0])
  const across = new Vector3(0, 0, -wide / 2)
  return {
    node: named(name, ...parts),
    lay: (strap, from, to) => {
      if (strap.knots.length !== count)
        throw new Error(`${name}: ${strap.knots.length} places, not ${count}`)
      draw(
        strap.knots.map((s) => {
          const { x, y, head } = strap.at(clamp(s, from, to))
          const angle = (head * Math.PI) / 180
          return {
            at: new Vector3(x, y, z),
            across,
            out: new Vector3(
              (-Math.sin(angle) * thick) / 2,
              (Math.cos(angle) * thick) / 2,
              0
            ),
          }
        })
      )
    },
  }
}

// ---------------------------------------------------------------- cable ties
type Flat = readonly [number, number]
/** what a tie goes round: the middle of its band when it is tight, counter-clockwise, and where its head sits then */
interface Round {
  readonly line: readonly Flat[]
  readonly head: Flat
  /** height of the head above its place when the tip goes in */
  readonly open: number
}
const TIE = { wide: 2.5, thick: 1.1, room: 0.1 } as const
/** length along x, thickness, width */
const HEAD = [3.4, 4.5, 4.5] as const

const roundCable = (size: number): Round => {
  const r = size / 2 + TIE.room + TIE.thick / 2
  const line = Array.from({ length: 48 }, (_, i): Flat => {
    const angle = (2 * Math.PI * i) / 48
    return [r * Math.cos(angle), r * Math.sin(angle)]
  })
  return { line, head: [r, 0], open: 17 }
}
const roundStrap = ([wide = 0, thick = 0]: readonly number[]): Round => {
  const edge = TIE.room / 2 + TIE.thick / 2
  const [x, y] = [thick / 2 + edge, wide / 2 + edge]
  const r = 1
  const line = (
    [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ] as const
  ).flatMap(([a, b], corner) =>
    Array.from({ length: 7 }, (_, i): Flat => {
      const angle = ((90 * corner + 15 * i) * Math.PI) / 180
      return [
        a * (x - r) + r * Math.cos(angle),
        b * (y - r) + r * Math.sin(angle),
      ]
    })
  )
  return { line, head: [x, 4], open: 21 }
}

/** The way of a band from its head round the cable and back to the head, when the head is `high` above its place */
const loop = ({ line, head }: Round, high: number): readonly Flat[] => {
  const end: Flat = [head[0] + high + 0.02, head[1]]
  const n = line.length
  // the sides that the head can see are not touched by the band
  const seen = line.map(([x, y], i) => {
    const [u, v] = line[(i + 1) % n]!
    return (u - x) * (end[1] - y) - (v - y) * (end[0] - x) < 0
  })
  const first = seen.findIndex((s, i) => !s && seen[(i + n - 1) % n])
  const count = seen.filter((s) => !s).length
  return [
    end,
    ...Array.from({ length: count + 1 }, (_, i) => line[(first + i) % n]!),
    end,
  ]
}
const longOf = (way: readonly Flat[]): number =>
  way.reduce((all, [x, y], i) => {
    const [a, b] = way[i - 1] ?? [x, y]
    return all + Math.hypot(x - a, y - b)
  }, 0)

const RIBS = 110
/** moments of a tie: its tip has gone round, it is tight, its tail is cut off */
const TIME = { round: 0.46, tight: 0.84, cut: 0.88 } as const

export interface Tie {
  readonly node: Object3D
  /** t: 0: it comes from above, 1: tight and cut off */
  readonly lay: (t: number) => void
}
/** A cable tie. The cable runs along z, the head comes to lie at +x. round: size of the cable, or width and thickness of the strap */
export const makeTie = (
  name: string,
  round: number | readonly number[],
  color: string
): Tie => {
  const core = typeof round === 'number' ? roundCable(round) : roundStrap(round)
  const long = longOf(loop(core, core.open)) - 2
  const look = [0.5, 0] as const
  const band = makeStrip(RIBS, color, look)
  const tail = makeStrip(2, color, look)
  const head = makeStrip(2, color, look)
  /** a straight piece along x */
  const bar = (
    [x, y]: Flat,
    from: number,
    to: number,
    wide: number,
    thick: number
  ): readonly Rib[] =>
    [from, to].map((by) => ({
      at: new Vector3(x + by, y, 0),
      across: new Vector3(0, 0, -wide / 2),
      out: new Vector3(0, thick / 2, 0),
    }))

  return {
    node: named(name, ...band.parts, ...tail.parts, ...head.parts),
    lay: (t) => {
      const high = core.open * (1 - smooth(span(t, TIME.round, TIME.tight)))
      const way = loop(core, high)
      const all = longOf(way)
      const [hx, hy] = way[0]!
      const [ax, ay] = way[1]!
      const far = Math.hypot(hx - ax, hy - ay) || 1
      // above the head's place the band comes in a straight line
      const up: Flat = high > 0.1 ? [(hx - ax) / far, (hy - ay) / far] : [1, 0]
      const tip = mix(-14, long, smooth(span(t, 0, TIME.round)))
      const start = tip - long
      const end = Math.min(tip, all)
      const spots: Flat[] = []
      let [k, before] = [1, 0]
      for (let i = 0; i < RIBS; i++) {
        const s = mix(start, end, i / (RIBS - 1))
        if (s <= 0) {
          spots.push([hx - up[0] * s, hy - up[1] * s])
          continue
        }
        for (;;) {
          const [a, b] = [way[k - 1]!, way[k]!]
          const own = Math.hypot(b[0] - a[0], b[1] - a[1])
          if (s <= before + own || k === way.length - 1) {
            const u = own ? (s - before) / own : 0
            spots.push([mix(a[0], b[0], u), mix(a[1], b[1], u)])
            break
          }
          before += own
          k++
        }
      }
      band.draw(
        spots.map(([x, y], i) => {
          const [a, b] = [spots[i - 1] ?? [x, y], spots[i + 1] ?? [x, y]]
          const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
          return {
            at: new Vector3(x, y, 0),
            across: new Vector3(0, 0, -TIE.wide / 2),
            out: new Vector3(
              (-Math.sin(turn) * TIE.thick) / 2,
              (Math.cos(turn) * TIE.thick) / 2,
              0
            ),
          }
        })
      )
      const [headLong, headThick, headWide] = HEAD
      const top: Flat =
        start < 0 ? [hx - up[0] * start, hy - up[1] * start] : [hx, hy]
      head.draw(bar(top, -0.05, headLong - 0.05, headWide, headThick))
      // What has come through the head. Cut off, it goes away upward
      const over = Math.max(0, tip - all)
      const gone = smooth(span(t, TIME.cut, 1))
      const thin = 0.96 * (1 - gone)
      const low = Math.min(over, 1) + 12 * gone
      tail.draw(
        bar(
          [hx, hy],
          low,
          low + Math.max(over - 1, 0) * (1 - gone),
          TIE.wide * thin,
          TIE.thick * thin
        )
      )
    },
  }
}
