import { Matrix4, Mesh } from 'three'
import { mix, smooth, span } from './ease'
import type { Kit } from './kit'
import type { Lab } from './lab'
import { cloud, motionOf, PLAN, put, type Pose } from './motion'
import {
  between,
  carried,
  view,
  type Box,
  type Stage,
  type Triple,
  type View,
} from './stage'
import { place, playing, type Story } from './story'

/** what arrives after the device: the person at the bench, and the straps for other heads */
export interface Extras {
  lab?: Lab
  straps?: Kit
}

const PRINTED: Readonly<Record<string, Triple>> = {
  cover: [0, 58, 0],
  tray: [0, 0, 0],
  rear_base: [0, 0, 62],
  rear_cover: [0, 58, 62],
}
/** drawn by the straps that change their size, while they do */
const BENDS = /^(strap|top_strap|sliders\[\d\]|rear_pad|cable|wrap_\d)$/
/** cm. The parts are drawn for this head */
const DRAWN = 57
/** mm that the rear housing moves back for each cm of the head */
const BACK = 3.603
/** mm that the battery stands beside its place at first */
const OUT = 118
/** seconds into the work at which the picture stands still for people who want no motion */
const STILL = 5.2

/** the finished device: alone, at work, what it sees, its battery, its sizes, its printed parts */
export const tour = (
  kit: Kit,
  stage: Stage,
  extras: Extras,
  calm: boolean
): Story => {
  const motion = motionOf(kit)
  const names = [...kit.bodies.keys()]
  const at = (name: string): Pose => motion.apart(name, 0)
  const moved = (name: string, [x, y, z]: Triple): Pose => {
    const pose = at(name)
    pose.middle.x += x
    pose.middle.y += y
    pose.middle.z += z
    return pose
  }
  const whole = cloud(kit, names, at)
  const scenes = 6
  const up: Triple = [0, 1, 0]
  const views: readonly View[] = [
    view([0.62, 0.42, 0.8], up, whole, 1.02),
    // the person at the bench, in the room: x to the person's left, y up, z towards the bench
    view(
      [1.4, 0.5, 0.8],
      up,
      [-300, 970, -160, 300, 970, 500, 0, 1690, -100, 0, 1690, 160]
    ),
    view([-0.7, 0.42, -0.72], up, whole),
    view(
      [-0.7, 0.42, -0.72],
      up,
      cloud(kit, names, (name) =>
        name === 'bank' ? moved(name, [-OUT, 0, 0]) : at(name)
      )
    ),
    view([0.9, 0.62, 0.36], up, whole, 1.2),
    view(
      [0.74, 0.5, 0.62],
      up,
      cloud(kit, Object.keys(PRINTED), (name) => moved(name, PRINTED[name])),
      1.1
    ),
  ]
  const device = new Matrix4()

  /** the size of the head while scene 4 plays */
  const size = (f: number): number =>
    f < 0.28
      ? mix(DRAWN, 52, smooth(f / 0.28))
      : f < 0.74
        ? mix(52, 64, smooth(span(f, 0.28, 0.74)))
        : mix(64, DRAWN, smooth(span(f, 0.74, 1)))

  const bend = (cm: number): void => {
    extras.straps?.root.traverse((item) => {
      if (!(item instanceof Mesh) || !item.morphTargetInfluences) return
      item.morphTargetInfluences[0] = cm < 58 ? (cm - 52) / 6 : (64 - cm) / 6
      item.morphTargetInfluences[1] = Math.max(0, (cm - 58) / 6)
    })
  }

  /** four upright pictures side by side, or two by two where the room is narrow */
  const boxes = ({ x, y, wide, high }: Box): readonly Box[] => {
    const gap = 12
    const fit = (columns: number, rows: number): readonly Box[] => {
      const w = Math.min(
        (wide - gap * (columns - 1)) / columns,
        (((high - gap * (rows - 1)) / rows) * 9) / 16
      )
      const h = (w * 16) / 9
      const left = x + (wide - columns * w - gap * (columns - 1)) / 2
      const top = y + (high - rows * h - gap * (rows - 1)) / 2
      return Array.from({ length: 4 }, (_, i) => ({
        x: left + (i % columns) * (w + gap),
        y: top + Math.floor(i / columns) * (h + gap),
        wide: w,
        high: h,
      }))
    }
    const [row, square] = [fit(4, 1), fit(2, 2)]
    return row[0].wide >= square[0].wide ? row : square
  }

  return {
    scenes,
    show: (q, seconds) => {
      const { lab, straps } = extras
      const { scene, next, pass } = place(q, scenes)
      const inRoom = q < 4
      const person = lab && inRoom ? smooth(span(q, 1.1, 1.8)) : 0
      const solid = lab
        ? 1 - smooth(span(q, 3, 3.45)) * (1 - smooth(span(q, 5.5, 5.95)))
        : 1
      const seen = (i: number): number =>
        lab
          ? smooth(span(q, 3.4 + 0.1 * i, 3.68 + 0.1 * i)) *
            (1 - smooth(span(q, 5.02, 5.42)))
          : 0
      const watched = lab && q > 3.4 && q < 5.42

      if (lab) device.copy(lab.at(calm ? STILL : seconds))
      if (!lab || !inRoom) device.identity()
      kit.root.matrixAutoUpdate = false
      kit.root.matrix.copy(device)
      kit.root.matrixWorldNeedsUpdate = true

      if (lab && q < 2)
        stage.look(between(carried(views[0], device), views[1], smooth(pass)))
      else if (lab && q < 5.5) stage.look(inRoom ? views[1] : views[3])
      else if (!lab && scene < 3)
        stage.look(
          between(
            views[scene === 0 ? 0 : 2],
            views[next === 0 ? 0 : next === 3 ? 3 : 2],
            smooth(pass)
          )
        )
      else stage.look(between(views[scene], views[next], smooth(pass)))
      stage.fade(solid, lab?.outside, person)
      stage.after(
        watched ? (room, high) => lab.pictures(boxes(room), seen, high) : null
      )

      const cm = scene === 4 ? size(playing(q, 4)) : DRAWN
      const bends = straps !== undefined && q > 7.5 && q < 9.4
      if (straps) {
        straps.root.visible = bends
        if (bends) bend(cm)
      }
      const battery =
        q < 5.4 || q > 7 ? 0 : 1 - smooth(span(playing(q, 3), 0.12, 0.72))
      const alone = smooth(span(q, 9.05, 9.6))
      const spread = smooth(span(q, 9.35, 10.1))
      for (const name of names) {
        const printed = PRINTED[name]
        const back = PLAN.groups[name] === 'rear' ? -BACK * (cm - DRAWN) : 0
        const pose = printed
          ? moved(name, [
              printed[0] * spread,
              printed[1] * spread,
              printed[2] * spread + back,
            ])
          : name === 'bank'
            ? moved(name, [-OUT * battery, 0, back])
            : back
              ? moved(name, [0, 0, back])
              : at(name)
        put(kit, name, {
          ...pose,
          alpha: bends && BENDS.test(name) ? 0 : printed ? 1 : 1 - alone,
        })
      }
      return !calm && (person > 0 || Boolean(watched))
    },
  }
}
