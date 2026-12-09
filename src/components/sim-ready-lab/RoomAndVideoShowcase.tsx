'use client'

import { useState } from 'react'
import { LAB_DATA } from '@/app/writing/sim-ready-lab/data'

const SERVICE_META: Array<{
  key: keyof typeof LAB_DATA.xrayServices
  label: string
  color: string
}> = [
  { key: 'power', label: 'Power', color: 'rgb(236,178,74)' },
  { key: 'earth', label: 'Earth', color: 'rgb(150,190,120)' },
  { key: 'data', label: 'Network', color: 'rgb(150,150,160)' },
  { key: 'cold_water', label: 'Cold water', color: 'rgb(96,170,236)' },
  { key: 'hot_water', label: 'Hot water', color: 'rgb(232,112,96)' },
  { key: 'drains', label: 'Drains', color: 'rgb(170,140,220)' },
  { key: 'air', label: 'Exhaust', color: 'rgb(120,214,200)' },
]

export function RoomExplorer() {
  const [tab, setTab] = useState<'services' | 'topologies' | 'rendered'>('services')
  const [focusSvc, setFocusSvc] = useState<string | null>(null)

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {[
          { id: 'services' as const, label: 'Routed services' },
          { id: 'topologies' as const, label: 'TOML layouts' },
          { id: 'rendered' as const, label: 'Compiled lab' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              tab === t.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'services' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
            <button
              type="button"
              onClick={() => setFocusSvc(null)}
              className={`transition-colors ${
                focusSvc === null ? 'text-heading' : 'text-muted-foreground hover:text-heading'
              }`}
            >
              All
            </button>
            {SERVICE_META.map((s) => (
              <button
                key={s.key}
                type="button"
                onClick={() => setFocusSvc(focusSvc === s.key ? null : s.key)}
                className={`inline-flex items-center gap-1.5 transition-colors ${
                  focusSvc === s.key ? 'text-heading' : 'text-muted-foreground hover:text-heading'
                }`}
              >
                <i
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ background: s.color }}
                />
                {s.label}
              </button>
            ))}
          </div>

          <div className="relative aspect-[868/620] w-full overflow-hidden rounded-xl bg-[#0d0d0c]">
            <img
              src="/writing/sim-ready-lab/images/room-xray-base.webp"
              alt="Cutaway of single-aisle compiled lab room"
              className="absolute inset-0 h-full w-full object-contain"
            />
            <svg
              viewBox="0 0 868 620"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {SERVICE_META.map((s) => {
                const layer = LAB_DATA.xrayServices[s.key]
                const dimmed = focusSvc !== null && focusSvc !== s.key
                return (
                  <g
                    key={s.key}
                    style={{
                      opacity: dimmed ? 0.1 : 0.94,
                      transition: 'opacity 180ms ease',
                    }}
                  >
                    {layer.paths.map((d, i) => (
                      <path
                        key={i}
                        d={d}
                        fill="none"
                        stroke={layer.stroke}
                        strokeWidth={layer.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    ))}
                  </g>
                )
              })}
            </svg>
          </div>
        </div>
      )}

      {tab === 'topologies' && (
        <div className="grid grid-cols-2 gap-3">
          {[
            { src: '/writing/sim-ready-lab/images/lay-base.webp', label: 'Rectangular · 43.4 m²' },
            { src: '/writing/sim-ready-lab/images/lay-lwing.webp', label: 'L-wing · 64.7 m²' },
            { src: '/writing/sim-ready-lab/images/lay-ucourt.webp', label: 'U-courtyard · 98.6 m²' },
            { src: '/writing/sim-ready-lab/images/lay-tsuite.webp', label: 'T-suite · 69.5 m²' },
          ].map((l) => (
            <figure key={l.label} className="space-y-1.5">
              <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
                <img src={l.src} alt={l.label} className="aspect-[4/3] w-full object-cover" />
              </div>
              <figcaption className="text-xs text-muted-foreground">{l.label}</figcaption>
            </figure>
          ))}
        </div>
      )}

      {tab === 'rendered' && (
        <div className="grid gap-3 md:grid-cols-[1.45fr_1fr]">
          <figure className="space-y-1.5">
            <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
              <img
                src="/writing/sim-ready-lab/images/lab-aisle.webp"
                alt="Cycles render of compiled procedural laboratory aisle"
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
            <figcaption className="text-xs text-muted-foreground">
              Compiled single-aisle lab with Opentrons Flex, CLARIOstar Plus, XPR205, fume hood,
              and mobile manipulator.
            </figcaption>
          </figure>
          <figure className="space-y-1.5">
            <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
              <img
                src="/writing/sim-ready-lab/images/fume-hood-cutaway.webp"
                alt="VAV chemical fume hood cutaway showing counterweight and gas riser"
                className="aspect-[16/9] w-full object-contain md:aspect-auto md:h-full"
              />
            </div>
            <figcaption className="text-xs text-muted-foreground">
              VAV fume hood cutaway showing counterweight, steel cables, and copper gas riser.
            </figcaption>
          </figure>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        {tab === 'services'
          ? 'Seven physical building services routed in 3D and coupled to rigid-body joints: 15 cords, 5.63 % gravity drain fall, blended 16 °C / 48 °C faucet lines, and −14.69 Pa negative exhaust pressure.'
          : tab === 'topologies'
            ? 'One typed SI-unit TOML layout grammar compiles rectangular, L, U, and T-shaped rooms while rejecting infeasible plans for aisle clearance, 1.80 m balance-to-centrifuge isolation, cord reach, and drain slope.'
            : 'The same compiled geometry drives both headless MuJoCo contact simulation and photorealistic Cycles rendering.'}
      </p>
    </div>
  )
}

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
