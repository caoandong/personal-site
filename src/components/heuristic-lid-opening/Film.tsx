'use client'

import Image from 'next/image'
import { useTheme } from 'next-themes'
import { preconnect } from 'react-dom'
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { cn } from '@/lib/utils'
import { FILMS_FROM, fileFor } from './files'
import { Player } from './player'
import styles from './figures.module.css'

const POSTERS = '/writing/heuristic-lid-opening/figures'

const PlayerContext = createContext<Player | null>(null)

export function usePlayer() {
  const player = use(PlayerContext)
  if (!player) throw new Error('Films belong inside a <Figure>')
  return player
}

/** One figure of the essay. Its films start, stop and keep time together. */
export function Figure({
  wide = false,
  autoplay = true,
  className,
  children,
}: {
  /** Lets the figure grow past the text column on large screens. */
  wide?: boolean
  autoplay?: boolean
  className?: string
  children: ReactNode
}) {
  const [player] = useState(() => new Player(autoplay))
  preconnect(new URL(FILMS_FROM).origin)
  return (
    <PlayerContext value={player}>
      <figure
        className={cn(
          'not-prose text-muted-foreground mt-10 mb-14 text-base leading-6',
          wide && styles.wide,
          className
        )}
      >
        {children}
      </figure>
    </PlayerContext>
  )
}

/** A picture with a light and a dark version, each loaded only when it is shown. */
export function Themed({
  name,
  eager = false,
  className,
}: {
  name: string
  eager?: boolean
  className?: string
}) {
  return (
    <>
      <Still
        name={`${name}-light`}
        eager={eager}
        className={cn('dark:hidden', className)}
      />
      <Still
        name={`${name}-dark`}
        eager={eager}
        className={cn('hidden dark:block', className)}
      />
    </>
  )
}

/** Fills the box it stands in. */
export function Still({
  name,
  eager = false,
  className,
}: {
  name: string
  eager?: boolean
  className?: string
}) {
  return (
    <Image
      unoptimized
      fill
      src={`${POSTERS}/${name}.webp`}
      alt=""
      loading={eager ? 'eager' : 'lazy'}
      className={cn('object-cover', className)}
    />
  )
}

/**
 * Real footage, or a drawing in light and dark when `drawn` is set. The poster shows the frame at
 * `at` and the film starts there, so nothing jumps when it takes over.
 */
export function Film({
  name,
  label,
  at,
  size = [8, 5],
  clock = 'main',
  drawn = false,
  eager = false,
  long = false,
  poster = true,
  className,
  crop,
}: {
  name: string
  label: string
  at: number
  size?: [width: number, height: number]
  /** Films on the same clock run frame for frame. */
  clock?: string
  drawn?: boolean
  eager?: boolean
  /** A film of a minute or so loads only its first picture until it is on screen. */
  long?: boolean
  /** Without one, a film on top of another lets that one show until its own picture is ready. */
  poster?: boolean
  className?: string
  /** Which part to keep when the box has another shape than the film. */
  crop?: string
}) {
  const player = usePlayer()
  const ref = useRef<HTMLVideoElement>(null)
  const { resolvedTheme } = useTheme()
  const file = drawn ? themed(name, resolvedTheme) : name

  useEffect(() => player.add(ref.current!, clock, long), [player, clock, long])
  useEffect(() => {
    if (!file) return
    const video = ref.current!
    let wanted = true
    fileFor(video, file).then((found) => {
      if (wanted) player.load(video, found, at)
    })
    return () => {
      wanted = false
    }
  }, [player, clock, at, file])

  const Poster = drawn ? Themed : Still
  return (
    <div
      role="img"
      aria-label={label}
      onClick={player.toggle}
      className={cn(
        'relative overflow-hidden',
        !drawn && 'bg-muted rounded-lg',
        className
      )}
      style={{ aspectRatio: size.join(' / ') }}
    >
      {poster && <Poster name={name} eager={eager} className={crop} />}
      <video
        ref={ref}
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        aria-hidden
        tabIndex={-1}
        className={cn(
          'absolute top-0 left-0 object-cover',
          // Safari rounds films down to whole pixels, which would leave a line of the poster below.
          drawn ? 'size-full' : 'size-[calc(100%+1px)]',
          crop
        )}
        style={{ opacity: 0 }}
      />
    </div>
  )
}

/** The theme is unknown until the page has loaded. */
function themed(name: string, theme: string | undefined) {
  return theme === 'light' || theme === 'dark' ? `${name}-${theme}` : null
}

export function Caption({
  play = false,
  clock,
  className,
  children,
}: {
  play?: boolean
  clock?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={cn('mt-3 flex items-start', className)}>
      {play && <PlayButton />}
      {clock}
      <div>{children}</div>
    </div>
  )
}

export function PlayButton({ className }: { className?: string }) {
  const player = usePlayer()
  const on = useSyncExternalStore(
    player.onSwitch,
    () => player.on,
    () => true
  )
  return (
    <button
      type="button"
      aria-label={on ? 'Pause' : 'Play'}
      onClick={player.toggle}
      className={cn(
        'text-heading -my-2.5 -ml-[15px] flex size-11 shrink-0 cursor-pointer items-center justify-center',
        className
      )}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden>
        {on ? (
          <path
            d="M3 1.5v11M11 1.5v11"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        ) : (
          <path d="M2.5 1v12l10-6z" fill="currentColor" />
        )}
      </svg>
    </button>
  )
}

/** The time on the robot's own log, which runs `rate` times faster than the film. */
export function Clock({
  from,
  rate,
  at,
}: {
  from: number
  rate: number
  at: number
}) {
  const player = usePlayer()
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(
    () =>
      player.onTime((time) => {
        ref.current!.textContent = minutes(from + time * rate)
      }),
    [player, from, rate]
  )
  return (
    <span
      ref={ref}
      className="text-heading mr-2.5 min-w-9 shrink-0 tabular-nums"
    >
      {minutes(from + at * rate)}
    </span>
  )
}

function minutes(seconds: number) {
  const whole = Math.floor(seconds)
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`
}

/** A few words to choose from. The chosen one is underlined. */
export function Choice<Name extends string>({
  names,
  chosen,
  onChoose,
  className,
}: {
  names: readonly Name[]
  chosen: Name
  onChoose: (name: Name) => void
  className?: string
}) {
  return (
    <div className={cn('flex gap-5', className)}>
      {names.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === chosen}
          onClick={() => onChoose(name)}
          className={cn(
            'h-11 cursor-pointer whitespace-nowrap underline-offset-[5px]',
            name === chosen && 'text-heading underline'
          )}
        >
          {name}
        </button>
      ))}
    </div>
  )
}

/** Two speeds to choose from. The films start at the second one. */
export function Speeds({
  choices,
  className,
}: {
  choices: Record<string, number>
  className?: string
}) {
  const player = usePlayer()
  const names = Object.keys(choices)
  const [chosen, setChosen] = useState(names[1])
  const speed = choices[chosen]
  useEffect(() => player.setSpeed(speed), [player, speed])
  return (
    <Choice
      names={names}
      chosen={chosen}
      onChoose={setChosen}
      className={className}
    />
  )
}

type Point = readonly [x: number, y: number]

/** Hairlines over a drawing, in the drawing's own pixels. A dotted one ends in a small dot. */
export function Leads({
  size,
  lines,
  className,
}: {
  size: Point
  lines: { points: readonly Point[]; dot?: boolean }[]
  className?: string
}) {
  return (
    <svg
      viewBox={`0 0 ${size[0]} ${size[1]}`}
      aria-hidden
      className={cn(
        'text-heading pointer-events-none absolute inset-0 size-full overflow-visible',
        className
      )}
    >
      {lines.map(({ points, dot }) => (
        <g key={points.join(' ')}>
          <polyline
            points={points.join(' ')}
            fill="none"
            stroke="currentColor"
            vectorEffect="non-scaling-stroke"
          />
          {dot && (
            <circle
              cx={points[points.length - 1][0]}
              cy={points[points.length - 1][1]}
              r="2.5"
              fill="currentColor"
            />
          )}
        </g>
      ))}
    </svg>
  )
}

/** Words over a drawing, placed in the drawing's own pixels. */
export function Note({
  at: [x, y],
  size,
  anchor = 'left',
  className,
  children,
}: {
  at: Point
  size: Point
  anchor?: 'left' | 'center' | 'right'
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        styles.note,
        anchor === 'center' && '-translate-x-1/2',
        anchor === 'right' && '-translate-x-full',
        className
      )}
      style={{
        left: `${(x / size[0]) * 100}%`,
        top: `${(y / size[1]) * 100}%`,
      }}
    >
      {children}
    </div>
  )
}

/** One changed line of the policy, before and after. */
export function Diff({
  before,
  after,
  className,
}: {
  before: ReactNode
  after: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'font-mono text-[15px] leading-[1.7] whitespace-pre [font-variant-ligatures:none]',
        className
      )}
    >
      <div>
        <span aria-hidden>− </span>
        <del className="no-underline">{before}</del>
      </div>
      <div className="text-heading">
        <span aria-hidden>+ </span>
        <ins className="no-underline">{after}</ins>
      </div>
    </div>
  )
}
