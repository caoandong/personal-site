import { ease, span } from './ease'
import type { Kit } from './kit'
import type { Model } from './model'
import { SIDE } from './pad'
import { GONE, HERE, type Id, type Put, type Scene, sight } from './story'
import { makeBall, makeSample } from './touch'

/** what the finished glove consists of. Everything else is only seen while something is being built */
const WORN = new Set([
  'glove',
  'flex',
  'ribbon',
  'parts',
  'joint',
  'black',
  'cover',
  'cap',
  'thread',
  'hold',
  'shield',
  'sleeve',
  'front',
  'cable',
  'plug',
  'usb',
  'strap',
])
/** the finished glove */
export const finished = ({ kind }: Id): Put => (WORN.has(kind) ? HERE : GONE)

const isGlove = ({ kind }: Id): boolean => kind === 'glove'
const PALM = [0.12, -0.22, -0.95] as const
const BACK = [-0.35, -0.5, 0.9] as const
const BACK_UP = [0, 1, 0.1] as const

/** the order in which the pads are named, from the thumb to the heel of the hand */
export const allPads = (kit: Kit) =>
  [...kit.strips.values()].flatMap(({ pads }) => pads)

export const tour = (
  kit: Kit,
  model: Model,
  calm: boolean
): readonly Scene[] => {
  const ball = makeBall(kit)
  const sample = makeSample(model)
  kit.add('ball', ball.piece)
  kit.add('sample', sample.piece)
  const pads = allPads(kit)
  const values = new Float32Array(SIDE * SIDE)

  const rolling: Omit<Scene, 'look'> = {
    put: (id) => (id.kind === 'ball' ? HERE : finished(id)),
    live: (_, seconds, share) => {
      ball.roll(calm ? 4.2 : seconds, share)
      return !calm
    },
  }
  const many: Omit<Scene, 'look'> = {
    put: finished,
    // one pad after the other, from the thumb to the heel of the hand
    live: (p, _, share) => {
      pads.forEach((pad, k) => {
        const t = span(p, 0.06, 0.94) * (pads.length + 1.5) - k
        const light = 0.75 * (ease(t, 0, 0.6) - ease(t, 1.1, 2.3))
        pad.press(values.fill(share * light))
      })
      return false
    },
  }
  const close: Omit<Scene, 'look'> = {
    put: ({ kind }) => (kind === 'sample' ? HERE : GONE),
    live: (_, seconds) => {
      sample.show(calm ? undefined : seconds)
      return !calm
    },
  }
  const chips: Omit<Scene, 'look'> = {
    put: (id, p) =>
      id.kind === 'cap'
        ? { alpha: 1 - 0.86 * ease(p, 0.15, 0.55) }
        : finished(id),
  }
  const cable: Omit<Scene, 'look'> = { put: finished }

  return [
    { ...rolling, look: sight(rolling, isGlove, PALM, { room: 1.04 }) },
    { ...many, look: sight(many, isGlove, PALM, { room: 1.04 }) },
    {
      ...close,
      look: sight(close, ({ kind }) => kind === 'sample', [-0.5, -0.78, 0.62], {
        up: [0, 0, 1],
        room: 1.12,
      }),
    },
    {
      ...chips,
      look: sight(
        chips,
        ({ kind, who }) => kind === 'cap' && /index|middle|ring/.test(who),
        [-0.3, -0.42, 0.9],
        { up: BACK_UP, room: 1.1 }
      ),
    },
    { ...cable, look: sight(cable, isGlove, BACK, { up: BACK_UP }) },
  ]
}
