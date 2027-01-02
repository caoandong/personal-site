'use client'

import { useState } from 'react'
import {
  SyncedRolloutFigure,
  SyncedRolloutPlayer,
  type SyncedRolloutSpec,
} from './SyncedRolloutPlayer'

export function VideoFigure({
  src,
  poster,
  caption,
  autoPlay = false,
}: {
  src: string
  poster?: string
  caption: string
  autoPlay?: boolean
}) {
  return (
    <figure className="not-prose my-10 space-y-2.5">
      <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
        <video
          src={src}
          poster={poster}
          controls
          playsInline
          muted={autoPlay}
          autoPlay={autoPlay}
          loop={autoPlay}
          preload="metadata"
          className="block w-full"
        />
      </div>
      <figcaption className="text-sm text-muted-foreground">{caption}</figcaption>
    </figure>
  )
}

export const TRIAL_14_SPEC: SyncedRolloutSpec = {
  id: 'trial-14',
  cardHeader: 'Trial 14 · release_r12',
  cardSummary: 'Zero-NN Python policy. Attempt 1 slips; 4 ms state check triggers +2 mm regrip and 180° open.',
  defaultRate: 2,
  markers: [
    { time: 6.0, label: 'Inspect & pin base', detail: 'Left arm straddles the 86.7 mm grey base', tone: 'blue' },
    { time: 46.5, label: 'Attempt 1 · Clamp', detail: 'Right wrist rolls +90° to sandwich the front lip', tone: 'blue' },
    { time: 50.5, label: 'Slip -> EMPTY (4 ms)', detail: 'Jaws close to 20.4 mm with -0.16 N·m; state machine backs out', tone: 'amber' },
    { time: 55.5, label: 'Attempt 2 · +2 mm deeper', detail: 'Re-enters 2 mm deeper and snaps the latch open', tone: 'green' },
    { time: 64.0, label: '35° slack (33.5 mm)', detail: 'Opens jaws so hinge pivots freely (|J5| <= 1.09 N·m)', tone: 'green' },
    { time: 81.5, label: '180° flat · DONE', detail: 'Both arms retreat; two cameras confirm yellow 96-tip rack', tone: 'green' },
  ],
}

export function Trial14SyncedHero() {
  return (
    <SyncedRolloutFigure
      spec={TRIAL_14_SPEC}
      caption="Trial 14 across all three cameras (overview, left wrist, right wrist). Watch the right gripper slip at 0:50, back out, and nail the second try 2 mm deeper."
    />
  )
}

export interface FailureClip {
  id: string
  tab: string
  title: string
  stats: string
  spec: SyncedRolloutSpec
  note: string
}

const DIRECT_AGENT_FAILURES: FailureClip[] = [
  {
    id: 'run00',
    tab: 'Run 0 · Lift',
    title: 'The whole box comes up',
    stats: '678 s · 207 tool calls · 90 image looks',
    spec: {
      id: 'agent-run00',
      cardHeader: 'Run 0 · Astra online',
      cardSummary: 'Single-arm pull lifts the entire 197 g tip box off the table. Latch stays shut.',
      defaultRate: 4,
    },
    note: 'The box weighs 197 g. Lifting it takes less force than opening the latch.',
  },
  {
    id: 'run08',
    tab: 'Run 8 · Misses',
    title: 'Three missed attempts',
    stats: '932 s · 348 tool calls · 87 looks · 98 checks',
    spec: {
      id: 'agent-run08',
      cardHeader: 'Run 8 · Astra online',
      cardSummary: 'Calibrated arms, 348 tool calls across 15 minutes; three missed latch tries.',
      defaultRate: 4,
    },
    note: 'After three tries at the latch, the robot drops the pipette on the table.',
  },
  {
    id: 'run11',
    tab: 'Run 11 · Jam',
    title: 'The wrist pushes the tab inward',
    stats: '227 s · 86 calls · |J5| = 3.07 N·m · CAN fault',
    spec: {
      id: 'agent-run11',
      cardHeader: 'Run 11 · Astra online',
      cardSummary: 'Wrist turns inward as arm lifts, wedging the latch until CAN fault.',
      defaultRate: 2,
    },
    note: 'The wrist turns as the arm lifts. The tab wedges against the catch and the arm stops.',
  },
  {
    id: 'run16',
    tab: 'Run 16 · Squeeze',
    title: 'The left hand holds on too tight',
    stats: '458 s · 152 calls · |J5| = 2.60 N·m · Dual CAN fault',
    spec: {
      id: 'agent-run16',
      cardHeader: 'Run 16 · Astra online',
      cardSummary: 'Left arm crushes base walls inward, locking the latch while right jaws slip off.',
      defaultRate: 4,
    },
    note: 'The sides bend, the catch tightens and the right gripper slips off.',
  },
]

export function DirectAgentFailuresGallery() {
  const [active, setActive] = useState(DIRECT_AGENT_FAILURES[0].id)
  const cur = DIRECT_AGENT_FAILURES.find((c) => c.id === active) ?? DIRECT_AGENT_FAILURES[0]

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {DIRECT_AGENT_FAILURES.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActive(item.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              active === item.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {item.tab}
          </button>
        ))}
      </div>

      <SyncedRolloutPlayer key={cur.spec.id} spec={cur.spec} />

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-normal text-heading">{cur.title}</span>
        <span className="font-mono text-xs text-muted-foreground">{cur.stats}</span>
      </div>
      <p className="text-sm text-muted-foreground">{cur.note}</p>
    </div>
  )
}
