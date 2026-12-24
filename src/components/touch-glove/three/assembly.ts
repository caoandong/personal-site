import { Quaternion, Vector3 } from 'three'
import { makeCasting, mouldPoints, RULER } from './cast'
import { clamp, ease, settle, smooth, span } from './ease'
import { BOARD_PIECES, ownerOf, SHELLS, type Kit } from './kit'
import { drawingOf, FLAT, isPalm, STRIPS, type StripName } from './sheet'
import { view, type Stage, type Triple } from './stage'
import {
  cloudOf,
  GONE,
  HERE,
  perform,
  stripCloud,
  type Put,
  type Scene,
  type Story,
} from './story'
import { DONE, type StripState } from './strip'

const vector = (v: readonly number[], from = 0): Vector3 =>
  new Vector3(v[from] ?? 0, v[from + 1] ?? 0, v[from + 2] ?? 0)
const triple = (v: Vector3): Triple => [v.x, v.y, v.z]
const along = (v: Vector3, amount: number): Vector3 =>
  v.clone().multiplyScalar(amount)
const Z = new Vector3(0, 0, 1)

/** outwards from the hand, for everything that belongs to a strip */
const OUT = Object.fromEntries(
  STRIPS.map((name) => [name, vector(drawingOf(name).out)])
) as Readonly<Record<StripName, Vector3>>

const stripOf = (name: string): StripName | undefined =>
  STRIPS.find((strip) => name.endsWith(`_${strip}`))
const isBoard = (name: string): boolean =>
  (BOARD_PIECES as readonly string[]).includes(name)
const isShell = (name: string): boolean => SHELLS.includes(name)

/** on the glove, tail folded to the back but not plugged in yet */
const WAITS: StripState = { ...DONE, plug: 0 }
/** on the glove, tail straight on */
const STRAIGHT: StripState = { ...DONE, fold: 0, plug: 0 }
/** flat on the table */
const TABLE: StripState = { shape: FLAT, fold: 0, plug: 0 }
/** How a strip comes to the hand, t from 0 to 1: in front of the finger it takes its curve, then it rolls round it and moves in, at last its tail is folded back */
const COME = {
  /** the way it still has to go. A finger strip also comes a little nearer to the fingertip, so that its tail goes over the web between the fingers */
  from: (name: StripName, t: number): Vector3 => {
    const last = 1 - ease(t, 0.46, 0.74)
    return along(
      OUT[name],
      36 * (1 - ease(t, 0.04, 0.4)) + 11 * last
    ).addScaledVector(vector(drawingOf(name).up), isPalm(name) ? 0 : 7 * last)
  },
  bend: (t: number): number => ease(t, 0.12, 0.4),
  roll: (t: number): number => ease(t, 0.4, 0.7),
  fold: (t: number): number => ease(t, 0.74, 1),
} as const

/** where the first cover goes when it is taken out of the mould, nubs up */
const PEELED = { y: 60, z: 34 } as const

/** part of a wire that is there before it is soldered to the board */
const STUB = 0.09

const FINGER_ORDER: readonly StripName[] = [
  'index',
  'middle',
  'ring',
  'little',
  'thumb',
]
/** the order in which the plugs reach their sockets */
const PLUG_ORDER: readonly StripName[] = [
  'index',
  'ring',
  'PALM_L',
  'little',
  'thumb',
  'middle',
  'PALM_T',
]

/** share of p for item i of n, when they start one after another and each takes `long` */
const turnOf = (p: number, i: number, n: number, long: number): number =>
  span(
    p,
    (i * (1 - long)) / Math.max(1, n - 1),
    long + (i * (1 - long)) / Math.max(1, n - 1)
  )

/** scene 0 is the whole glove pulled apart, scenes 1 to 10 put it together */
export const assembly = (kit: Kit, stage: Stage): Story => {
  const casting = makeCasting(kit)

  /** what is on the glove already at the beginning of a scene, by the scene that adds it */
  const since = (name: string): number =>
    /^(mould|pits|ruler|cast_)/.test(name)
      ? Infinity
      : name.startsWith('glove') || isShell(name) || /^(seam|disc)_/.test(name)
        ? name === 'seam_base'
          ? 8
          : 5
        : /^wire_/.test(name)
          ? 5
          : /^(flex|film|cover)_/.test(name)
            ? isPalm(stripOf(name) ?? 'index')
              ? 7
              : 6
            : name === 'base' || isBoard(name)
              ? 8
              : 10
  const before = (scene: number, name: string): Put =>
    since(name) >= scene
      ? GONE
      : name.startsWith('wire_')
        ? { done: STUB }
        : HERE

  // clouds for the camera
  const glove = cloudOf(kit, ['glove', 'glove_finger'])
  const shells = cloudOf(kit, SHELLS)
  const box = cloudOf(kit, ['base', 'lid'])
  const board = cloudOf(kit, ['pcb', 'module', 'sockets'])
  const worn = STRIPS.flatMap((name) => stripCloud(kit, name, DONE))
  const standing = STRIPS.flatMap((name) => stripCloud(kit, name, WAITS))
  const straight = FINGER_ORDER.flatMap((name) =>
    stripCloud(kit, name, STRAIGHT)
  )
  const flat = stripCloud(kit, 'index', TABLE)
  const cable = cloudOf(kit, ['cable']).filter(
    (_, i, all) => (all[3 * Math.floor(i / 3) + 1] ?? 0) > -45
  )

  /** how far everything is pulled apart in the first picture */
  const apart = (name: string): number =>
    name.startsWith('cover_')
      ? -150
      : name.startsWith('film_')
        ? -118
        : name.startsWith('flex_')
          ? -84
          : name.startsWith('disc_')
            ? -54
            : isShell(name)
              ? -34
              : name === 'base'
                ? 24
                : isBoard(name)
                  ? 50
                  : name === 'lid'
                    ? 80
                    : 0
  const exploded = [
    ...glove,
    ...cloudOf(kit, ['lid'], along(Z, apart('lid'))),
    ...STRIPS.flatMap((name) => [
      ...stripCloud(kit, name, STRAIGHT, along(Z, apart('flex_'))),
      ...stripCloud(kit, name, STRAIGHT, along(Z, apart('cover_')), false),
    ]),
  ]

  const scenes: readonly Scene[] = [
    // everything
    {
      view: view([-0.8, 0.16, -0.58], [0, 1, 0], exploded, 1.02),
      put: (name) =>
        since(name) === Infinity || /^(wire|seam)_|cable/.test(name)
          ? GONE
          : { at: along(Z, apart(name)) },
      strip: () => STRAIGHT,
    },
    // solder the board
    {
      view: view([-0.32, -0.72, 0.8], [0, 1, 0.2], board, 1.12),
      put: (name, p) => {
        if (!isBoard(name)) return GONE
        const wave = { pcb: -1, small: 0, chips: 1, sockets: 2, module: 3 }[
          name
        ]
        if (wave === undefined || wave < 0) return HERE
        const t = turnOf(p, wave, 4, 0.34)
        return {
          at: along(Z, 34 * (1 - settle(t))),
          alpha: smooth(clamp(3 * t)),
        }
      },
    },
    // cast the covers
    {
      view: view(
        [-0.25, -0.62, 0.86],
        [0, 1, 0.3],
        [
          ...mouldPoints(8),
          ...mouldPoints(8).map((v, i) => (i % 3 === 1 ? v + 52 : v)),
        ],
        1.02
      ),
      put: (name, p) => {
        const { at } = casting
        if (name === 'mould' || name === 'pits') return { at }
        if (name === 'ruler') {
          const sweep = ease(p, 0.36, 0.62)
          return {
            at: RULER.at(
              RULER.top + 6 - (RULER.top + 12) * sweep,
              22 * (1 - ease(p, 0.28, 0.36)) + 22 * ease(p, 0.62, 0.7)
            ).add(at),
            alpha: ease(p, 0.26, 0.32) - ease(p, 0.63, 0.69),
          }
        }
        const strip = name.startsWith('cast_') ? stripOf(name) : undefined
        const middle = strip && casting.middle.get(strip)
        if (!strip || !middle) return GONE
        const i = STRIPS.indexOf(strip)
        const poured = turnOf(span(p, 0.02, 0.32), i, STRIPS.length, 0.4)
        const out = strip === 'index' ? ease(p, 0.74, 1) : 0
        return {
          alpha: smooth(poured),
          at: middle
            .clone()
            .add(at)
            .add(
              new Vector3(0, PEELED.y * out, PEELED.z * Math.sin(1.9 * out))
            ),
          turn: new Quaternion().setFromAxisAngle(
            new Vector3(1, 0, 0),
            -2.75 * out
          ),
        }
      },
    },
    // film and cover on a strip
    {
      view: view(
        triple(
          OUT.index
            .clone()
            .addScaledVector(vector(drawingOf('index').up), -0.8)
            .addScaledVector(vector(drawingOf('index').right), 0.35)
        ),
        drawingOf('index').up as unknown as Triple,
        flat,
        1.06
      ),
      put: (name, p) => {
        const come = (from: number, to: number): Put => {
          const t = span(p, from, to)
          return {
            alpha: smooth(clamp(3 * t)),
            at: along(OUT.index, 26 * (1 - settle(t))),
          }
        }
        return name === 'flex_index'
          ? HERE
          : name === 'film_index'
            ? come(0.05, 0.45)
            : name === 'cover_index'
              ? come(0.5, 0.92)
              : GONE
      },
      strip: () => TABLE,
    },
    // discs into their shells
    {
      view: view([0.3, -0.3, -1], [0, 1, 0], shells, 1.06),
      put: (name, p) => {
        if (isShell(name)) return HERE
        const strip = stripOf(name)
        if (!strip || !/^(disc|wire)_/.test(name)) return GONE
        const t = turnOf(p, STRIPS.indexOf(strip), STRIPS.length, 0.42)
        const put: Put = {
          alpha: smooth(clamp(3 * t)),
          at: along(OUT[strip], 30 * (1 - settle(t))),
        }
        return name.startsWith('wire_') ? { ...put, done: STUB } : put
      },
    },
    // sew the shells on
    {
      view: view([0.34, -0.12, -1], [0, 1, 0], glove, 1.02),
      put: (name, p) => {
        if (name.startsWith('glove')) return HERE
        const owner = name.startsWith('seam_') ? name.slice(5) : name
        const strip = isShell(owner) ? ownerOf(owner) : stripOf(name)
        if (!strip || !(isShell(owner) || /^(disc|wire)_/.test(name)))
          return GONE
        const i = STRIPS.indexOf(strip)
        const t = turnOf(span(p, 0, 0.42), i, STRIPS.length, 0.5)
        const at = along(OUT[strip], 34 * (1 - settle(t)))
        if (!name.startsWith('seam_'))
          return name.startsWith('wire_') ? { at, done: STUB } : { at }
        const own = SHELLS.filter((shell) => ownerOf(shell) === strip)
        const sewn = turnOf(span(p, 0.4, 0.97), i, STRIPS.length, 0.4)
        return {
          at,
          done: clamp(sewn * own.length - own.indexOf(owner)),
        }
      },
    },
    // strips round the fingers
    {
      view: view([0.42, 0.1, -1], [0, 1, 0], [...glove, ...straight], 1.02),
      put: (name, p) => {
        const strip = stripOf(name)
        if (!strip || isPalm(strip) || !/^(flex|film|cover)_/.test(name))
          return before(6, name)
        const t = turnOf(p, FINGER_ORDER.indexOf(strip), 5, 0.32)
        return {
          alpha: smooth(clamp(4 * t)),
          at: COME.from(strip, t),
        }
      },
      strip: (name, p) => {
        if (isPalm(name)) return WAITS
        const t = turnOf(p, FINGER_ORDER.indexOf(name), 5, 0.46)
        const roll = COME.roll(t)
        // the side that carries the tail is bent up from the beginning
        return {
          shape: { bend: COME.bend(t), roll, flap: 1 - roll, pack: 1 },
          fold: COME.fold(t),
          plug: 0,
        }
      },
    },
    // strips on the palm
    {
      view: view([0.3, -0.34, -1], [0, 1, 0], [...glove, ...standing], 1.02),
      put: (name, p) => {
        const strip = stripOf(name)
        if (!strip || !isPalm(strip) || !/^(flex|film|cover)_/.test(name))
          return before(7, name)
        const t = turnOf(p, strip === 'PALM_T' ? 0 : 1, 2, 0.6)
        return {
          alpha: smooth(clamp(4 * t)),
          at: COME.from(strip, t),
        }
      },
      strip: (name, p) => {
        if (!isPalm(name)) return WAITS
        const t = turnOf(p, name === 'PALM_T' ? 0 : 1, 2, 0.6)
        return {
          shape: { bend: COME.bend(t), roll: COME.roll(t), flap: 0, pack: 1 },
          fold: COME.fold(t),
          plug: 0,
        }
      },
    },
    // tray and board on the back of the hand
    {
      view: view([-0.4, -0.42, 0.9], [0, 1, 0.1], [...box, ...standing], 1.02),
      put: (name, p) => {
        const come = (from: number, to: number): Put => {
          const t = span(p, from, to)
          return {
            alpha: smooth(clamp(3 * t)),
            at: along(Z, 48 * (1 - settle(t))),
          }
        }
        return name === 'base'
          ? come(0, 0.3)
          : name === 'seam_base'
            ? { alpha: p < 0.3 ? 0 : 1, done: span(p, 0.32, 0.55) }
            : isBoard(name)
              ? come(0.6, 0.95)
              : before(8, name)
      },
      strip: () => WAITS,
    },
    // plug the strips in
    {
      view: view([-0.4, -0.42, 0.9], [0, 1, 0.1], [...box, ...worn], 1.02),
      put: (name) => before(9, name),
      strip: (name, p) => ({
        ...DONE,
        plug: 6 * smooth(turnOf(p, PLUG_ORDER.indexOf(name), 7, 0.4)),
      }),
    },
    // wires, lid, cable
    {
      view: view(
        [0.62, -0.5, 0.78],
        [0, 1, 0.1],
        [...box, ...worn, ...cable],
        1.02
      ),
      put: (name, p) => {
        const strip = stripOf(name)
        if (name.startsWith('wire_') && strip)
          return {
            done:
              STUB +
              (1 - STUB) *
                smooth(
                  turnOf(span(p, 0.02, 0.48), STRIPS.indexOf(strip), 7, 0.45)
                ),
          }
        if (name === 'lid') {
          const t = span(p, 0.52, 0.74)
          return {
            alpha: smooth(clamp(3 * t)),
            at: along(Z, 46 * (1 - settle(t))),
          }
        }
        if (name === 'cable') {
          const t = span(p, 0.76, 0.96)
          return {
            alpha: smooth(clamp(3 * t)),
            at: new Vector3(38 * (1 - settle(t)), 0, 0),
          }
        }
        return before(10, name)
      },
      strip: () => DONE,
    },
  ]

  return {
    scenes: scenes.length,
    show: (q) => {
      perform(kit, stage, scenes, q)
      return false
    },
  }
}
