'use client'

import { Fragment, useState } from 'react'
import { cn } from '@/lib/utils'
import { Diff, Figure, Film, PlayButton, Still } from './Film'
import { Box } from './Films'
import { useDrag } from './motion'
import { STEPS, TRIALS } from './trials'
import styles from './figures.module.css'

const MOST_LINES = Math.max(...TRIALS.map(({ lines = 0 }) => lines))

/** Every try on the real robot: how far it got, what changed after it, and its film. */
export function FifteenTrials() {
  const [chosen, setChosen] = useState(12)
  const drag = useDrag((along) =>
    setChosen(Math.min(TRIALS.length - 1, Math.floor(along * TRIALS.length)))
  )

  return (
    <Figure wide>
      <div className="mb-2 lg:hidden">
        How far each try got, from finding the box to a lid flat open
      </div>
      <div className={styles.trials}>
        <div className={styles.steps}>
          {STEPS.map((step, i) => (
            <div key={step} style={{ '--step': i } as React.CSSProperties}>
              <span className="max-lg:hidden">{step}</span>
            </div>
          ))}
        </div>
        <fieldset
          {...drag}
          className="relative col-start-2 grid min-w-0 touch-pan-y grid-cols-15 select-none"
        >
          <legend className="sr-only">Try on the real robot</legend>
          {TRIALS.map(({ reached, what }, i) => (
            <label key={i} className={styles.trial}>
              <input
                type="radio"
                name="trial"
                checked={i === chosen}
                onChange={() => setChosen(i)}
                aria-label={`Trial ${i + 1}. ${what}`}
                className="peer sr-only"
              />
              <div
                className={styles.box}
                style={{ '--step': reached - 1 } as React.CSSProperties}
              >
                <Box open={reached === STEPS.length} />
              </div>
              <span className="peer-checked:text-heading peer-focus-visible:outline-heading rounded-sm underline-offset-[5px] outline-offset-2 peer-checked:underline peer-checked:decoration-2 peer-focus-visible:outline-2 max-sm:text-sm">
                {i + 1}
              </span>
            </label>
          ))}
        </fieldset>
        <div className="self-end max-lg:hidden">Lines changed after it</div>
        <div className={cn(styles.lines, 'col-start-2')}>
          {TRIALS.map(({ lines = 0 }, i) => (
            <Fragment key={i}>
              {lines > 0 && (
                <div
                  className="bg-heading absolute bottom-0 w-[5px] -translate-x-1/2 lg:w-2"
                  style={{
                    left: `${((i + 1) / TRIALS.length) * 100}%`,
                    height: `max(2px, ${(lines / MOST_LINES) * 100}%)`,
                  }}
                >
                  {(lines === MOST_LINES || i === 12) && (
                    <span className="text-heading absolute bottom-[max(5px,100%-11px)] left-full ml-1.5 text-sm leading-none max-lg:hidden">
                      {lines}
                    </span>
                  )}
                </div>
              )}
            </Fragment>
          ))}
        </div>
      </div>
      <div className="mt-1 lg:hidden">Bars: lines of code changed after it</div>
      <Details key={chosen} n={chosen} />
    </Figure>
  )
}

function Details({ n }: { n: number }) {
  const { what, next, lines, diff, film, photo } = TRIALS[n]
  return (
    <div className="mt-6 grid gap-x-12 gap-y-4 md:grid-cols-2 lg:mt-10">
      <div>
        {film ? (
          <Film
            name={film[0]}
            at={film[1]}
            label={`Real footage of trial ${n + 1}. ${what}`}
          />
        ) : photo ? (
          <div
            role="img"
            aria-label={`Real photo from trial ${n + 1}. ${what}`}
            className="bg-muted relative aspect-8/5 overflow-hidden rounded-lg"
          >
            <Still name={photo} />
          </div>
        ) : (
          <div className="border-border flex aspect-8/5 items-center justify-center rounded-lg border">
            Film to come
          </div>
        )}
      </div>
      <div className="min-h-[304px] md:min-h-0">
        <div className="flex items-center">
          <div className="text-heading text-xl leading-8 lg:text-2xl">
            Trial {n + 1}
          </div>
          {film && <PlayButton className="my-0 ml-1" />}
        </div>
        <div className="text-body mt-2 text-xl leading-relaxed">{what}</div>
        <div className="mt-6">
          Next edit{lines !== undefined && `, ${lines} lines`}
        </div>
        <div className="text-body mt-0.5 text-xl leading-relaxed">{next}</div>
        {diff && <Diff className="mt-3" before={diff[0]} after={diff[1]} />}
        <div className="mt-6 text-pretty">
          12 edits between the first failure and the first success, in
          3&nbsp;h&nbsp;24&nbsp;min. Tap a try to see it.
        </div>
      </div>
    </div>
  )
}
