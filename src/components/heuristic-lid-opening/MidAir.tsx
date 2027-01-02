'use client'

import { useRef } from 'react'
import { cn } from '@/lib/utils'
import { Diff, Figure, Leads, Note, Themed } from './Film'
import { useEntrance } from './motion'

const WIDE = [848, 400] as const
const PHONE = [342, 230] as const

/** The fingertip the code believed in, the real one inside it, and the gap to the tab. */
export function MidAir() {
  const stage = useRef<HTMLDivElement>(null)
  const phase = useEntrance(stage)
  // The block stands alone first. Then the real finger appears, and last the gap it leaves.
  const enter = (delay: string) =>
    cn(
      phase === 'waiting' && 'opacity-0',
      phase === 'playing' && `transition-opacity duration-700 ${delay}`
    )
  const finger = enter('delay-700')
  const gap = enter('delay-1700')
  const only = (text: string) => <span className="max-sm:hidden">{text}</span>

  return (
    <Figure>
      <div
        ref={stage}
        role="img"
        aria-label="The gripper finger beside the box, seen from the side. A dashed block shows where the code thought it was."
      >
        <div className="relative aspect-[848/400] max-sm:hidden">
          <Themed name="air-wide-0" />
          <div className={cn('absolute inset-0', finger)}>
            <Themed name="air-wide-1" />
            <Leads
              size={WIDE}
              lines={[
                {
                  points: [
                    [470, 322],
                    [430, 262],
                  ],
                  dot: true,
                },
              ]}
            />
            <Note at={[474, 318]} size={WIDE}>
              the real finger
            </Note>
          </div>
          <Leads
            size={WIDE}
            lines={[
              {
                points: [
                  [300, 50],
                  [368, 122],
                ],
                dot: true,
              },
            ]}
          />
          <Note at={[296, 24]} size={WIDE} anchor="center">
            what the code believed
          </Note>
          <div className={cn('absolute inset-0', gap)}>
            <Leads
              size={WIDE}
              lines={[
                {
                  points: [
                    [226, 322],
                    [221, 204],
                  ],
                },
                {
                  points: [
                    [212.8, 181.2],
                    [227.8, 222.3],
                  ],
                },
              ]}
            />
            <Note at={[206, 324]} size={WIDE}>
              10 mm
            </Note>
          </div>
        </div>
        <div className="relative aspect-[342/230] sm:hidden">
          <Themed name="air-phone-0" />
          <div className={cn('absolute inset-0', finger)}>
            <Themed name="air-phone-1" />
          </div>
          <div className={cn('absolute inset-0', gap)}>
            <Leads
              size={PHONE}
              lines={[
                {
                  points: [
                    [89.7, 196],
                    [86.7, 119.9],
                  ],
                },
                {
                  points: [
                    [81.7, 104.9],
                    [89.7, 126.9],
                  ],
                },
              ]}
            />
            <Note at={[77.7, 198]} size={PHONE}>
              10 mm
            </Note>
          </div>
        </div>
      </div>
      <div className="mt-3">
        The simulator’s fingertip was a block. The real one tapers, so it closed
        10 mm short of the tab. The fix was one line.
        <span className="sm:hidden"> Dashed: what the code believed.</span>
      </div>
      <Diff
        className="mt-4"
        before={
          <>
            {only('self.')}toe = {only('np.array(')}[-10.67, 0., …]{only(')')}
          </>
        }
        after={
          <>
            {only('self.')}toe = {only('np.array(')}[-2.0, 0., … - 3.7]
            {only(')')}
          </>
        }
      />
    </Figure>
  )
}
