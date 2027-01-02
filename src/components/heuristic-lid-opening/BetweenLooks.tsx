import { cn } from '@/lib/utils'
import { Figure } from './Film'

/** Seconds of trial 14 that the chart covers. */
const FROM = 42.5
const TO = 67

/** When the policy read a camera, from the robot's log. */
const CODE = [
  43, 44.9, 47.2, 48.4, 50.5, 51.9, 54.5, 56.8, 58, 59.5, 62.1, 64.1, 65.1,
  66.6,
]
/** Astra looked every 9.2 seconds on average. Only the spacing is real. */
const ASTRA = [44.9, 54.1, 63.3]
const SLIP = [49.68, 49.9]

const across = (time: number) => ((time - FROM) / (TO - FROM)) * 100

/** When the code and when Astra looked through a camera, with the slip between two looks. */
export function BetweenLooks() {
  return (
    <Figure>
      <div
        role="img"
        aria-label="The code looked about every two seconds and Astra about every nine. The slip fell between looks."
        className="text-heading relative sm:pl-[140px]"
      >
        <div className="relative pt-8 pb-7 sm:pt-[62px]">
          <Looks name="The code looks" times={CODE} className="max-sm:mt-7" />
          <Looks name="Astra looks" times={ASTRA} className="mt-11" />
          <div
            className="absolute top-8 bottom-0 bg-current"
            style={{
              left: `${across(SLIP[0])}%`,
              width: `${across(SLIP[1]) - across(SLIP[0])}%`,
            }}
          />
          <div
            className="absolute top-1 leading-[1.3] whitespace-nowrap sm:-translate-x-1/2"
            style={{ left: `${across(SLIP[0])}%` }}
          >
            the slip, 0.2 s
          </div>
        </div>
      </div>
      <div className="mt-3">
        Trial 14. The code looked about every 2 seconds and felt the slip in
        between. Astra looked every 9 seconds on average; its dots show the
        spacing, not real times.
      </div>
    </Figure>
  )
}

function Looks({
  name,
  times,
  className,
}: {
  name: string
  times: number[]
  className?: string
}) {
  return (
    <div className={cn('bg-border relative h-px', className)}>
      <div className="absolute right-0 bottom-2.5 leading-[1.3] whitespace-nowrap sm:right-full sm:bottom-auto sm:w-[140px] sm:-translate-y-1/2">
        {name}
      </div>
      {times.map((time) => (
        <div
          key={time}
          className="absolute size-2 -translate-1/2 rounded-full bg-current"
          style={{ left: `${across(time)}%` }}
        />
      ))}
    </div>
  )
}
