import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Caption, Diff, Figure, Film } from './Film'
import styles from './figures.module.css'

const POLICY = `if state == State.WEDGED:
    takeup = min(3.0, takeup + 1.0)
elif state == State.SLIPPING:
    dx = min(4.0, dx + 1.5)
    takeup = min(2.0, takeup + .8)
elif state == State.EMPTY:
    dx, dz = ((2.0, 0.), (3.5, -1.5),`

/** How many of the same 32 starts each version of the policy opened. */
const IDEAS = [2, 0, 0, 1]
const AFTER_EDITS = 32
const STARTS = 32

/** Dataset, policy and optimizer, then the score of every version Astra tried. */
export function LearningLoop() {
  return (
    <Figure>
      <div className="grid gap-y-8 md:grid-cols-[minmax(0,1.12fr)_66px_minmax(0,1.1fr)_66px_max-content] md:items-end md:gap-y-0">
        <Part name="Dataset" about="32 hard starts, simulated">
          <Film
            name="simulator"
            at={5.9}
            label="Real footage of the simulator. Both arms open the box."
            className="w-full"
          />
        </Part>
        <Arrow />
        <Part name="Policy" about="Python, no neural network">
          <div className="text-body w-full overflow-hidden [mask-image:linear-gradient(90deg,#000_70%,transparent)] font-mono text-sm leading-[1.6] whitespace-pre [font-variant-ligatures:none]">
            {POLICY}
          </div>
        </Part>
        <Arrow />
        <Part name="Optimizer" about="Astra reads failures, edits code">
          <div>
            <Diff before='"stale_waits": 3,' after='"stale_waits": 16,' />
            <Diff
              className="mt-2.5"
              before='"retry_count": 2,'
              after='"retry_count": 3,'
            />
          </div>
        </Part>
        <WayBack />
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-5 sm:gap-x-6 md:gap-x-[46px]">
        <Versions note="Four ideas, tried side by side" opened={IDEAS} />
        <Versions note="One, after edits" opened={[AFTER_EDITS]} />
      </div>
      <Caption play className="mt-7">
        The same 32 starts for every version. Yellow opened.
      </Caption>
    </Figure>
  )
}

function Part({
  name,
  about,
  children,
}: {
  name: string
  about: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <div className="text-heading text-xl leading-7">{name}</div>
      <div>{about}</div>
      <div className="mt-3 flex items-center overflow-hidden md:h-[156px]">
        {children}
      </div>
    </div>
  )
}

/** From the middle of the last part back to the middle of the first. */
function WayBack() {
  const line = 'text-heading mt-[9px] h-[18px] border-current max-md:hidden'
  return (
    <>
      <div
        aria-hidden
        className={cn(line, 'relative ml-[50%] border-b border-l')}
      >
        <svg
          width="13"
          height="8"
          viewBox="0 0 13 8"
          className="absolute -top-px -left-[7px]"
        >
          <path d="M.5 7l6-6 6 6" fill="none" stroke="currentColor" />
        </svg>
      </div>
      <div aria-hidden className={cn(line, 'col-span-3 border-b')} />
      <div aria-hidden className={cn(line, 'mr-[50%] border-r border-b')} />
    </>
  )
}

function Arrow() {
  return (
    <svg
      width="34"
      height="156"
      viewBox="0 0 34 156"
      aria-hidden
      className="text-heading mx-auto max-md:hidden"
    >
      <path d="M2 78h29M25 72l6 6-6 6" fill="none" stroke="currentColor" />
    </svg>
  )
}

function Versions({ note, opened }: { note: string; opened: number[] }) {
  return (
    <div className={cn(opened.length > 1 && 'col-span-2 sm:col-span-4')}>
      <div
        className={cn(
          'grid gap-x-4 gap-y-6 sm:gap-x-6 md:gap-x-[46px]',
          opened.length > 1 && 'grid-cols-2 sm:grid-cols-4'
        )}
      >
        {opened.map((count, i) => (
          <div key={i}>
            <Starts opened={count} />
            <div className="text-heading mt-2.5 tabular-nums">
              {count} of {STARTS}
            </div>
          </div>
        ))}
      </div>
      <div className="border-grey-2 mt-2.5 h-1.5 border border-t-0 max-sm:hidden" />
      <div className="mt-1.5">{note}</div>
    </div>
  )
}

function Starts({ opened }: { opened: number }) {
  const pitch = 17
  return (
    <svg
      viewBox="0 0 132 64"
      role="img"
      aria-label={`${opened} of ${STARTS} opened`}
      className="block w-full max-w-[152px] overflow-visible"
    >
      {Array.from({ length: STARTS }, (_, i) => (
        <rect
          key={i}
          x={(i % 8) * pitch + 0.5}
          y={Math.floor(i / 8) * pitch + 0.5}
          width="12"
          height="12"
          rx="2"
          className={i < opened ? styles.opened : 'stroke-grey-2 fill-none'}
        />
      ))}
    </svg>
  )
}
