import { Matrix4, Vector3 } from 'three'
import { breathe, mix, smooth, span } from './ease'
import type { Kit } from './kit'
import { LINKAGE } from './linkage'
import { place, playing, pointsOf, setOpening, type Story } from './story'
import { between, view, type Stage, type View } from './stage'

/** What the handle consists of. On the robot the motor sits in its place, held by the same four screws */
const HANDLE =
  /^(left|right|lever|lever_pin|key|axle|joint_\w+|handle_nut_\d|cable|tag_handle)$/
const INSIDE = /^(crank_pin|roller)$/
const LID = /^(cover|tag_left|tag_right|tag_top)$/
/** mm */
const AWAY = 34
const LID_FAR = 60
const LID_WAY = new Vector3(-0.454, 0, 0.891)

/** the finished tool, seen from five sides */
export const tour = (kit: Kit, stage: Stage, calm: boolean): Story => {
  const names = [...kit.parts.keys()]
  const { drawn, travel, shut: closed } = LINKAGE[kit.tool]
  const cloud = (list: readonly string[], open = drawn): number[] =>
    pointsOf(kit, list, open)
  const whole = cloud(
    names.filter((name) => name !== 'motor' && name !== 'cable')
  )
  const eye = cloud(['camera', 'cover', 'finger_a', 'finger_b'])
  const body = names.filter((name) => name !== 'motor')
  /** jaws closed and wide open, with the cable */
  const all = [...cloud(body, closed), ...cloud(body, travel)]
  const front = body.filter((name) => !HANDLE.test(name) && !INSIDE.test(name))

  const views = [
    // the YAM's far fingertip would touch the window's edge
    view([0.5, 0.78, 0.44], [1, 0, 0], whole, kit.tool === 'yam' ? 1.1 : 1),
    view([0.3, 0.92, 0.32], [1, 0, 0], whole, 1.14),
    view([-0.3, 0.8, 0.56], [1, 0, 0], all),
    view([0.5, 0.4, 0.77], [1, 0, 0], eye, 1.08, whole),
    view([0.42, 0.5, -0.82], [1, 0, 0], cloud(body)),
  ]
  /** the same side, but only what is left when the motor has taken the place of the handle */
  const bare = view(
    [0.3, 0.92, 0.32],
    [1, 0, 0],
    cloud([...front, 'motor']),
    1.25
  )
  const scenes = views.length
  const step = new Matrix4()

  return {
    scenes,
    show: (q, seconds) => {
      const { scene, next, pass } = place(q, scenes)
      const robot = span(playing(q, 1), 0.08, 0.8) * (1 - span(q, 3, 3.95))
      const sight = (i: number): View | undefined => {
        const usual = views[i]
        return i === 1 && usual ? between(usual, bare, smooth(robot)) : usual
      }
      const here = sight(scene)
      const there = sight(next)
      if (here && there) stage.look(between(here, there, smooth(pass)))
      const live = calm
        ? 0
        : smooth(span(q, 3.7, 4.05)) * (1 - smooth(span(q, 5, 5.8)))
      const lift = smooth(span(q, 5.75, 6.5)) * (1 - smooth(span(q, 7, 7.8)))
      const shut = calm ? smooth(span(playing(q, 2), 0.1, 0.8)) : 0
      const put = setOpening(
        kit,
        mix(
          mix(drawn, closed, shut),
          mix(closed, travel, breathe(seconds)),
          live
        )
      )

      for (const name of names) {
        const part = kit.parts.get(name)
        if (!part) continue
        const motor = name === 'motor'
        const swaps = motor || HANDLE.test(name)
        const gone = smooth(span(robot, 0.14, 0.5))
        const come = smooth(span(robot, 0.5, 1))
        const lid = LID.test(name)
        part.fade(
          motor
            ? smooth(span(robot, 0.5, 0.7))
            : name === 'cable'
              ? 1 - smooth(span(robot, 0, 0.14))
              : swaps
                ? 1 - smooth(span(robot, 0.24, 0.48))
                : INSIDE.test(name)
                  ? 1 - smooth(span(robot, 0.4, 0.5))
                  : lid
                    ? 1 - smooth(span(lift, 0.35, 1))
                    : 1
        )
        if (!part.group.visible) continue
        put(name)
        if (swaps)
          part.group.matrix.premultiply(
            step.makeTranslation(
              0,
              0,
              motor ? -AWAY * (1 - come) : -AWAY * gone
            )
          )
        if (lift > 0 && lid)
          part.group.matrix.premultiply(
            step.makeTranslation(LID_WAY.clone().multiplyScalar(LID_FAR * lift))
          )
        part.group.matrixWorldNeedsUpdate = true
      }
      return live > 0
    },
  }
}
