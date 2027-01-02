import { Figure, Leads, Note, Themed } from './Film'

const SCORES = [
  ['0 of 1', 'straight from simulation'],
  ['12 edits', 'from real feedback, in 3\u00a0h\u00a024\u00a0min'],
  ['2 of 2', 'since the last edit'],
]

export function Scores() {
  return (
    <Figure className="mt-8 grid gap-6 sm:grid-cols-3">
      {SCORES.map(([score, about]) => (
        <div key={score}>
          <div className="text-heading text-5xl leading-[1.2] tracking-[-0.02em]">
            {score}
          </div>
          <div className="mt-1.5">{about}</div>
        </div>
      ))}
    </Figure>
  )
}

const WIDE = [600, 470] as const
const PHONE = [342, 268] as const

/** The five numbers the code keeps about the world, drawn on the box. */
export function FiveNumbers() {
  return (
    <Figure className="my-6">
      <div
        role="img"
        aria-label="The open box between two fingertips, with lines for its position, its turn and the angle of the lid."
      >
        <div className="relative mx-auto aspect-[600/470] max-w-[600px] max-sm:hidden">
          <Themed name="world-wide" />
          <Leads
            size={WIDE}
            lines={[
              {
                points: [
                  [84, 168],
                  [140, 210],
                ],
                dot: true,
              },
              {
                points: [
                  [430, 196],
                  [372, 176],
                ],
                dot: true,
              },
            ]}
          />
          <Note at={[457.8, 396.4]} size={WIDE}>
            x
          </Note>
          <Note at={[82.7, 407.3]} size={WIDE} anchor="right">
            y
          </Note>
          <Note at={[132.5, 424.3]} size={WIDE}>
            turn
          </Note>
          <Note at={[80, 157]} size={WIDE} anchor="right">
            lid angle
          </Note>
          <Note at={[434, 187]} size={WIDE}>
            what the fingers hold
          </Note>
        </div>
        <div className="relative aspect-[342/268] sm:hidden">
          <Themed name="world-phone" />
          <Note at={[256.8, 230.7]} size={PHONE}>
            x
          </Note>
          <Note at={[50, 227.7]} size={PHONE} anchor="right">
            y
          </Note>
          <Note at={[71.1, 238.9]} size={PHONE}>
            turn
          </Note>
        </div>
      </div>
    </Figure>
  )
}

const MATTERED = [
  {
    name: 'Mattered more than it looked',
    things: [
      'How hard the latch holds',
      'The shape of the fingertip',
      'How far the walls bend',
      'The robot’s own limits',
    ],
  },
  {
    name: 'Mattered less',
    things: [
      'Realistic rendering',
      'The overhead camera',
      'Exact friction, once a finger is underneath',
    ],
  },
]

export function WhatMattered() {
  return (
    <Figure className="mt-4 mb-0 grid gap-x-12 gap-y-6 sm:grid-cols-2">
      {MATTERED.map(({ name, things }) => (
        <div key={name}>
          <div className="mb-2">{name}</div>
          <div className="text-body text-xl leading-relaxed">
            {things.map((thing) => (
              <div key={thing}>{thing}</div>
            ))}
          </div>
        </div>
      ))}
    </Figure>
  )
}
