import { smooth, span } from './ease'
import type { Kit } from './kit'
import { blend, cloud, motionOf, PLAN, put, STEPS, type Pose } from './motion'
import { between, view, type Stage, type View } from './stage'
import { place, playing, type Story } from './story'

/** Scene 0 is the device pulled apart, scenes 1 to n build it, the last one shows it finished. */
export const assembly = (kit: Kit, stage: Stage): Story => {
  const motion = motionOf(kit)
  const names = [...kit.bodies.keys()]
  const scenes = STEPS + 2
  const last = scenes - 1
  const whole = view(
    [0.5, 0.42, 0.8],
    [0, 1, 0],
    cloud(kit, names, (name) => motion.apart(name, 1))
  )
  const done = view(
    [0.62, 0.42, 0.8],
    [0, 1, 0],
    cloud(kit, names, (name) => motion.apart(name, 0)),
    1.04
  )

  /** what scene s looks like, `f` of the way through */
  const poseAt = (name: string, s: number, f: number): Pose =>
    s === 0
      ? motion.apart(name, 1 - 0.1 * f)
      : s === last
        ? motion.apart(name, 0)
        : motion.at(name, s - 1, f)
  const viewAt = (s: number, f: number): View =>
    s === 0 ? whole : s === last ? done : motion.view(s - 1, f)

  /** Work goes on from one scene to the next if a part stays in the picture. If none does, one picture goes before the other comes */
  const goesOn = Array.from({ length: scenes - 1 }, (_, s) => {
    const next = s + 1 === last ? undefined : PLAN.steps[s]
    const now = PLAN.steps[s - 1]
    return (
      !now || !next || Object.keys(next.show).some((name) => name in now.show)
    )
  })

  return {
    scenes,
    show: (q) => {
      const { scene, next, pass } = place(q, scenes)
      const f = playing(q, scene)
      const joined = goesOn[scene] ?? true
      if (pass === 0) stage.look(viewAt(scene, f))
      else if (joined)
        stage.look(
          between(
            viewAt(scene, 1),
            viewAt(next, 0),
            smooth(scene === 0 ? span(pass, 0.25, 1) : pass)
          )
        )
      else stage.look(pass < 0.5 ? viewAt(scene, 1) : viewAt(next, 0))

      for (const name of names) {
        const here = poseAt(name, scene, f)
        if (pass === 0) {
          put(kit, name, here)
          continue
        }
        const there = poseAt(name, next, 0)
        if (joined) {
          // the device pulled apart: first the parts go that are not needed yet, then the others move
          const amount =
            scene === 0
              ? there.alpha
                ? smooth(span(pass, 0.25, 1))
                : smooth(span(pass, 0, 0.4))
              : smooth(pass)
          put(kit, name, blend(here, there, amount))
        } else {
          const now = pass < 0.5 ? here : there
          put(kit, name, {
            ...now,
            alpha: now.alpha * smooth(Math.abs(2 * pass - 1)),
          })
        }
      }
      return false
    },
  }
}
