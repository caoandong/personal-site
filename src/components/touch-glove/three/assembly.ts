import { type Matrix4, Vector3 } from 'three'
import type { Motion } from '../steps'
import { layCables, type Loose } from './cables'
import { clamp, ease, mix, settle, smooth, span } from './ease'
import { type Kit, WHO } from './kit'
import type { Model } from './model'
import { layMould } from './mould'
import { layNeedle } from './needle'
import { type PadState, SIDE, type Who } from './pad'
import { layPaper } from './paper'
import { layPod } from './pod'
import { type Triple, view } from './stage'
import { GONE, HERE, type Id, type Put, type Scene, sight } from './story'
import {
  flat,
  shifted,
  type Strip,
  type StripState,
  TABLE,
  worn,
} from './strip'
import {
  bridgeOn,
  IRON,
  layTable,
  middleOf,
  nextChip,
  PINS,
  WIRE,
} from './table'
import { finished } from './tour'

/** What the picture does in every step of the guide. p runs from 0 to 1 while the text stands beside it */

type Act = Omit<Scene, 'look' | 'later'>
type Rule = Put | ((piece: Id, p: number) => Put)
/** the pieces that are seen, by their kind. All others are gone */
const only =
  (rules: Readonly<Record<string, Rule>>): Scene['put'] =>
  (piece, p) => {
    const rule = rules[piece.kind]
    if (!rule) return GONE
    return typeof rule === 'function' ? rule(piece, p) : rule
  }

/** comes from `far` away to its place while p runs from a to b */
const come = (p: number, a: number, b: number, far: Vector3): Put => {
  const s = span(p, a, b)
  return {
    alpha: ease(s, 0, 0.3),
    at: far.clone().multiplyScalar(1 - settle(s)),
  }
}
const up = (z: number): Vector3 => new Vector3(0, 0, z)
const show = (alpha: number): Put => ({ alpha })
const ofIndex = ({ who }: Id): Put => (who === 'index' ? HERE : GONE)

/** pieces on the table: the strip of the index finger and the upper piece for the palm */
const onTable = ({ who }: Id): boolean =>
  who === 'index' || who === 'palm-upper'

export const assembly = (
  kit: Kit,
  model: Model
): Readonly<Record<'start' | Motion, Scene>> => {
  layTable(kit, model)
  const pod = layPod(kit, model)
  const cables = layCables(kit)
  const mould = layMould(kit, model)
  const papers = layPaper(kit, model)
  const needle = layNeedle(kit, model, 'index_1')
  const strips = (who: Who): Strip => {
    const strip = kit.strips.get(who)
    if (!strip) throw new Error(`no strip for ${who}`)
    return strip
  }
  const TABLE_VIEW: Triple = [-0.28, -0.62, 0.75]
  const Z: Triple = [0, 0, 1]
  const kinds =
    (...list: readonly string[]) =>
    ({ kind }: Id): boolean =>
      list.includes(kind)
  const lying = (whole: number) => (who: Who) =>
    who === 'index' || who === 'palm-upper'
      ? flat(strips(who), whole)
      : undefined

  /** everything pulled a little apart */
  const start: Act = {
    put: (piece, p) => {
      const here = finished(piece)
      const s = ease(p, 0.05, 0.9)
      switch (piece.kind) {
        case 'cap': {
          const pad = strips(piece.who as Who).pads[piece.k]
          const out = new Vector3().setFromMatrixColumn(pad?.home as Matrix4, 2)
          return { ...here, at: out.multiplyScalar(13 * s) }
        }
        case 'thread':
        case 'hold':
        case 'cable':
        case 'plug':
          return show(1 - ease(p, 0, 0.35))
        default:
          return here
      }
    },
  }

  const solder: Act = {
    put: only({
      sheet: HERE,
      parts: (piece, p) => {
        if (!onTable(piece)) return GONE
        const turn = piece.who === 'index' ? piece.k : 3
        const s = span(p, 0.06 + 0.2 * turn, 0.3 + 0.2 * turn)
        return { at: up(13 * (1 - smooth(s))) }
      },
    }),
    strip: lying(1),
  }

  const load: Act = {
    put: only({
      sheet: HERE,
      parts: (piece) => (onTable(piece) ? HERE : GONE),
      pins: (_, p) => pins(p, 0),
      head: (_, p) => pins(p, 1),
    }),
    strip: lying(1),
  }
  const step = nextChip('middle', 'tip')
  /** the pins stand on the pads first, then their holder is pressed down a little */
  const pins = (p: number, press: number): Put => {
    const down = ease(p, 0.04, 0.3) - ease(p, 0.52, 0.62) + ease(p, 0.74, 0.86)
    const over = ease(p, 0.6, 0.76)
    const firm = ease(p, 0.3, 0.38) - ease(p, 0.48, 0.54) + ease(p, 0.86, 0.93)
    return {
      at: PINS.clone()
        .multiplyScalar(15 * (1 - down) + press * 1.1 * (1 - firm))
        .addScaledVector(step, over),
    }
  }

  const drop: Act = {
    put: only({
      sheet: HERE,
      parts: (piece) => (onTable(piece) ? HERE : GONE),
      joint: ({ who, k }, p) =>
        who === 'index' ? show(p > (k === 1 ? 0.2 : 0.7) ? 1 : 0) : GONE,
      iron: (_, p) => tool(p, IRON, 0.26, 0.02),
      solder: (_, p) => tool(p, WIRE, 0.3, 0.09),
    }),
    strip: lying(1),
    live: (p) => {
      const [, middle, tip] = strips('index').pads
      middle?.solder(ease(p, 0.2, 0.33))
      tip?.solder(ease(p, 0.7, 0.83))
      return false
    },
  }
  const [first, second] = [bridgeOn('middle'), bridgeOn('tip')]
  /** iron or wire: comes to the one bridge, goes, comes to the other one, goes */
  const tool = (p: number, from: Vector3, off: number, late: number): Put => {
    const [t, spot] = p < 0.5 ? [2 * p, first] : [2 * p - 1, second]
    const near = ease(t, 0.06 + late, 0.36 + late) - ease(t, 0.7 - late, 0.94)
    return {
      alpha: ease(near, 0.02, 0.2),
      at: spot
        .clone()
        .addScaledVector(from, off + 26 * (1 - near))
        .add(up(0.12)),
    }
  }

  // the eraser goes over all four areas, one after the other
  const fields = (['lower', 'middle', 'tip', 'palm'] as const).map(middleOf)
  const rub = (p: number): Vector3 => {
    const t = span(p, 0.42, 0.97) * 4
    const k = Math.min(3, Math.floor(t))
    const inside = t - k
    const [here, next] = [fields[k] ?? up(0), fields[k + 1] ?? up(0)]
    const half = k === 3 ? 15 : 6
    const stroke = clamp(inside / 0.78)
    const at = here.clone()
    at.x += k === 3 ? 12 * Math.sin(3 * Math.PI * stroke) : 0
    at.y += mix(-half, half, stroke)
    const over = k < 3 ? smooth((inside - 0.78) / 0.22) : 0
    if (over > 0)
      at.lerp(next.clone().add(new Vector3(0, k === 2 ? -15 : -6, 0)), over)
    return at.setZ(0.25 + 7 * Math.sin(Math.PI * over))
  }
  const test: Act = {
    put: only({
      sheet: HERE,
      parts: (piece) => (onTable(piece) ? HERE : GONE),
      joint: ofIndex,
      black: (piece, p) => {
        if (!onTable(piece)) return GONE
        const turn = piece.who === 'index' ? piece.k : 3
        return come(p, 0.02 + 0.05 * turn, 0.16 + 0.05 * turn, up(16))
      },
      testplug: (_, p) => come(p, 0.2, 0.36, new Vector3(0, -13, 0)),
      testcable: (_, p) => come(p, 0.2, 0.36, new Vector3(0, -13, 0)),
      eraser: (_, p) => ({
        alpha: ease(p, 0.34, 0.4) * (1 - ease(p, 0.97, 1)),
        at: rub(p).add(
          up(16 * (1 - ease(p, 0.34, 0.42)) + 14 * ease(p, 0.96, 1))
        ),
      }),
    }),
    strip: lying(1),
    live: (p, _, share) => {
      const t = span(p, 0.42, 0.97) * 4
      const pads = [...strips('index').pads, ...strips('palm-upper').pads]
      pads.forEach((pad, k) => {
        const line = clamp((t - k) / 0.78) * 1.25 - 0.12
        pad.press(
          Float32Array.from({ length: SIDE * SIDE }, (_, i) => {
            const row = Math.floor(i / SIDE) / (SIDE - 1)
            return share * 0.62 * smooth((line - row) / 0.12)
          })
        )
      })
      return false
    },
  }

  const cut: Act = {
    put: only({
      sheet: (_, p) => show(p < 0.3 ? 1 : 0),
      waste: (_, p) => (p < 0.3 ? GONE : show(1 - 0.74 * ease(p, 0.36, 0.7))),
      flex: (piece, p) => out(piece, p),
      ribbon: (piece, p) => out(piece, p),
      parts: (piece, p) => (onTable(piece) ? { at: rise(p) } : GONE),
      joint: ({ who }, p) => (who === 'index' ? { at: rise(p) } : GONE),
      marks: (_, p) => show(ease(p, 0.03, 0.16)),
    }),
    strip: lying(1),
  }
  const rise = (p: number): Vector3 => up(10 * smooth(span(p, 0.4, 0.85)))
  const out = (piece: Id, p: number): Put =>
    onTable(piece) && p >= 0.3 ? { at: rise(p) } : GONE

  /** when a tray is filled: all trays in a row, the last one, for the spare cover, early */
  const pour = (tray: number): number =>
    0.02 + 0.015 * (tray === mould.trays - 1 ? 2 : tray)
  const skin: Act = {
    put: only({
      mould: HERE,
      cast: ({ who }, p) => {
        const a = pour(Number(who))
        return Number(who) === mould.trays - 1 && p >= 0.76
          ? GONE
          : show(ease(p, a, a + 0.04))
      },
      spare: (_, p) =>
        p < 0.76
          ? GONE
          : {
              at: up(24 * ease(p, 0.9, 1)).add(
                new Vector3(0, 6 * ease(p, 0.9, 1), 0)
              ),
            },
      ruler: (_, p) => ({
        alpha: ease(p, 0.38, 0.44) * (1 - ease(p, 0.72, 0.78)),
        at: new Vector3(
          0,
          mix(-6, mould.long + 6, span(p, 0.46, 0.72)),
          16 * (1 - ease(p, 0.38, 0.46)) + 16 * ease(p, 0.72, 0.78)
        ),
      }),
    }),
    live: (p) => {
      for (let i = 0; i < mould.trays; i++) {
        mould.fill(i, ease(p, pour(i), pour(i) + 0.12))
      }
      mould.peel(ease(p, 0.78, 0.98))
      return false
    },
  }

  /** How far a piece is closed before it is laid round the hand. It hangs down beside the finger, so that it passes between the fingers. A piece for the palm stands out from the side of the hand */
  const startOf = ({ who, hang }: { who: string; hang: number }): number =>
    who.startsWith('palm') ? 0.12 : hang

  /** the fingers one after the other, the index finger first */
  const ORDER: readonly Who[] = [
    'index',
    'middle',
    'ring',
    'little',
    'thumb',
    'palm-upper',
    'palm-heel',
  ]
  const paperAt = ({ who, k }: Pick<Id, 'who' | 'k'>, p: number) => {
    const turn = ORDER.indexOf(who as Who)
    const a = 0.02 + 0.12 * turn + 0.02 * (2 - k)
    return { land: span(p, a, a + 0.12), wrap: span(p, a + 0.1, a + 0.24) }
  }
  const paper: Act = {
    put: only({
      glove: HERE,
      paper: (piece, p) => {
        const { land } = paperAt(piece, p)
        const home = strips(piece.who as Who).pads[piece.k]?.home
        const away = new Vector3().setFromMatrixColumn(home as Matrix4, 2)
        return {
          alpha: ease(land, 0, 0.3),
          at: away.multiplyScalar(48 * (1 - settle(land))),
        }
      },
    }),
    live: (p) => {
      for (const one of papers) {
        const { wrap } = paperAt(one, p)
        one.bend(mix(startOf(one), 1, smooth(wrap)))
      }
      return false
    },
  }

  const film: Act = {
    put: only({
      flex: ofIndex,
      ribbon: ofIndex,
      parts: ofIndex,
      joint: ofIndex,
      off: (_, p) => ({
        alpha: p < 0.08 ? 0 : 1 - ease(p, 0.24, 0.34),
        at: new Vector3(-3, -8, 0).multiplyScalar(smooth(span(p, 0.08, 0.28))),
      }),
      black: ({ who, k }, p) =>
        who === 'index'
          ? come(p, 0.24 + 0.05 * k, 0.4 + 0.05 * k, up(15))
          : GONE,
      corners: ({ k }, p) => come(p, 0.46 + 0.04 * k, 0.56 + 0.04 * k, up(9)),
      cover: ({ who, k }, p) =>
        who === 'index'
          ? come(p, 0.62 + 0.08 * k, 0.8 + 0.08 * k, up(20))
          : GONE,
      tape: ({ who }, p) =>
        who === 'index' ? come(p, 0.88, 0.99, up(-9)) : GONE,
    }),
    strip: (who, p) =>
      who === 'index' ? flat(strips(who), p < 0.08 ? 1 : 0) : undefined,
  }

  const caps: Act = {
    put: only({
      flex: ofIndex,
      ribbon: ofIndex,
      parts: ofIndex,
      joint: ofIndex,
      black: ofIndex,
      cover: ofIndex,
      corners: HERE,
      tape: ofIndex,
      cap: ({ who, k }, p) => {
        if (who !== 'index') return GONE
        const s = span(p, 0.05 + 0.28 * k, 0.35 + 0.28 * k)
        return { at: new Vector3(19 * (1 - smooth(s)), 0, 0) }
      },
    }),
    strip: (who) => (who === 'index' ? flat(strips(who), 0) : undefined),
  }

  /** a strip above its place. closed: how far its touch pads are laid round the finger, 0 to 1. lifted: how far MIDDLE is held up, so that one sees under it */
  const hanging = (
    who: Who,
    high: number,
    closed: number,
    lifted = 0
  ): StripState => {
    const strip = strips(who)
    const home = worn(strip)
    const middle = strip.pads[Math.min(1, strip.pads.length - 1)]?.home
    const away = new Vector3().setFromMatrixColumn(middle as Matrix4, 2)
    return shifted(
      {
        ...home,
        pads: home.pads.map(
          (pad, k): PadState => ({
            ...pad,
            closed: mix(
              mix(
                startOf({ who, hang: strip.pads[k]?.hang ?? 0.5 }),
                -1,
                k === 1 ? lifted : 0
              ),
              1,
              closed
            ),
          })
        ),
      },
      away.multiplyScalar(high)
    )
  }
  /** when the strips come, are sewn on and go round the finger. under: the holes below the touch pads */
  const LATER: readonly Who[] = ['middle', 'ring', 'little', 'thumb']
  const timesOf = (who: string) => {
    const turn = LATER.indexOf(who as Who)
    if (turn < 0)
      return {
        land: [0, 0.12],
        sew: [0.14, 0.32],
        under: [0.41, 0.56],
        wrap: [0.58, 0.68],
      } as const
    const a = 0.68 + 0.047 * turn
    return {
      land: [a, a + 0.08],
      sew: [a + 0.07, a + 0.09],
      under: [a + 0.09, a + 0.11],
      wrap: [a + 0.09, a + 0.17],
    } as const
  }
  /** Of the four holes of a cap: how many are sewn. The needle works on MIDDLE, TIP is done before and LOWER after it */
  const sewn = (who: string, k: number, p: number): number => {
    const { sew, under } = timesOf(who)
    return [sew, under]
      .map(([a, b]) => {
        const s = span(p, a, b)
        if (who !== 'index') return s
        if (k !== 1) return k ? span(s, 0, 0.2) : span(s, 0.8, 1)
        return (span(s, 0.2, 0.3) + span(s, 0.76, 0.86)) / 2
      })
      .reduce((sum, half) => sum + half / 2, 0)
  }
  const ONE_PAD = [
    'flex',
    'ribbon',
    'parts',
    'joint',
    'black',
    'cover',
    'cap',
    'tape',
    'corners',
  ]
  const fingers: Act = {
    put: (piece, p) => {
      const { kind, who, k } = piece
      if (kind === 'glove') return HERE
      if (who.startsWith('palm') || kind === 'cable' || kind === 'plug')
        return GONE
      const times = timesOf(who)
      if (kind === 'thread' && who !== 'shield') {
        const done = sewn(who, k, p)
        return done > 0 ? { done } : GONE
      }
      if (kind === 'needle' || kind === 'yarn') {
        const { sew, under } = timesOf('index')
        return show(
          Math.max(
            ...[sew, under].map(
              ([a, b]) => ease(p, a, a + 0.03) * (1 - ease(p, b - 0.02, b))
            )
          )
        )
      }
      if (!ONE_PAD.includes(kind)) return GONE
      if (kind === 'tape')
        return show(
          p < times.wrap[1] ? ease(p, times.land[0], times.land[0] + 0.02) : 0
        )
      if (who === 'index') return HERE
      return show(ease(p, times.land[0], times.land[0] + 0.03))
    },
    strip: (who, p) => {
      if (who.startsWith('palm')) return undefined
      const { land, sew, under, wrap } = timesOf(who)
      return hanging(
        who,
        (who === 'index' ? 20 : 36) * (1 - settle(span(p, ...land))),
        smooth(span(p, ...wrap)),
        who === 'index' ? ease(p, sew[1], under[0]) : 0
      )
    },
    live: (p) => {
      const { sew, under } = timesOf('index')
      if (p < (sew[1] + under[0]) / 2) needle.sew(span(p, ...sew), 1)
      else needle.sew(span(p, ...under), -1)
      return false
    },
  }
  /** from the side where the touch pad of MIDDLE is held up. Its two other holes are below it */
  const underneath = new Vector3(-0.7, -0.58, 0.42)
    .transformDirection(strips('index').pads[1]?.home as Matrix4)
    .toArray() as Triple

  const palm: Act = {
    put: (piece, p) => {
      const { kind, who } = piece
      if (kind === 'glove') return HERE
      if (
        [
          'cable',
          'plug',
          'shield',
          'sleeve',
          'front',
          'usb',
          'strap',
          'hold',
        ].includes(kind)
      )
        return GONE
      if (!who.startsWith('palm'))
        return kind === 'thread' && who === 'shield' ? GONE : finished(piece)
      const a = who === 'palm-upper' ? 0.03 : 0.45
      if (kind === 'thread')
        return p < a + 0.2 ? GONE : { done: span(p, a + 0.2, a + 0.3) }
      if (![...ONE_PAD].includes(kind) || kind === 'corners') return GONE
      if (kind === 'tape') return show(p < a + 0.45 ? ease(p, a, a + 0.03) : 0)
      return show(ease(p, a, a + 0.03))
    },
    strip: (who, p) => {
      if (!who.startsWith('palm')) return undefined
      const a = who === 'palm-upper' ? 0.03 : 0.45
      return hanging(
        who,
        46 * (1 - settle(span(p, a, a + 0.2))),
        smooth(span(p, a + 0.26, a + 0.48))
      )
    },
  }

  /** the box and its cables above the glove, measured from their places */
  const above = (piece: Id, high: number, off: number): Vector3 | undefined => {
    if (['sleeve', 'front'].includes(piece.kind))
      return cables.up.clone().multiplyScalar(high)
    return piece.kind === 'plug'
      ? cables.plug(piece.who as Who, off)
      : undefined
  }
  const wayAt =
    (loose: (who: Who) => Loose): Scene['way'] =>
    (name) => {
      const [kind, who] = name.split('_')
      if (kind === 'usb') return cables.usb(loose('thumb').high)
      return kind === 'cable'
        ? cables.cable(who as Who, loose(who as Who))
        : undefined
    }

  const pad: Act = {
    put: (piece, p) => {
      const { kind, who } = piece
      if (kind === 'strap' || kind === 'hold') return GONE
      if (kind === 'shield')
        return {
          alpha: ease(p, 0.02, 0.08),
          at: cables.up
            .clone()
            .multiplyScalar(46 * (1 - settle(span(p, 0.02, 0.24)))),
        }
      if (kind === 'thread' && who === 'shield')
        return p < 0.26 ? GONE : { done: span(p, 0.26, 0.52) }
      if (['sleeve', 'front', 'usb', 'cable', 'plug'].includes(kind))
        return { alpha: ease(p, 0.54, 0.62), at: above(piece, sink(p), 1) }
      return finished(piece)
    },
    way: (name, p) =>
      wayAt(() => ({ high: sink(p), off: 1, rise: 1 }))?.(name, p),
  }
  /** the box waits above its place, then it is pressed in */
  const sink = (p: number): number => 30 * (1 - ease(p, 0.62, 0.9))

  /** the cables are pressed into the comb and plugged in one after the other, those in front first */
  const PLUGS: readonly Who[] = [
    'index',
    'middle',
    'ring',
    'little',
    'palm-upper',
    'palm-heel',
    'thumb',
  ]
  const plugged = (who: Who, p: number) => {
    const a = 0.03 + 0.115 * PLUGS.indexOf(who)
    return {
      high: 0,
      rise: 1 - ease(p, a, a + 0.09),
      off: 1 - ease(p, a + 0.07, a + 0.17),
      sewn: span(p, a + 0.17, a + 0.24),
    }
  }
  const plug: Act = {
    put: (piece, p) => {
      const { kind, who } = piece
      if (kind === 'strap') return GONE
      if (kind === 'hold') {
        const { sewn } = plugged(who as Who, p)
        return sewn > 0 ? { done: sewn } : GONE
      }
      if (kind === 'plug')
        return { at: cables.plug(who as Who, plugged(who as Who, p).off) }
      return finished(piece)
    },
    way: (name, p) => wayAt((who) => plugged(who, p))?.(name, p),
  }

  const strap: Act = {
    put: (piece, p) => {
      if (piece.kind === 'strap')
        return {
          alpha: ease(p, 0.05, 0.12),
          done: mix(0.06, 1, smooth(span(p, 0.1, 0.95))),
        }
      return finished(piece)
    },
  }

  const names: Act = {
    put: finished,
    // the pads light up in the order in which the program asks for them
    live: (p, _, share) => {
      const t = span(p, 0.02, 1) * 7
      WHO.forEach((who, i) => {
        const on = ease(t, i + 0.05, i + 0.3) * (1 - ease(t, i + 0.75, i + 1))
        for (const pad of strips(who).pads)
          pad.press(new Float32Array(SIDE * SIDE).fill(share * 0.85 * on))
      })
      return false
    },
  }

  /** six steps with the small box: its wires go on from where they were in the step before */
  const box = (step: number): Act => ({
    put: (piece, p) => pod.put(piece, step + p) ?? GONE,
    live: (p) => {
      pod.set(step + p)
      return false
    },
  })
  const [thread, half, rest, ties, flatten, close] = [
    box(0),
    box(1),
    box(2),
    box(3),
    box(4),
    box(5),
  ]

  const nothing: Act = { put: () => GONE }
  const sheetSight = sight(solder, kinds('sheet'), TABLE_VIEW, {
    up: Z,
    room: 1.06,
  })
  const boards = sight(rest, kinds('hub'), [-0.12, -0.55, 0.83], {
    up: Z,
    room: 1.5,
  })
  const pinsAt = (p: number): Scene['look'] =>
    sight(
      { put: only({ pins: (_, t) => pins(t, 0) }) },
      kinds('pins'),
      [0.42, -0.5, 0.8],
      { up: Z, room: 1.6, p }
    )
  const onHand: Triple = [-0.35, -0.5, 0.9]
  const PALM_SIDE: Triple = [0.75, -0.35, -0.45]
  const upright: Triple = [0, 1, 0.1]
  const wholeHand = { put: only({ glove: HERE }) }

  return {
    start: {
      ...start,
      look: sight({ put: finished }, kinds('glove', 'strap'), onHand, {
        up: upright,
        room: 1.1,
      }),
    },
    solder: { ...solder, look: sheetSight },
    cable: { ...nothing, look: sheetSight },
    load: {
      ...load,
      look: pinsAt(0.4),
      later: [{ look: pinsAt(0.95), from: 0.54, to: 0.78 }],
    },
    drop: {
      ...drop,
      look: closeOf('middle'),
      later: [{ look: closeOf('tip'), from: 0.46, to: 0.6 }],
    },
    test: {
      ...test,
      look: sight(
        { put: only({ sheet: HERE, testplug: HERE }) },
        kinds('sheet', 'testplug'),
        TABLE_VIEW,
        { up: Z, room: 1.1 }
      ),
    },
    cut: { ...cut, look: sheetSight },
    skin: {
      ...skin,
      look: sight(
        { put: only({ mould: HERE }) },
        kinds('mould'),
        [-0.3, -0.7, 0.65],
        { up: Z, room: 1.07 }
      ),
    },
    paper: {
      ...paper,
      look: sight(wholeHand, kinds('glove'), [-0.55, -0.5, 0.75], {
        up: upright,
        room: 1.07,
      }),
      // the pieces for the palm go round the side of the little finger
      later: [
        {
          look: sight(wholeHand, kinds('glove'), PALM_SIDE, { room: 1.04 }),
          from: 0.54,
          to: 0.7,
        },
      ],
    },
    film: {
      ...film,
      look: sight(
        {
          put: only({ flex: HERE, off: HERE }),
          strip: (who) => flat(strips(who), 0),
        },
        ({ kind, who }) =>
          who === 'index' && (kind === 'flex' || kind === 'off'),
        [-0.18, -0.62, 0.75],
        { up: Z, room: 1.08 }
      ),
    },
    thread: {
      ...thread,
      look: sight(thread, kinds('tube', 'stopper'), [-0.6, -0.55, 0.6], {
        up: Z,
        room: 1.12,
      }),
    },
    half: {
      ...half,
      look: sight(half, kinds('hub'), [-0.08, -0.5, 0.86], {
        up: Z,
        room: 1.3,
      }),
    },
    rest: { ...rest, look: boards },
    ties: {
      ...ties,
      look: boards,
      later: [
        {
          look: () => view([-0.16, -0.72, 0.66], Z, pod.ties()),
          from: 0.12,
          to: 0.28,
        },
      ],
    },
    flat: { ...flatten, look: boards },
    box: {
      ...close,
      look: sight(close, kinds('tube', 'hub', 'stopper'), [0.5, -0.62, 0.6], {
        up: Z,
        room: 1.12,
        p: 0.3,
      }),
      later: [
        {
          look: sight(close, kinds('tube', 'stopper'), [0.5, -0.62, 0.6], {
            up: Z,
            room: 1.9,
          }),
          from: 0.45,
          to: 0.95,
        },
      ],
    },
    caps: {
      ...caps,
      look: sight(
        caps,
        ({ kind, who }) =>
          who === 'index' && (kind === 'flex' || kind === 'cap'),
        [-0.12, -0.72, 0.65],
        { up: Z, room: 1.08, p: 0 }
      ),
    },
    fingers: {
      ...fingers,
      look: sight(
        fingers,
        ({ kind, who }) =>
          who === 'index' && (kind === 'flex' || kind === 'cap'),
        [0.1, -0.75, 0.7],
        { up: [0, 1, 0.2], room: 1.2, p: 0.2 }
      ),
      later: [
        {
          look: sight(
            fingers,
            ({ kind, who, k }) =>
              who === 'index' &&
              (kind === 'cap' || (kind === 'flex' && k === 1)),
            underneath,
            { up: [0, 1, 0.2], room: 1.1, p: 0.5 }
          ),
          from: 0.33,
          to: 0.41,
        },
        {
          look: sight(wholeHand, kinds('glove'), onHand, { up: upright }),
          from: 0.57,
          to: 0.7,
        },
      ],
    },
    palm: {
      ...palm,
      look: sight(
        { put: finished },
        ({ kind, who }) =>
          who.startsWith('palm') && (kind === 'cap' || kind === 'flex'),
        PALM_SIDE,
        { room: 1.25 }
      ),
    },
    pad: {
      ...pad,
      look: sight(pad, kinds('shield', 'sleeve', 'front'), [0.5, -0.65, 0.62], {
        up: [0, 0.4, 0.9],
        room: 1.12,
        p: 0.62,
      }),
    },
    plug: {
      ...plug,
      look: sight(
        { put: finished },
        ({ kind, who, k }) =>
          kind === 'front' ||
          (kind === 'cap' && k === 0 && /index|middle|ring|little/.test(who)),
        [-0.25, -0.62, 0.8],
        { up: upright, room: 1.12 }
      ),
      later: [
        {
          look: sight(
            { put: finished },
            ({ kind, who }) =>
              kind === 'shield' ||
              (kind === 'cap' && /palm|thumb|little/.test(who)),
            [-0.2, -0.6, 0.85],
            { up: upright, room: 1.05 }
          ),
          from: 0.44,
          to: 0.6,
        },
      ],
    },
    strap: {
      ...strap,
      look: sight(
        { put: finished },
        kinds('shield', 'strap'),
        [0.35, -0.75, 0.6],
        { up: [0, 0.6, 0.7], room: 1.04 }
      ),
    },
    names: {
      ...names,
      look: sight(
        { put: finished },
        kinds('glove', 'strap'),
        [0.1, -0.25, -0.95],
        { room: 1.07 }
      ),
    },
  }

  /** a few millimetres round the solder drop */
  function closeOf(where: 'middle' | 'tip'): Scene['look'] {
    const { x, y, z } = bridgeOn(where).applyMatrix4(TABLE)
    const corners = [-9, 9].flatMap((dx) =>
      [-6, 7].flatMap((dy) => [x + dx, y + dy, z])
    )
    return () => view([0.05, -0.62, 0.8], Z, corners)
  }
}
