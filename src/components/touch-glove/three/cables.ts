import { Vector3 } from 'three'
import { LOOKS, plain } from './coats'
import { smooth, span } from './ease'
import { type Kit, WHO } from './kit'
import { along, lengths, makeSeam, type Way } from './line'
import { data } from './model'
import type { Who } from './pad'

/** The cables on the back of the hand before they are plugged in, and the thread that holds them behind their plugs */

/** how far a cable is from its end place, 0: not at all */
export interface Loose {
  /** height of the box above its place, mm */
  readonly high: number
  /** 1: its plug lies behind the socket */
  readonly off: number
  /** 1: it lies above the comb */
  readonly rise: number
}

const axis = (kit: Kit, who: Who, k: 0 | 1 | 2): Vector3 =>
  new Vector3().setFromMatrixColumn(
    kit.strips.get(who)?.pads[0]?.home ?? kit.box,
    k
  )

/** Three loops of thread over a cable, a little behind its plug */
const holds = (way: Way, out: Vector3): readonly Way[] => {
  const all = lengths(way).at(-1) ?? 0
  return [13.4, 14.7, 16].map((back) => {
    const [a, b] = along(way, 2, all - back - 0.4, all - back + 0.4)
    const [from, to] = [a ?? new Vector3(), b ?? new Vector3()]
    const ahead = to.clone().sub(from).normalize()
    const up = out.clone().addScaledVector(ahead, -out.dot(ahead)).normalize()
    const side = ahead.clone().cross(up)
    return Array.from({ length: 13 }, (_, i) => {
      const angle = -0.62 + ((Math.PI + 1.24) * i) / 12
      return from
        .clone()
        .addScaledVector(side, 1.24 * Math.cos(angle))
        .addScaledVector(up, 1.02 * Math.sin(angle))
        .addScaledVector(ahead, 0.4 * (i / 6 - 1))
    })
  })
}

export const layCables = (kit: Kit) => {
  const up = new Vector3().setFromMatrixColumn(kit.box, 2)
  for (const who of WHO)
    kit.addLine(
      `hold_${who}`,
      makeSeam(
        holds(kit.ways.get(`cable_${who}`) ?? [], axis(kit, who, 2)),
        plain(LOOKS.thread)
      )
    )
  /** place of a plug that is not in its socket yet */
  const plug = (who: Who, off: number): Vector3 => {
    const [back, over] = who === 'palm-heel' ? [6.5, 5] : [11, 2.2]
    return axis(kit, who, 1)
      .multiplyScalar(-back * off)
      .addScaledVector(axis(kit, who, 2), over * off)
  }
  const cable = (who: Who, { high, off, rise }: Loose): Way => {
    const way = kit.ways.get(`cable_${who}`) ?? []
    const away = plug(who, off)
    const { front } = data.pod.cables[who]
    const all = lengths(way)
    const end = all.at(-1) ?? 1
    return way.map((point, i) => {
      const s = all[i] ?? 0
      const t = s / end
      // over the comb: out of the hole, up, and down again onto the hand
      const comb = front
        ? smooth(span(s, 1, 7)) * (1 - smooth(span(s, 13, 27)))
        : 0
      return point
        .clone()
        .addScaledVector(up, high * (1 - smooth(t / 0.8)) + 5.6 * rise * comb)
        .addScaledVector(away, smooth((t - 0.35) / 0.65))
    })
  }
  const usual = kit.ways.get('usb') ?? []
  /** the cable to the computer while the box is still in the air */
  const usb = (high: number): Way =>
    usual.map((point) =>
      point
        .clone()
        .addScaledVector(
          up,
          high * (1 - smooth(((usual[0]?.y ?? 0) - point.y) / 62))
        )
    )
  return { up, plug, cable, usb }
}
