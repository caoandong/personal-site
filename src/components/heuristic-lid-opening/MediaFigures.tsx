'use client'

import { useState } from 'react'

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

export interface FailureClip {
  id: string
  tab: string
  title: string
  stats: string
  videoSrc: string
  stillSrc: string
  note: string
}

const DIRECT_AGENT_FAILURES: FailureClip[] = [
  {
    id: 'run00',
    tab: 'Run 0 · Lift',
    title: 'The whole box comes up',
    stats: '678 s · 207 tool calls · 90 image looks',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run00-unpinned.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run00-lift.webp',
    note: 'The box weighs 197 g. Lifting it takes less force than opening the latch.',
  },
  {
    id: 'run08',
    tab: 'Run 8 · Misses',
    title: 'Three missed attempts',
    stats: '932 s · 348 tool calls · 87 looks · 98 checks',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run08-348calls.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run08-drop.webp',
    note: 'After three tries at the latch, the robot drops the pipette on the table.',
  },
  {
    id: 'run11',
    tab: 'Run 11 · Jam',
    title: 'The wrist pushes the tab inward',
    stats: '227 s · 86 calls · |J5| = 3.07 N·m · CAN fault',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run11-inward-jam.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run11-jam.webp',
    note: 'The wrist turns as the arm lifts. The tab wedges against the catch and the arm stops.',
  },
  {
    id: 'run16',
    tab: 'Run 16 · Squeeze',
    title: 'The left hand holds on too tight',
    stats: '458 s · 152 calls · |J5| = 2.60 N·m · Dual CAN fault',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run16-wall-crush.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run16-crush.webp',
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

      <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
        <video
          key={cur.videoSrc}
          src={cur.videoSrc}
          poster={cur.stillSrc}
          controls
          playsInline
          preload="metadata"
          className="block aspect-[16/9] w-full object-contain"
        />
      </div>

      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <span className="font-normal text-heading">{cur.title}</span>
        <span className="font-mono text-xs text-muted-foreground">{cur.stats}</span>
      </div>
      <p className="text-sm text-muted-foreground">{cur.note}</p>
    </div>
  )
}
