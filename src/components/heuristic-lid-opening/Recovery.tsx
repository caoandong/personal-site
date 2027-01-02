'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import { Clock, Figure, Film, PlayButton, usePlayer } from './Film'
import { useDrag } from './motion'

/** The film shows seconds 46.65 to 64.57 of trial 14, 15 pictures to the second. */
const FROM = 46.653
const RATE = 3.054
const LENGTH = 88 / 15
const FIRST = 5.2

/**
 * The gap between the right gripper's fingers during the film, from the robot's log. Across is the
 * share of the film's time, and down is the share from 48 mm to 17 mm. The line is thick while the
 * motor feels more than 1 N·m of resistance.
 */
const GAP = [
  { points: '0,10.5 3.89,10 5.95,14.8 7.24,45.8 7.85,52.6' },
  {
    points:
      '7.85,52.6 8.47,54.2 13.21,54.5 13.77,55.2 15.05,55.2 15.61,58.1 16.89,58.7 17.51,84.2',
    firm: true,
  },
  {
    points:
      '17.51,84.2 18.12,89 22.47,89 24.37,81.6 26.94,17.4 27.55,12.6 28.17,11.3 29.23,10.6 57.69,10.3 59.59,16.1 60.2,31 60.87,45.2 61.49,51.9',
  },
  {
    points:
      '61.49,51.9 62.16,53.2 68.41,53.5 69.02,53.9 69.63,55.5 71.53,55.5 74.71,58.4 93.13,58.4 93.74,73.2',
    firm: true,
  },
  { points: '93.74,73.2 94.36,88.1 94.92,89 98.43,89 100,81.9' },
]

/** The film, the drawing and the finger gap of the recovery, all on one clock. */
export function Recovery() {
  return (
    <Figure wide>
      <div className="grid gap-4 sm:grid-cols-2">
        <Film
          name="recovery-film"
          at={FIRST}
          label="Real footage of trial 14 from the left wrist. The fingers slip off the lid, back out and try again."
        />
        <Film
          drawn
          name="recovery"
          at={FIRST}
          label="Drawing of the same moment."
        />
      </div>
      <Timeline />
      <div className="mt-5 flex items-center">
        <PlayButton className="my-0" />
        <Clock from={FROM} rate={RATE} at={FIRST} />
        <Speed />
      </div>
      <div className="mt-1">
        Trial 14. The line is the gap between the fingers, thick when something
        pushes back. Drag it.
      </div>
    </Figure>
  )
}

function Timeline() {
  const player = usePlayer()
  const chart = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)

  useEffect(
    () =>
      player.onTime((time) => {
        const share = Math.min(1, time / LENGTH)
        chart.current!.style.setProperty('--now', `${share * 100}%`)
        range.current!.value = String(share)
      }),
    [player]
  )

  const drag = useDrag(
    (along) => player.seek(along * LENGTH),
    (held) => player.hold(held)
  )

  return (
    <div
      ref={chart}
      {...drag}
      className="text-heading relative mt-7 h-[130px] cursor-ew-resize touch-pan-y select-none sm:h-[150px]"
      style={{ '--now': `${(FIRST / LENGTH) * 100}%` } as React.CSSProperties}
    >
      <input
        ref={range}
        type="range"
        min="0"
        max="1"
        step="0.01"
        defaultValue={FIRST / LENGTH}
        aria-label="Time in trial 14"
        onChange={(event) => player.seek(event.target.valueAsNumber * LENGTH)}
        className="peer sr-only"
      />
      <div className="absolute inset-x-0 top-[18px] bottom-[22px]">
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label="Gap between the fingers over time. It closes to 31 mm, slips to 20 mm, opens to 45 mm and closes to 30 mm again."
          className="size-full overflow-visible"
        >
          {GAP.map(({ points, firm }) => (
            <polyline
              key={points}
              points={points}
              fill="none"
              stroke="currentColor"
              strokeWidth={firm ? 4 : 1.25}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <Moment at={12.5} gap={54.8} below className="max-sm:-ml-[7px]">
          grips
        </Moment>
        <Moment at={21.2} gap={89} below className="max-sm:hidden">
          holding air
        </Moment>
        <Moment at={23.7} gap={89} below className="sm:hidden">
          air
        </Moment>
        <Moment at={42.1} gap={10.6}>
          backs out
        </Moment>
        <Moment at={76.2} gap={56.5} below>
          grips again<span className="max-sm:hidden">, 2 mm deeper</span>
        </Moment>
        <Moment at={97} gap={58} className="max-sm:hidden">
          lid up
        </Moment>
      </div>
      <div className="absolute inset-y-0 left-(--now) -ml-px w-px bg-current" />
      <div className="peer-focus-visible:outline-heading absolute bottom-0 left-(--now) size-[13px] -translate-x-1/2 translate-y-1/2 rounded-full bg-current outline-offset-4 peer-focus-visible:outline-2" />
    </div>
  )
}

/** Names a moment next to the line, at a share of the time and of the gap's range. */
function Moment({
  at,
  gap,
  below = false,
  className,
  children,
}: {
  at: number
  gap: number
  below?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute -translate-x-1/2 leading-none whitespace-nowrap',
        below ? 'mt-2.5' : '-mt-6',
        className
      )}
      style={{ left: `${at}%`, top: `${gap}%` }}
    >
      {children}
    </div>
  )
}

const SPEEDS = [
  { name: 'real time', speed: 1 / RATE },
  { name: '3× speed', speed: 1 },
]

function Speed() {
  const player = usePlayer()
  const [chosen, setChosen] = useState(1)
  return (
    <div className="ml-auto flex gap-5">
      {SPEEDS.map(({ name, speed }, i) => (
        <button
          key={name}
          type="button"
          aria-pressed={i === chosen}
          onClick={() => {
            setChosen(i)
            player.setSpeed(speed)
          }}
          className={cn(
            'h-11 cursor-pointer underline-offset-[5px]',
            i === chosen && 'text-heading underline'
          )}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
