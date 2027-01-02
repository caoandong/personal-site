'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/utils'
import {
  Caption,
  Clock,
  Diff,
  Figure,
  Film,
  Leads,
  Note,
  Themed,
  usePlayer,
} from './Film'
import { Rollout, type Run, type View } from './Rollout'
import styles from './figures.module.css'

/** The robot opens the box, filmed and drawn. Both follow the log of trial 14. */
export function Opening() {
  const at = 5.6
  return (
    <Figure wide className="mt-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Film
            eager
            name="opening-film"
            at={at}
            label="Real footage from the camera on the left wrist. The right gripper opens the lid of a pipette tip box and the yellow tips appear."
          />
          <Caption play clock={<Clock from={46.65} rate={4.072} at={at} />}>
            The real robot, four times faster.
          </Caption>
        </div>
        <div>
          <Film
            drawn
            eager
            name="opening"
            at={at}
            label="The same moment as a line drawing of both robot arms around the box."
          />
          <Caption>The same seconds, redrawn from its log.</Caption>
        </div>
      </div>
    </Figure>
  )
}

/** A fingernail opens the lid. The gripper slides off the same tab. */
export function NailAndGripper() {
  const nail = 'A fingernail hooks the black tab and the lid comes up.'
  const gripper = 'The gripper closes on the same tab and slides off.'
  return (
    <Figure>
      <div className="grid gap-x-4 gap-y-6 sm:grid-cols-2">
        <div>
          <Film drawn name="nail" at={2} size={[416, 306]} label={nail} />
          <Caption play>{nail}</Caption>
        </div>
        <div>
          <Film drawn name="gripper" at={2} size={[416, 306]} label={gripper} />
          <Caption>{gripper}</Caption>
        </div>
      </div>
    </Figure>
  )
}

const TRIES = 17
const OPENED = 2

/** The tries of Astra's that are on film, by their place in the row. */
const FILMED: Record<number, { name: string; what: string; run: Run }> = {
  0: {
    name: 'lifted',
    what: 'Astra lifted the whole box.',
    run: { name: 'astra-00', seconds: 65.1, at: 30 },
  },
  8: {
    name: 'missed',
    what: 'Astra missed the tab three times.',
    run: { name: 'astra-08', seconds: 90.1, at: 72 },
  },
  11: {
    name: 'jammed',
    what: 'Astra jammed the tab.',
    run: { name: 'astra-11', seconds: 52.1, at: 30 },
  },
  16: {
    name: 'slipped',
    what: 'Astra squeezed too hard and slipped.',
    run: { name: 'astra-16', seconds: 90.1, at: 78 },
  },
}

/** All 17 of Astra's own tries as small boxes, and four of them on film. */
export function SeventeenTries() {
  const [chosen, setChosen] = useState(0)
  const [view, setView] = useState<View>('real robot')
  const { what, run } = FILMED[chosen]
  return (
    <Figure wide>
      <fieldset className={styles.tries}>
        <legend className="sr-only">
          Astra’s 17 tries. Only the third opened the box.
        </legend>
        {Array.from({ length: TRIES }, (_, i) => {
          const film = FILMED[i]
          if (!film)
            return (
              <div key={i} className={styles.try}>
                <Box open={i === OPENED} />
                {i === OPENED && <span>opened</span>}
              </div>
            )
          return (
            <label key={i} className={cn(styles.try, 'cursor-pointer')}>
              <input
                type="radio"
                name="astra"
                checked={i === chosen}
                onChange={() => setChosen(i)}
                aria-label={`Try ${i + 1}. ${film.what}`}
                className="peer sr-only"
              />
              <Box open={false} />
              <span className="peer-checked:text-heading peer-focus-visible:outline-heading rounded-sm underline underline-offset-[5px] outline-offset-2 peer-checked:decoration-2 peer-focus-visible:outline-2">
                {film.name}
              </span>
            </label>
          )
        })}
      </fieldset>
      <div className="mt-3 mb-6">
        Astra’s 17 tries. One opened. Tap a name to see it.
      </div>
      <Rollout key={chosen} run={run} what={what} view={view} onView={setView}>
        {what}
      </Rollout>
    </Figure>
  )
}

/** A small box, shut or open. Both stand on the same spot. */
export function Box({
  open,
  className,
}: {
  open: boolean
  className?: string
}) {
  return (
    <div className={cn('relative aspect-[367/402]', className)}>
      <Themed name={open ? 'box-open' : 'box-shut'} />
    </div>
  )
}

/** In the simulator one camera error moved the box and the plate alike. */
export function Plate() {
  const inSim =
    'In the simulator one camera error moved both, so the plate gave the box away.'
  const onTable = 'On the real table nobody measures the plate.'
  return (
    <Figure>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="relative">
            <Film
              drawn
              name="plate-sim"
              at={2.4}
              size={[416, 352]}
              label={inSim}
            />
            <CameraNote />
          </div>
          <Caption play>{inSim}</Caption>
        </div>
        <div>
          <Film
            drawn
            name="plate-real"
            at={2.4}
            size={[416, 352]}
            label={onTable}
          />
          <Caption>{onTable}</Caption>
        </div>
      </div>
    </Figure>
  )
}

/** Comes and goes with the dashed outlines of the film under it. */
function CameraNote() {
  const player = usePlayer()
  const ref = useRef<HTMLDivElement>(null)
  useEffect(
    () =>
      player.onTime((time) => {
        const shown = Math.min((time - 1) / 0.4, (3.8 - time) / 0.4)
        ref.current!.style.opacity = String(Math.min(1, Math.max(0, shown)))
      }),
    [player]
  )
  const size = [416, 352] as const
  return (
    <div ref={ref} className="pointer-events-none absolute inset-0">
      <Leads
        size={size}
        lines={[
          {
            points: [
              [70.6, 260],
              [112.6, 214],
            ],
            dot: true,
          },
        ]}
      />
      <Note at={[0, 264]} size={size}>
        where the camera
        <br />
        says it is
      </Note>
    </div>
  )
}

/** All hundred boxes open in simulation while the real hand pushes its box away. */
export function HundredAndOne() {
  return (
    <Figure wide>
      <div className="grid gap-x-4 gap-y-6 md:grid-cols-3">
        <div>
          <Film
            drawn
            name="hundred"
            at={4.2}
            crop="object-[50%_42%]"
            label="A hundred small boxes open one after another."
          />
          <Caption>In simulation: 100&nbsp;of&nbsp;100.</Caption>
        </div>
        <div>
          <Film
            name="trial-01"
            at={4.2}
            label="Real footage of trial 1. The left hand pushes the box away."
          />
          <Caption play>First try on the real robot: 0&nbsp;of&nbsp;1.</Caption>
        </div>
        <div>
          <Film
            drawn
            name="shove"
            at={4.2}
            label="Drawing of the hand pushing the box 4 cm."
          />
          <Caption>
            It came down 7.2&nbsp;mm off, with 3.9&nbsp;mm to spare, and pushed
            the box 4&nbsp;cm.
          </Caption>
        </div>
      </div>
    </Figure>
  )
}

/** The same tab, gripped sideways and then with the wrist turned 90 degrees. */
export function QuarterTurn() {
  return (
    <Figure>
      <div className="grid gap-x-4 gap-y-8 sm:grid-cols-2">
        <div>
          <Film
            name="sideways-film"
            at={2.867}
            clock="sideways"
            label="Real footage of trial 10. The fingers slide off the tab."
          />
          <Film
            drawn
            name="sideways"
            at={2.867}
            clock="sideways"
            size={[416, 300]}
            className="mt-4"
            label="Drawing of the same grip, sideways."
          />
          <Caption play>Trial 10. Sideways, it slid off.</Caption>
        </div>
        <div>
          <Film
            name="turned-film"
            at={2.867}
            clock="turned"
            label="Real footage of trial 14 from the right wrist. The lid opens."
          />
          <Film
            drawn
            name="turned"
            at={2.867}
            clock="turned"
            size={[416, 300]}
            className="mt-4"
            label="Drawing of the same moment, with the wrist turned."
          />
          <Caption>Trial 14. Turned 90°, one finger fits underneath.</Caption>
          <Diff
            className="mt-3"
            before='"latch_roll_deg": 0'
            after='"latch_roll_deg": 90'
          />
        </div>
      </div>
    </Figure>
  )
}
