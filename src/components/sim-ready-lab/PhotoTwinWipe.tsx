'use client'

import { useState } from 'react'

type Mode = 'twin' | 'actuated'

const MODES: Array<{ id: Mode; label: string; src: string; caption: string }> = [
  {
    id: 'twin',
    label: 'Matched twin',
    src: '/writing/sim-ready-lab/images/tc-twin.webp',
    caption:
      'Real tissue-culture room photograph (left) calibrated to 1.25 px RMS against the Cycles path-traced twin (right).',
  },
  {
    id: 'actuated',
    label: 'Actuated physics',
    src: '/writing/sim-ready-lab/images/tc-actuated.webp',
    caption:
      'Same lens with the centrifuge lid, casework drawers, biohazard bin, and stacked CO₂ incubator doors opened under MuJoCo 3.6.',
  },
]

export function PhotoTwinWipe() {
  const [mode, setMode] = useState<Mode>('twin')
  const [pos, setPos] = useState(50)
  const current = MODES.find((m) => m.id === mode) ?? MODES[0]

  return (
    <div className="not-prose my-12 space-y-3">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              mode === m.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative aspect-[4/3] w-full select-none overflow-hidden rounded-xl bg-muted">
        {MODES.map((m) => (
          <img
            key={m.id}
            src={m.src}
            alt={m.label}
            className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
              mode === m.id ? 'opacity-100' : 'opacity-0'
            }`}
          />
        ))}

        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src="/writing/sim-ready-lab/images/tc-real.webp"
            alt="Real photograph of a tissue culture room"
            className="h-full w-full object-cover"
          />
        </div>

        <div
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/80"
          style={{ left: `${pos}%` }}
        >
          <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-xs">
            <svg
              viewBox="0 0 24 14"
              width="16"
              height="10"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 2L3 7l5 5M16 2l5 5-5 5" />
            </svg>
          </div>
        </div>

        <input
          type="range"
          min={0}
          max={100}
          step={0.5}
          value={pos}
          onChange={(e) => setPos(Number(e.target.value))}
          aria-label="Compare real photograph and digital twin"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <p className="text-sm text-muted-foreground">{current.caption}</p>
    </div>
  )
}
