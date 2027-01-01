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
    tab: 'Run #00 · Unpinned lift',
    title: 'Single-arm pull lifts the whole box',
    stats: '678 s · 207 tool calls · 90 image looks · 0% open',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run00-unpinned.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run00-lift.webp',
    note: 'Without a bilateral base pin, pulling up on the lid simply lifts the entire 197 g tip box off the plywood. The latch never even flexes.',
  },
  {
    id: 'run08',
    tab: 'Run #08 · 348 calls',
    title: '15.5 minutes, 3 missed latches, dropped pipette',
    stats: '932 s · 348 tool calls · 87 looks · 98 checks · 0% open',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run08-348calls.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run08-drop.webp',
    note: 'Even after we calibrated the world frame and added force-guarded until moves, Astra burned 15.5 minutes failing three latch attempts and eventually dropped the pipette on the table.',
  },
  {
    id: 'run11',
    tab: 'Run #11 · Inward jam',
    title: 'TCP lift arc wedges the latch shut',
    stats: '227 s · 86 calls · |J5| = 3.07 N·m · CAN fault',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run11-inward-jam.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run11-jam.webp',
    note: 'Lifting in a naive TCP arc pushes the cantilever barb inward against the catch ridge instead of flexing it outward. Wrist pitch torque spiked to 3.07 N·m and tripped a PiPER fault.',
  },
  {
    id: 'run16',
    tab: 'Run #16 · Wall crush',
    title: 'Over-squeezing the base locks the latch',
    stats: '458 s · 152 calls · |J5| = 2.60 N·m · Dual CAN fault',
    videoSrc: '/writing/heuristic-lid-opening/videos/agent-run16-wall-crush.mp4',
    stillSrc: '/writing/heuristic-lid-opening/images/agent-run16-crush.webp',
    note: 'Squeezing the thin polypropylene walls too hard bowed the front catch inward, making the latch harder to pop while PiPER slipped right off the smooth cover.',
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
