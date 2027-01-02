import { Figure } from './Film'
import { BLIND_TEST, PRACTICE } from './starts'
import styles from './figures.module.css'

const SIDE = 360
const MARGIN = 8

/** Where the box stood in the runs the code learned from and in the ones it was tested on. */
export function PracticeAndTest() {
  return (
    <Figure>
      <div className="grid gap-x-[15%] gap-y-8 sm:grid-cols-2">
        <Square
          name="Practice"
          score="64 starts, 64 opened"
          starts={PRACTICE}
          scale
        />
        <Square
          name="Blind test"
          score="100 starts it never saw, 100 opened"
          starts={BLIND_TEST}
        />
      </div>
      <div className="mt-3">
        Where the box started, seen from above. Yellow opened. The blind-test
        dots are examples, not that run’s real starts.
      </div>
    </Figure>
  )
}

function Square({
  name,
  score,
  starts,
  scale = false,
}: {
  name: string
  score: string
  starts: [x: number, y: number][]
  scale?: boolean
}) {
  const place = (share: number) => MARGIN + share * (SIDE - 2 * MARGIN)
  return (
    <div>
      <div className="text-heading text-xl leading-7">{name}</div>
      <div>{score}</div>
      <svg
        viewBox={`0 0 ${SIDE} ${SIDE}`}
        role="img"
        aria-label={`${score}, spread over a square 8 cm wide`}
        className="mt-3 block w-full"
      >
        <rect
          x="0.5"
          y="0.5"
          width={SIDE - 1}
          height={SIDE - 1}
          rx="2"
          className="stroke-border fill-none"
        />
        {starts.map(([x, y]) => (
          <circle
            key={`${x} ${y}`}
            cx={place(x)}
            cy={place(y)}
            r="4.5"
            className={styles.opened}
          />
        ))}
      </svg>
      {scale && (
        <div className="text-heading mt-3.5 text-center">
          <div
            aria-hidden
            className="relative h-2.5 border-x border-current before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-current"
          />
          8 cm
        </div>
      )}
    </div>
  )
}
