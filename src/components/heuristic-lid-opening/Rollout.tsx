'use client'

import { useState, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import {
  Choice,
  Clock,
  Film,
  Figure,
  PlayButton,
  Speeds,
  usePlayer,
} from './Film'
import { Handle, Track } from './Track'
import { TRIALS } from './trials'

/** A run of the robot on film. */
export interface Run {
  /** What its films are called. */
  name: string
  seconds: number
  /** Where the films start, a little before it gets interesting. */
  at: number
  /** What the same moves do in the simulator, where that is worth a word. */
  simulated?: string
}

const SPEEDS = { 'real time': 1, '4× speed': 4 }

const VIEWS = ['real robot', 'simulator', 'both'] as const
export type View = (typeof VIEWS)[number]

/**
 * Six places of one size, in two columns or three. The camera over the table takes four of them, or
 * one when the simulator's films stand beside the real ones.
 */
const PLACES =
  'grid grid-cols-2 grid-rows-3 gap-2 @2xl:grid-cols-3 @2xl:grid-rows-2'
const CAMERAS = [
  {
    camera: 'overview',
    from: 'over the table',
    place: 'col-span-2 col-start-1 row-span-2 row-start-1 aspect-auto!',
  },
  {
    camera: 'left',
    from: 'the left wrist',
    place: 'col-start-1 row-start-3 @2xl:col-start-3 @2xl:row-start-1',
  },
  {
    camera: 'right',
    from: 'the right wrist',
    place: 'col-start-2 row-start-3 @2xl:col-start-3 @2xl:row-start-2',
  },
]

/**
 * One run on the robot's three cameras, in step. The simulator made the same moves, and its films
 * cover the real ones or stand beside them.
 */
export function Rollout({
  run: { name, seconds, at, simulated },
  what,
  view,
  onView,
  moments = [],
  children,
}: {
  run: Run
  /** What happens in it, for readers who cannot see it. */
  what: string
  view: View
  onView: (view: View) => void
  /**
   * What the real robot does when, named on the line below the films. The class can move a name away
   * from its neighbour.
   */
  moments?: readonly (readonly [
    second: number,
    name: string,
    className?: string,
  ])[]
  children?: ReactNode
}) {
  const player = usePlayer()
  const covered = view === 'simulator'
  const both = view === 'both'
  return (
    <div className="@container">
      <div className={cn(PLACES, both && 'grid-flow-col @2xl:grid-flow-row')}>
        <div className="contents" aria-hidden={covered}>
          {CAMERAS.map(({ camera, from, place }) => (
            <Film
              key={camera}
              long
              name={`${name}-${camera}`}
              at={at}
              size={[16, 9]}
              className={cn(
                !both && place,
                // Shows that the simulator is on its way, if that takes a moment.
                covered &&
                  'opacity-40 transition-opacity delay-300 duration-300'
              )}
              label={
                camera === 'overview'
                  ? `Real footage from ${from}. ${what}`
                  : `The same moment from ${from}.`
              }
            />
          ))}
        </div>
        {view !== 'real robot' &&
          CAMERAS.map(({ camera, from, place }) => (
            <Film
              key={camera}
              long
              poster={false}
              name={`${name}-sim-${camera}`}
              at={at}
              size={[16, 9]}
              className={cn(!both && place, covered && 'bg-transparent')}
              label={`The same moves in the simulator, from ${from}.`}
            />
          ))}
      </div>
      <Track
        seconds={seconds}
        at={at}
        label="Time in the film"
        className="h-10"
      >
        <div className="bg-border absolute inset-x-0 top-1/2 h-px" />
        {!covered &&
          moments.map(([second, moment, moved]) => (
            <div
              key={moment}
              className="absolute top-1/2"
              style={{ left: `${(second / seconds) * 100}%` }}
            >
              <div className="absolute -top-[5px] h-[11px] w-px bg-current" />
              <div
                className={cn(
                  'text-muted-foreground absolute top-3 -translate-x-1/2 text-sm leading-none whitespace-nowrap',
                  moved
                )}
              >
                {moment}
              </div>
            </div>
          ))}
        <Handle className="top-1/2 -translate-y-1/2" />
      </Track>
      <div className="flex flex-wrap items-center">
        <PlayButton className="my-0" />
        <Clock from={0} rate={1} at={at} />
        <div className="order-2 min-h-6 basis-full @4xl:order-none @4xl:basis-auto">
          {view === 'real robot'
            ? children
            : (simulated ?? 'The simulator makes the same moves.')}
        </div>
        <Choice
          names={VIEWS}
          chosen={view}
          onChoose={(next) => {
            player.wake()
            onView(next)
          }}
          className="order-1 basis-full @lg:order-none @lg:ml-auto @lg:basis-auto"
        />
        <Speeds choices={SPEEDS} className="ml-auto @lg:ml-10" />
      </div>
    </div>
  )
}

/** Keeps the room of a rollout whose films are still to come. */
export function NoRollout() {
  return (
    <div className="@container">
      <div className={cn(PLACES, 'mb-[152px] @lg:mb-[108px]')}>
        {CAMERAS.map(({ camera, place }) => (
          <div
            key={camera}
            className={cn(
              'border-border flex aspect-video items-center justify-center rounded-lg border',
              place
            )}
          >
            {camera === 'overview' && 'Film to come'}
          </div>
        ))}
      </div>
    </div>
  )
}

/** All of trial 14, in which the robot slips off, tries again and opens the box. */
export function Trial14() {
  const [view, setView] = useState<View>('real robot')
  return (
    <Figure wide>
      <Rollout
        run={TRIALS[13].run!}
        what="In trial 14 the fingers slip off the lid, go back in and fold it flat open."
        view={view}
        onView={setView}
        moments={[
          [50.5, 'slips off', 'max-sm:-translate-x-full'],
          [60, 'pops', 'max-sm:translate-x-0'],
          [81.5, 'flat open'],
        ]}
      >
        Trial 14 from start to finish, on all three cameras.
      </Rollout>
    </Figure>
  )
}
