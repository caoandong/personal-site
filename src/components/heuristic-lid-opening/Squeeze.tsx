'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Caption, Figure, Film, Leads, Note, usePlayer } from './Film'
import { glide, useDrag, useEntrance } from './motion'

const SIZE = [848, 430] as const
/** The film holds one picture for each step of the slider, 20 to the second. */
const STEPS = 40
const SECONDS = 1 / 20
const FIRST = 20
/** How far each wall gives at the last step, where it meets the rack inside. */
const MOST_MM = 1.5

/** The reader squeezes the box. Its front bows out and takes the catch with it. */
export function Squeeze() {
  return (
    <Figure autoplay={false}>
      <Press />
      <Caption>
        Squeeze the sides and the front bows out, which holds the catch tighter.
        The bend is drawn five times larger.
      </Caption>
    </Figure>
  )
}

function Press() {
  const player = usePlayer()
  const stage = useRef<HTMLDivElement>(null)
  const stop = useRef(() => {})
  const [step, setStep] = useState(FIRST)
  const phase = useEntrance(stage)
  const bend = step / STEPS

  const show = useCallback(
    (next: number) => {
      setStep(next)
      player.seek((Math.round(next) + 0.5) * SECONDS)
    },
    [player]
  )

  useEffect(() => {
    if (phase !== 'playing') return
    stop.current = glide([FIRST, 0, STEPS, FIRST], 3.2, show)
    return () => stop.current()
  }, [phase, show])

  function choose(next: number) {
    stop.current()
    show(next)
  }
  const drag = useDrag((along) => choose(along * STEPS))

  return (
    <>
      <div
        ref={stage}
        className="overflow-hidden max-sm:[mask-image:linear-gradient(90deg,transparent,#000_15%)]"
      >
        <div className="relative max-sm:-ml-[24.6%] max-sm:w-[149.1%]">
          <Film
            drawn
            name="squeeze"
            at={(FIRST + 0.5) * SECONDS}
            size={[848, 430]}
            className="pointer-events-none"
            label="The box from above, held by the gripper. Its walls bend as it is squeezed."
          />
          <Leads
            size={SIZE}
            lines={[
              {
                points: [
                  [340, 36],
                  [340, 62],
                ],
              },
              {
                points: [
                  [335, 55],
                  [340, 62],
                  [345, 55],
                ],
              },
              {
                points: [
                  [340, 394],
                  [340, 368],
                ],
              },
              {
                points: [
                  [335, 375],
                  [340, 368],
                  [345, 375],
                ],
              },
              {
                points: [
                  [473.6, 410],
                  [473.6, 347.8 + 19.9 * bend],
                ],
                dot: true,
              },
            ]}
          />
          <Note at={[483.6, 396]} size={SIZE}>
            the catch
          </Note>
        </div>
      </div>
      <div className="text-heading mx-auto mt-2 flex max-w-[560px] items-center gap-5">
        <span aria-hidden>Squeeze</span>
        <div
          {...drag}
          className="relative mx-[7px] h-11 flex-1 cursor-pointer touch-pan-y select-none"
        >
          <input
            type="range"
            min="0"
            max={STEPS}
            step="1"
            value={Math.round(step)}
            aria-label="Squeeze"
            aria-valuetext={millimetres(bend)}
            onChange={(event) => choose(event.target.valueAsNumber)}
            className="peer sr-only"
          />
          <div className="bg-border absolute inset-x-0 top-1/2 h-px" />
          <div
            className="bg-heading absolute top-1/2 left-0 h-0.5 -translate-y-1/2"
            style={{ width: `${bend * 100}%` }}
          />
          <div
            className="bg-heading peer-focus-visible:outline-heading absolute top-1/2 size-3.5 -translate-1/2 rounded-full outline-offset-4 peer-focus-visible:outline-2"
            style={{ left: `${bend * 100}%` }}
          />
        </div>
        <span aria-hidden className="w-14 text-right tabular-nums">
          {millimetres(bend)}
        </span>
      </div>
    </>
  )
}

function millimetres(bend: number) {
  return `${(bend * MOST_MM).toFixed(1)} mm`
}
