import { Vector3 } from 'three'
import type { Tool } from '../tools'
import { cloud, finished, isPart } from './assembly'
import { breathe, mix, smooth, span } from './ease'
import type { Rig } from './rig'
import { curve } from './ropes'
import { view } from './stage'
import type { Scene } from './story'
import { LINKAGE } from './travel'

/** The tool from six sides: whole, its jaws, what lies under a soft cap, the camera, the cable, and the same fingers and camera on the robot */

/** what only the hand tool has */
const HANDLE = [
  'left',
  'right',
  'lever',
  'lever_pin',
  'axle',
  'key',
  'joint_screw_*',
  'joint_nut_*',
  'handle_*',
  'tail_*',
  'cord',
  'usb_plug',
  'tape',
  'roller',
  'crank_pin',
  'bearing',
  'tag_handle',
]
const HAND: Readonly<Record<Tool, readonly string[]>> = {
  piper: HANDLE,
  metal: [...HANDLE, 'bar', 'plate_*', 'link_*', 'crank', 'crank_screw_*'],
  yam: [
    ...HANDLE,
    'block',
    'case',
    'case_screw_*',
    'jaw_*',
    'rail_*',
    'carriage_*',
    'link_*',
    'crank',
    'crank_screw_*',
    'finger_a',
    'finger_b',
    'finger_screw_*',
    'finger_nut_*',
  ],
}
/** The parts of the hand tool that have the shape and the place of the robot's own: they stay until those are there. With its jaws, on the YAM also what the jaws slide on */
const COPY = /^((finger|jaw|plate)_|(block|rail_\d|carriage_\d)$|rail_screw_)/
/** the parts of the robot that come in the same place */
const OWN: Readonly<Record<Tool, RegExp>> = {
  piper: /^own_/,
  metal: /^own_/,
  yam: /^(own_|robot)/,
}
/** hidden behind the front, and in the way of its screws: gone before anything moves */
const HIDDEN = /^link_/
/** how far the handle goes away and the robot comes, mm */
const AWAY = 34
/** the soft cap of finger B with all that lies under it, pulled apart, mm */
const APART: Readonly<Record<string, number>> = {
  film_1: 22,
  cap_1: 46,
  board_screw_1: 64,
}
/** this finger with everything on it */
const FINGER_B =
  /^((finger|dot|lead|sleeve|wire|finger_tie|board_plug|box_plug)_b|(board|film|cap|board_screw)_1$)/

export const tour = (rig: Rig, calm: boolean): readonly Scene[] => {
  const { tool } = rig.kit.facts
  const { drawn, travel, shut } = LINKAGE[tool]
  const names = rig.names.filter(isPart)
  const robot = rig.names.filter((name) => /^(motor$|robot|own_)/.test(name))
  const onlyHand = new Set(rig.named(HAND[tool]))
  /** the jaws open and close by themselves */
  const moving = (seconds: number, share: number, rest: number): number =>
    mix(rest, mix(shut, travel, breathe(seconds)), calm ? 0 : share)
  const alpha = (name: string): number => (isPart(name) ? 1 : 0)

  /** both ends of what the jaws do */
  const swept = (list: readonly string[]): number[] =>
    [shut, travel].flatMap((open) => {
      rig.arrange({ open })
      return cloud(rig, list)
    })

  /** the cable of the camera box runs back along the arm */
  const along = (() => {
    const { way, mouth } = rig.cables.usb
    return curve([
      ...way.slice(0, Math.round(mouth * 0.62)),
      ...(
        [
          [44, 2, -44],
          [43, 2, -62],
          [43, 2, -90],
          [44, 2, -130],
          [44, 2, -180],
        ] as const
      ).map(([x, y, z]) => new Vector3(x, y, z)),
    ])
  })()

  return [
    finished(rig, [0.5, 0.78, 0.44]),

    {
      live: !calm,
      state: (p, seconds, share) => ({
        stand: {
          open: calm
            ? mix(drawn, travel, smooth(p))
            : moving(seconds, share, drawn),
        },
        alpha,
      }),
      look: () => view([0.32, 0.8, 0.5], [1, 0, 0], swept(names), 1.02),
    },

    {
      state: (p) => {
        const far = smooth(span(p, 0.05, 0.6))
        return {
          stand: { open: travel },
          off: (name) =>
            name in APART ? new Vector3(0, APART[name] * far, 0) : undefined,
          alpha,
          pale: (name) => (FINGER_B.test(name) ? 0 : far),
        }
      },
      look: () => {
        const points = [0, 1].flatMap((far) => {
          rig.arrange({ open: travel }, (name) =>
            name in APART ? new Vector3(0, APART[name] * far, 0) : undefined
          )
          return cloud(rig, ['finger_b', ...Object.keys(APART)])
        })
        return view([0.8, 0.5, 0.36], [1, 0, 0], points, 1.12)
      },
    },

    {
      live: !calm,
      state: (_, seconds, share) => ({
        stand: { open: moving(seconds, share, drawn) },
        alpha,
      }),
      look: () =>
        view(
          [0.66, 0.3, 0.72],
          [1, 0, 0],
          swept(rig.named(['camera', 'cover', 'dot_*', 'cap_*'])),
          1.06
        ),
    },

    {
      state: () => ({ stand: { open: drawn }, alpha }),
      look: () => {
        rig.arrange({ open: drawn })
        return view([0.36, 0.74, -0.58], [1, 0, 0], cloud(rig, names), 1.04)
      },
    },

    {
      state: (p) => {
        const s = span(p, 0.05, 0.8)
        const gone = smooth(span(s, 0, 0.5))
        const come = smooth(span(s, 0.4, 1))
        // in one place: first the new one comes, then the old one goes
        const own = smooth(span(s, 0.38, 0.62))
        const old = 1 - smooth(span(s, 0.62, 0.86))
        const copied = (name: string): boolean =>
          onlyHand.has(name) && COPY.test(name)
        return {
          stand: {
            open: drawn,
            ...(s > 0 && { lie: { usb: along } }),
          },
          off: (name) =>
            onlyHand.has(name)
              ? new Vector3(0, 0, copied(name) ? 0 : -AWAY * gone)
              : robot.includes(name) && !OWN[tool].test(name)
                ? new Vector3(0, 0, -AWAY * (1 - come))
                : undefined,
          alpha: (name) =>
            onlyHand.has(name)
              ? copied(name)
                ? old
                : HIDDEN.test(name)
                  ? 1 - smooth(span(s, 0, 0.12))
                  : 1 - gone
              : robot.includes(name)
                ? OWN[tool].test(name)
                  ? own
                  : come
                : alpha(name),
        }
      },
      look: () => {
        rig.arrange({ open: drawn })
        const kept = names.filter((name) => !onlyHand.has(name))
        return view(
          [0.4, 0.82, 0.4],
          [1, 0, 0],
          cloud(rig, [...kept.filter((name) => name !== 'usb'), ...robot]),
          1.1
        )
      },
    },
  ]
}
