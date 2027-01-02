'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { usePlayer } from './Film'
import { useDrag } from './motion'

/**
 * A strip as long as the film, which readers drag to move through it. Its children find the
 * current moment in `--now`.
 */
export function Track({
  seconds,
  at,
  label,
  className,
  children,
}: {
  seconds: number
  /** The second at which the film starts. */
  at: number
  label: string
  className?: string
  children: ReactNode
}) {
  const player = usePlayer()
  const strip = useRef<HTMLDivElement>(null)
  const range = useRef<HTMLInputElement>(null)

  useEffect(
    () =>
      player.onTime((time) => {
        const share = Math.min(1, time / seconds)
        strip.current!.style.setProperty('--now', `${share * 100}%`)
        range.current!.value = String(share)
      }),
    [player, seconds]
  )

  // The film starts over at its very end, so stay just short of it.
  const seek = (along: number) => player.seek(Math.min(along, 0.999) * seconds)
  const drag = useDrag(seek, (held) => player.hold(held))

  return (
    <div
      ref={strip}
      {...drag}
      className={cn(
        'text-heading relative cursor-ew-resize touch-pan-y select-none',
        className
      )}
      style={{ '--now': `${(at / seconds) * 100}%` } as React.CSSProperties}
    >
      <input
        ref={range}
        type="range"
        min="0"
        max="1"
        step="0.01"
        defaultValue={at / seconds}
        aria-label={label}
        onChange={(event) => seek(event.target.valueAsNumber)}
        className="peer sr-only"
      />
      {children}
    </div>
  )
}

export function Handle({ className }: { className: string }) {
  return (
    <div
      className={cn(
        'peer-focus-visible:outline-heading absolute left-(--now) size-[13px] -translate-x-1/2 rounded-full bg-current outline-offset-4 peer-focus-visible:outline-2',
        className
      )}
    />
  )
}
