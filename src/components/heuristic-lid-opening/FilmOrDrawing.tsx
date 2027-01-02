'use client'

import { useEffect, useRef } from 'react'
import { Caption, Figure, Film } from './Film'
import { glide, useDrag, useEntrance } from './motion'

const MIDDLE = 50

/** One moment, filmed on the left of a line and drawn on its right. The reader moves the line. */
export function FilmOrDrawing() {
  const stage = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)
  const stop = useRef(() => {})
  const phase = useEntrance(stage)

  function place(percent: number) {
    stage.current!.style.setProperty('--line', `${percent}%`)
    range.current!.value = String(percent)
  }

  // It starts as plain film. The line then comes in from the right, so it is clear that it moves.
  useEffect(() => {
    if (phase === 'waiting') place(94)
    if (phase !== 'playing') return
    stop.current = glide([94, 94, MIDDLE], 2, place)
    return () => stop.current()
  }, [phase])

  const drag = useDrag((along) => {
    stop.current()
    place(along * 100)
  })

  return (
    <Figure>
      <div
        ref={stage}
        {...drag}
        className="relative cursor-ew-resize touch-pan-y overflow-hidden rounded-lg select-none"
        style={{ '--line': `${MIDDLE}%` } as React.CSSProperties}
      >
        <div className="pointer-events-none">
          <Film
            name="lid-film"
            at={7.667}
            label="Real footage from the left wrist camera while the lid opens."
          />
          <Film
            drawn
            name="lid"
            at={7.667}
            label="The same view as a line drawing."
            className="bg-background absolute inset-0 [clip-path:inset(0_0_0_var(--line))]"
          />
        </div>
        <input
          ref={range}
          type="range"
          min="0"
          max="100"
          step="1"
          defaultValue={MIDDLE}
          aria-label="Move between footage and drawing"
          onChange={(event) => {
            stop.current()
            place(event.target.valueAsNumber)
          }}
          className="peer sr-only"
        />
        <div className="bg-heading absolute inset-y-0 left-(--line) -ml-px w-0.5" />
        <div className="border-heading bg-background text-heading peer-focus-visible:outline-heading absolute top-1/2 left-(--line) flex size-11 -translate-1/2 items-center justify-center rounded-full border-2 outline-offset-2 peer-focus-visible:outline-2">
          <svg width="20" height="10" viewBox="0 0 20 10" aria-hidden>
            <path
              d="M5 1 1 5l4 4M15 1l4 4-4 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
        </div>
      </div>
      <Caption play>
        Drag the line. The simulator only needs what is drawn: the shapes, the
        joints and the places they touch.
      </Caption>
    </Figure>
  )
}
