'use client'

import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Clock, Film, Figure, PlayButton, Speeds } from './Film'
import { Handle, Track } from './Track'

const SPEEDS = [
  ['real time', 1],
  ['4× speed', 4],
] as const

// Two columns, or three once the wrist cameras can stand beside the large one and share its height.
const CAMERAS = 'grid grid-cols-2 gap-2 @2xl:grid-cols-3'
const LARGE = 'col-span-2 @2xl:row-span-2 @2xl:aspect-auto!'

/** A run of the robot on film. */
export interface Run {
  /** What its films are called. */
  name: string
  seconds: number
  /** Where the films start, a little before it gets interesting. */
  at: number
}

/**
 * One run on the robot's three cameras, in step. The camera over the table is the large one, with
 * the wrists beside it or, where that gets too small, below it.
 */
export function Rollout({
  run: { name, seconds, at },
  what,
  moments = [],
  children,
}: {
  run: Run
  /** What happens in it, for readers who cannot see it. */
  what: string
  /** Named on the line below the films. The class can move a name away from its neighbour. */
  moments?: readonly (readonly [
    second: number,
    name: string,
    className?: string,
  ])[]
  children?: ReactNode
}) {
  return (
    <div className="@container">
      <div className={CAMERAS}>
        <Film
          long
          name={`${name}-overview`}
          at={at}
          size={[16, 9]}
          className={LARGE}
          label={`Real footage of both arms at the table. ${what}`}
        />
        <Film
          long
          name={`${name}-left`}
          at={at}
          size={[16, 9]}
          label="The same moment from the left wrist."
        />
        <Film
          long
          name={`${name}-right`}
          at={at}
          size={[16, 9]}
          label="The same moment from the right wrist."
        />
      </div>
      <Track
        seconds={seconds}
        at={at}
        label="Time in the film"
        className="h-10"
      >
        <div className="bg-border absolute inset-x-0 top-1/2 h-px" />
        {moments.map(([second, moment, moved]) => (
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
      <div className="flex min-h-11 flex-wrap items-center">
        <PlayButton className="my-0" />
        <Clock from={0} rate={1} at={at} />
        <div className="max-sm:order-last max-sm:basis-full">{children}</div>
        <Speeds choices={SPEEDS} />
      </div>
    </div>
  )
}

/** Keeps the room of a rollout whose films are still to come. */
export function NoRollout() {
  return (
    <div className="@container pb-[84px]">
      <div className={CAMERAS}>
        <div
          className={cn(
            'border-border flex aspect-video items-center justify-center rounded-lg border',
            LARGE
          )}
        >
          Film to come
        </div>
        <div className="border-border aspect-video rounded-lg border" />
        <div className="border-border aspect-video rounded-lg border" />
      </div>
    </div>
  )
}

/** All of trial 14, in which the robot slips off, tries again and opens the box. */
export function Trial14() {
  return (
    <Figure wide>
      <Rollout
        run={{ name: 'trial-14', seconds: 96.1, at: 46 }}
        what="In trial 14 the fingers slip off the lid, go back in and fold it flat open."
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
