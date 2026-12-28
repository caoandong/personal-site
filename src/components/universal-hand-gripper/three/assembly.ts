import { LINKAGE } from './travel'
import type { Act } from './acts'
import { breathe, mix } from './ease'
import { momentOf } from './moment'
import { means, offsets, type Rig } from './rig'
import { view, type Triple, type View } from './stage'
import { BLANK, type Scene } from './story'

/** The steps of the guide beside the model: first the finished tool, then every step, at last the tool again, and its jaws move */

/** tools and the robot's body aren't parts of it */
export const isPart = (name: string): boolean =>
  !/^(hex_key|motor$|robot|own_)/.test(name)

/** some points of these parts, where they are now */
export const cloud = (rig: Rig, names: readonly string[]): number[] =>
  names.flatMap((name) => [...rig.points(name)])

/** the finished tool. live: its jaws open and close */
export const finished = (
  rig: Rig,
  from: Triple,
  { live = false, room = 1.04 } = {}
): Scene => {
  const { travel, shut, drawn } = LINKAGE[rig.kit.facts.tool]
  const names = rig.names.filter(isPart)
  return {
    live,
    state: (_, seconds, share) => ({
      stand: {
        open: live
          ? mix(drawn, mix(shut, travel, breathe(seconds)), share)
          : drawn,
      },
      alpha: (name) => (isPart(name) ? 1 : 0),
    }),
    look: (): View => {
      const points = [drawn, ...(live ? [shut, travel] : [])].flatMap(
        (open) => {
          rig.arrange({ open })
          return cloud(rig, names)
        }
      )
      return view(from, [1, 0, 0], points, room)
    },
  }
}

const stepOf = (rig: Rig, act: Act): Scene => {
  const { come, have, focus, stand, from, up, room } = act
  const names = rig.named([...have, ...come.flatMap(({ parts }) => parts)])
  /** what is new in this step, and what of it is easy to miss */
  const added = new Map(
    names.map((name) => [
      name,
      come.find(({ parts }) => parts.some((part) => means(part, name))),
    ])
  )
  const middle = rig.named(focus ?? come.flatMap(({ parts }) => parts))
  return {
    state: (p) => ({
      ...momentOf(act, p),
      pale: (name) => (added.get(name) ? 0 : 1),
      mark: (name) => (added.get(name)?.small ? 1 : 0),
    }),
    // what the step is about has room in its place, and on the last piece of its way there
    look: () => {
      const ways = [
        come.map(({ lift = 0 }) => lift),
        come.map(() => 0),
      ] as const
      const points = ways.flatMap((away) => {
        rig.arrange(stand?.(away) ?? {}, offsets(come, away))
        return cloud(rig, middle)
      })
      return view(from, up, points, room ?? 1.04)
    },
    fresh: (name) => act.fresh?.some((part) => means(part, name)) ?? false,
  }
}

/** titles: the steps of the guide by their titles, null where a drawing stands in the place of the model */
export const assembly = (
  rig: Rig,
  titles: readonly (string | null)[],
  calm: boolean
): readonly Scene[] => [
  finished(rig, [0.5, 0.78, 0.44]),
  ...titles.map((title): Scene => {
    if (!title) return BLANK
    const act = rig.acts[title]
    if (!act) throw new Error(`no motion for the step “${title}”`)
    return stepOf(rig, act)
  }),
  finished(rig, [0.5, 0.62, 0.6], { live: !calm }),
]
