import { Vector3 } from 'three'
import { smooth, span } from '../../fisheye-head-recorder/three/ease'
import type { Device, Put } from './device'
import { FINISHED } from './device'
import {
  ALL,
  come,
  COVER,
  LID,
  opened,
  type Scene,
  scene,
  screw,
  starts,
} from './scenes'

/** mm that the cover is above the recorder box when it is open, that the power bank is drawn out to be seen, and that it stands beside the box */
const [HIGH, OUT, BESIDE] = [54, 96, 122]

/** The recorder box opens: its two screws go out below, the cover comes off its hooks and rises. 0: shut, 1: open */
const uncovered = (name: string, f: number): Put => {
  if (starts(name, 'long_screw'))
    return screw(1 - span(f, 0, 0.5), [0, 1], [0, 0, -1], 58, 12, 6)
  return COVER.includes(name)
    ? {
        at: new Vector3(
          0,
          -0.95 * smooth(span(f, 0.46, 0.56)),
          HIGH * smooth(span(f, 0.54, 1))
        ),
      }
    : {}
}
const WHOLE = ['strap', 'base', 'cover', 'lid']

/** The finished recorder and what is in it, one scene for every text */
export const makeTour = (device: Device): readonly Scene[] => [
  scene({
    base: FINISHED,
    about: ALL,
    looks: [
      { from: [0.7, 0.6, 0.4], up: [0, 0, 1], about: WHOLE, room: 1.04 },
      {
        from: [0.46, 0.76, 0.46],
        up: [0, 0, 1],
        about: WHOLE,
        room: 1.04,
        when: [0, 1],
      },
    ],
  }),
  scene({
    base: FINISHED,
    about: ALL,
    move: (name, p) =>
      LID.includes(name)
        ? opened(device, name, span(p, 0.1, 0.7))
        : uncovered(name, span(p, 0.1, 0.9)),
    looks: [
      {
        from: [0.4, 0.74, 0.54],
        up: [0, 0, 1],
        about: ['base', 'cover', 'tray'],
        room: 1.04,
        at: 1,
      },
    ],
  }),
  scene({
    base: FINISHED,
    about: ALL,
    move: (name, p) =>
      LID.includes(name)
        ? opened(device, name, 1)
        : uncovered(name, 1 - span(p, 0, 0.6)),
    looks: [
      {
        hub: true,
        from: [-0.5, 0.3, 0.8],
        up: [0, 1, 0],
        about: ['tray', 'plug_left', 'plug_right'],
        room: 1.04,
      },
      {
        hub: true,
        from: [-0.2, 0.3, 0.93],
        up: [0, 1, 0],
        about: ['tray', 'plug_left', 'plug_right'],
        room: 1.04,
        when: [0, 1],
      },
    ],
  }),
  scene({
    base: FINISHED,
    about: ALL,
    move: (name, p) =>
      LID.includes(name)
        ? opened(device, name, 1 - span(p, 0, 0.36))
        : name === 'bank'
          ? { ...come(p, [0.12, 0.62], [-1, 0, 0], OUT), alpha: 1 }
          : {},
    looks: [
      {
        from: [-0.3, 0.76, 0.58],
        up: [0, 0, 1],
        about: ['base', 'cover', 'bank'],
        room: 1.06,
        at: 0,
      },
    ],
  }),
  scene({
    base: FINISHED,
    about: ALL,
    looks: [
      { from: [0.16, -0.76, 0.62], up: [0, 0, 1], about: WHOLE, room: 1.04 },
      {
        from: [-0.16, -0.76, 0.62],
        up: [0, 0, 1],
        about: WHOLE,
        room: 1.04,
        when: [0, 1],
      },
    ],
  }),
]

/** what stands beside the title of the assembly, and what beside its last words */
export const makeEnds = (
  device: Device
): Readonly<Record<'first' | 'last', Scene>> => ({
  first: scene({
    base: FINISHED,
    about: ALL,
    move: (name, p) => {
      const f = span(p, 0.1, 1)
      if (name === 'bank')
        return { at: new Vector3(-BESIDE * smooth(span(f, 0, 0.5)), 0, 0) }
      if (!LID.includes(name)) return uncovered(name, f)
      const { at, turn } = opened(device, name, f)
      return { at, turn }
    },
    looks: [
      {
        from: [0.42, 0.76, 0.5],
        up: [0, 0, 1],
        about: ['strap', 'base', 'cover', 'lid', 'bank'],
        room: 1.02,
        at: 1,
      },
    ],
  }),
  last: scene({
    base: FINISHED,
    about: ALL,
    looks: [
      { from: [0.52, 0.72, 0.46], up: [0, 0, 1], about: WHOLE, room: 1.04 },
      {
        from: [0.66, 0.6, 0.44],
        up: [0, 0, 1],
        about: WHOLE,
        room: 1.04,
        when: [0, 1],
      },
    ],
  }),
})
