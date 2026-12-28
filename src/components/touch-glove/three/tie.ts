import { BufferAttribute, BufferGeometry, Group, Mesh, Vector3 } from 'three'
import { type Coat, LOOKS, makePiece, type Piece, plain } from './coats'
import { mix, smooth, span } from './ease'
import { solid } from './pad'

/** Flat strips with sharp edges that bend: a cable tie, a piece of tape */

/** one place on a strip. across: half its width, out: half its thickness, both with their direction. across × out points along the strip */
export interface Rib {
  readonly at: Vector3
  readonly across: Vector3
  readonly out: Vector3
}
export interface Band {
  readonly mesh: Mesh
  readonly bend: (ribs: readonly Rib[]) => void
}
const CORNERS = [
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const

/** a strip that can bend at `count` places */
export const makeBand = (count: number, { material }: Coat): Band => {
  const faces: number[] = []
  for (let i = 0; i < count - 1; i++)
    for (let side = 0; side < 4; side++) {
      const a = 8 * i + 2 * side
      faces.push(a, a + 1, a + 8, a + 1, a + 9, a + 8)
    }
  const [first, last] = [8 * count, 8 * count + 4]
  faces.push(first, first + 2, first + 1, first, first + 3, first + 2)
  faces.push(last, last + 1, last + 2, last, last + 2, last + 3)
  const shape = new BufferGeometry().setIndex(faces)
  const [place, normal] = [0, 0].map(
    () => new BufferAttribute(new Float32Array(3 * (8 * count + 8)), 3)
  ) as [BufferAttribute, BufferAttribute]
  shape.setAttribute('position', place).setAttribute('normal', normal)
  const mesh = solid(new Mesh(shape, material))
  mesh.frustumCulled = false
  const flat = new Vector3()
  return {
    mesh,
    bend: (ribs) => {
      const all = ribs.map(({ at, across, out }) =>
        CORNERS.map(([a, o]) =>
          at.clone().addScaledVector(across, a).addScaledVector(out, o)
        )
      )
      let k = 0
      const put = ({ x, y, z }: Vector3): void => {
        place.setXYZ(k, x, y, z)
        normal.setXYZ(k++, flat.x, flat.y, flat.z)
      }
      all.forEach((corners, i) => {
        const { across, out } = ribs[i]!
        corners.forEach((corner, side) => {
          // sides: outward, one edge, inward, the other edge
          flat
            .copy(side % 2 ? across : out)
            .multiplyScalar(side === 0 || side === 3 ? 1 : -1)
            .normalize()
          put(corner)
          put(corners[(side + 1) % 4]!)
        })
      })
      for (const [end, sign] of [
        [0, -1],
        [ribs.length - 1, 1],
      ] as const) {
        const { across, out } = ribs[end]!
        flat.crossVectors(across, out).normalize().multiplyScalar(sign)
        for (const corner of all[end]!) put(corner)
      }
      place.needsUpdate = normal.needsUpdate = true
    },
  }
}

type Flat = readonly [number, number]
const v = (x: number, y: number, z: number): Vector3 => new Vector3(x, y, z)

/** a rectangle with round corners: half its length, half its width, radius of the corners, height */
type Ring = readonly [number, number, number, number]
const ARC = 5
const outline = ([a, b, r, z]: Ring): readonly {
  readonly at: Vector3
  readonly out: Vector3
}[] =>
  [0, 1, 2, 3].flatMap((corner) =>
    Array.from({ length: ARC }, (_, i) => {
      const angle = (Math.PI / 2) * (corner + i / (ARC - 1))
      const out = v(Math.cos(angle), Math.sin(angle), 0)
      const [x, y] = [
        corner % 3 ? r - a : a - r,
        corner < 2 ? b - r : r - b,
      ] as const
      return { at: v(x + r * out.x, y + r * out.y, z), out }
    })
  )
/** a skin from one ring to the next, with a sharp edge at every ring */
const skin = (rings: readonly Ring[]): BufferGeometry => {
  const [places, normals, faces]: [number[], number[], number[]] = [[], [], []]
  rings.slice(1).forEach((ring, k) => {
    const [low, high] = [outline(rings[k]!), outline(ring)]
    const [first, n] = [places.length / 3, low.length]
    low.forEach(({ at, out }, i) => {
      const next = high[i]!.at
      const normal = v(-out.y, out.x, 0).cross(next.clone().sub(at)).normalize()
      places.push(...at.toArray(), ...next.toArray())
      normals.push(...normal.toArray(), ...normal.toArray())
      const [a, b] = [first + 2 * i, first + 2 * ((i + 1) % n)]
      faces.push(a, b, a + 1, b, b + 1, a + 1)
    })
  })
  return new BufferGeometry()
    .setIndex(faces)
    .setAttribute('position', new BufferAttribute(new Float32Array(places), 3))
    .setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3))
}

/** when the tip of a tie has gone round, when it is tight and when its tail is cut off */
export const TIE = { round: 0.46, tight: 0.84, cut: 0.88 } as const
const RIBS = 110
const LOOSE = 0.1
/** height of the head above its place when the tip goes in */
const OPEN = 17

export interface Tie extends Piece {
  readonly inner: Group
  /** t: 0: it comes from above, 1: tight and cut off */
  readonly pull: (t: number) => void
}

/** A cable tie. The cable runs along z, the head comes to lie at +x. band: its width and thickness, head: its length across the cable, along it, and its height */
export const makeTie = (
  cable: number,
  [wide = 0, thick = 0]: readonly number[],
  [headAcross = 0, headAlong = 0, headHigh = 0]: readonly number[],
  coat: Coat
): Tie => {
  const r = cable + LOOSE + thick / 2
  const line = Array.from({ length: 48 }, (_, i): Flat => {
    const angle = (2 * Math.PI * i) / 48
    return [r * Math.cos(angle), r * Math.sin(angle)]
  })
  /** The way of the band from its head round the cable and back through the head, when the head is `high` above its place */
  const loop = (high: number): readonly Flat[] => {
    const end: Flat = [r + high + 0.02, 0]
    const top: Flat = [end[0] + headHigh, 0]
    // the sides that the head can see are not touched by the band
    const seen = line.map(([x, y], i) => {
      const [a, b] = line[(i + 1) % line.length]!
      return (a - x) * (end[1] - y) - (b - y) * (end[0] - x) < 0
    })
    const first = seen.findIndex(
      (s, i) => !s && seen[(i + line.length - 1) % line.length]
    )
    const count = seen.filter((s) => !s).length
    return [
      end,
      ...Array.from(
        { length: count + 1 },
        (_, i) => line[(first + i) % line.length]!
      ),
      end,
      top,
    ]
  }
  const longOf = (way: readonly Flat[]): number =>
    way.reduce((all, [x, y], i) => {
      const [a, b] = way[i - 1] ?? [x, y]
      return all + Math.hypot(x - a, y - b)
    }, 0)
  const long = longOf(loop(OPEN)) - 2

  const [band, tail] = [RIBS, 2].map((n) => makeBand(n, coat)) as [Band, Band]
  // the head: a small block with a slot through it. Drawn upright, z is its height
  const dark = plain(LOOKS.slot)
  const [a, b, edge] = [headAcross / 2, headAlong / 2, 0.4]
  const slot = [thick / 2 + 0.3, wide / 2 + 0.2, 0.15] as const
  const head = new Group().add(
    solid(
      new Mesh(
        skin([
          [...slot, 0],
          [a - edge, b - edge, 0.5, 0],
          [a, b, 0.8, edge],
          [a, b, 0.8, headHigh - edge],
          [a - edge, b - edge, 0.5, headHigh],
          [...slot, headHigh],
          [...slot, headHigh - 0.5],
        ]),
        coat.material
      )
    ),
    new Mesh(
      skin([
        [...slot, headHigh - 0.5],
        [0.01, 0.01, 0.01, headHigh - 0.5],
      ]),
      dark.material
    )
  )
  // its height is along x, its length across the cable along y, its width along z
  head.matrixAutoUpdate = false
  /** a straight piece along x */
  const bar = (
    [x, y]: Flat,
    [from, till]: Flat,
    across: number,
    high: number
  ): readonly Rib[] =>
    [from, till].map((by) => ({
      at: v(x + by, y, 0),
      across: v(0, 0, -across / 2),
      out: v(0, high / 2, 0),
    }))

  const inner = new Group().add(band.mesh, tail.mesh, head)
  let done = -1
  return {
    ...makePiece(new Group().add(inner), [coat, dark]),
    inner,
    pull: (t) => {
      if (t === done) return
      done = t
      const high = OPEN * (1 - smooth(span(t, TIE.round, TIE.tight)))
      const way = loop(high)
      const all = longOf(way)
      const [hx, hy] = way[0]!
      const [ax, ay] = way[1]!
      const far = Math.hypot(hx - ax, hy - ay) || 1
      // above the head's place the band comes in a straight line
      const up: Flat = high > 0.1 ? [(hx - ax) / far, (hy - ay) / far] : [1, 0]
      const tip = mix(-14, long, smooth(span(t, 0, TIE.round)))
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
      band.bend(
        spots.map(([x, y], i) => {
          const [a, b] = [spots[i - 1] ?? [x, y], spots[i + 1] ?? [x, y]]
          const turn = Math.atan2(b[1] - a[1], b[0] - a[0])
          return {
            at: v(x, y, 0),
            across: v(0, 0, -wide / 2),
            out: v(
              (-Math.sin(turn) * thick) / 2,
              (Math.cos(turn) * thick) / 2,
              0
            ),
          }
        })
      )
      const [x, y]: Flat =
        start < 0 ? [hx - up[0] * start, hy - up[1] * start] : [hx, hy]
      head.matrix
        .makeBasis(v(0, 1, 0), v(0, 0, 1), v(1, 0, 0))
        .setPosition(x, y, 0)
      head.matrixWorldNeedsUpdate = true
      // What has come through the head. Cut off, it goes away upward
      const over = Math.max(0, tip - all)
      const gone = smooth(span(t, TIE.cut, 1))
      const thin = 0.96 * (1 - gone)
      const low = headHigh + Math.min(over, 0.05) + 12 * gone
      tail.bend(
        bar(
          [hx, hy],
          [low, low + Math.max(over - 0.05, 0) * (1 - gone)],
          wide * thin,
          thick * thin
        )
      )
    },
  }
}

export interface Tape extends Piece {
  readonly inner: Group
  /** 0: flat, 1: its two sides are folded down */
  readonly fold: (amount: number) => void
}
/** a piece of tape over a block: along x as long as `long`, across it `wide`, with two sides that are folded down by `side` */
export const makeTape = (
  [long, wide, side]: readonly [number, number, number],
  coat: Coat
): Tape => {
  const thick = 0.14
  const band = makeBand(10, coat)
  const inner = new Group().add(band.mesh)
  return {
    ...makePiece(new Group().add(inner), [coat]),
    inner,
    fold: (amount) => {
      // half of its way from the middle to the edge: flat, a small bend, the side
      const bend = (amount * Math.PI) / 2
      const r = 0.25
      const half: { y: number; z: number; turn: number }[] = [
        { y: 0, z: 0, turn: 0 },
      ]
      const go = (step: number, turn: number): void => {
        const { y, z } = half.at(-1)!
        half.push({
          y: y + step * Math.cos(turn),
          z: z - step * Math.sin(turn),
          turn,
        })
      }
      go(wide / 2 - r / 2, 0)
      go(r * 0.8, bend / 2)
      go(0.05, bend)
      go(side, bend)
      const ribs = [
        ...half
          .map((one) => ({ ...one, y: -one.y, turn: -one.turn }))
          .reverse(),
        ...half,
      ]
      band.bend(
        ribs.map(({ y, z, turn }) => ({
          at: v(0, y, z),
          across: v(-long / 2, 0, 0),
          out: v(0, Math.sin(turn), Math.cos(turn)).multiplyScalar(thick / 2),
        }))
      )
    },
  }
}
