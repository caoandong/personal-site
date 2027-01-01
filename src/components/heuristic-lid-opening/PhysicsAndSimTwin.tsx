'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { LID_DATA } from '@/app/writing/heuristic-lid-opening/data'

const emptySubscribe = () => () => {}

function useChartPalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    dark,
    grid: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
    axis: dark ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.22)',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    blue: dark ? '#4c8fe8' : '#2563eb',
    amber: dark ? '#d4943a' : '#d97706',
    green: dark ? '#34d399' : '#059669',
    red: dark ? '#f87171' : '#dc2626',
  }
}

const WIPE_VIEWS = [
  {
    id: 'wrist' as const,
    label: 'Metal wrist · 64° open',
    realSrc: '/writing/heuristic-lid-opening/images/parity-open-mw-real.webp',
    simSrc: '/writing/heuristic-lid-opening/images/parity-open-mw-sim.webp',
    caption:
      'Same joint sample, zero time shift: real metal_wrist camera (left) wiped against the MuJoCo 3.6 twin (right) mid-opening at 64.1°.',
  },
  {
    id: 'overview' as const,
    label: 'Overview · 64° open',
    realSrc: '/writing/heuristic-lid-opening/images/parity-open-ov-real.webp',
    simSrc: '/writing/heuristic-lid-opening/images/parity-open-ov-sim.webp',
    caption:
      'Calibrated overview camera (left) vs. MuJoCo 3.6 (right). The twin skips photorealism and nails geometry, camera intrinsics, and contact physics.',
  },
  {
    id: 'rest' as const,
    label: 'Overview · rest',
    realSrc: '/writing/heuristic-lid-opening/images/parity-rest-real.webp',
    simSrc: '/writing/heuristic-lid-opening/images/parity-rest-sim.webp',
    caption:
      'Rest pose registration across Metal, PiPER, the 96-well plate, the pipette stand, and the latched tip box.',
  },
]

export function RealVsSimWipe() {
  const [viewId, setViewId] = useState<'wrist' | 'overview' | 'rest'>('wrist')
  const [pos, setPos] = useState(50)
  const cur = WIPE_VIEWS.find((v) => v.id === viewId) ?? WIPE_VIEWS[0]

  return (
    <div className="not-prose my-12 space-y-3">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {WIPE_VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setViewId(v.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              viewId === v.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="relative aspect-[16/9] w-full select-none overflow-hidden rounded-xl bg-[#0d0d0c]">
        <img
          src={cur.simSrc}
          alt="MuJoCo 3.6 digital twin"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <img
            src={cur.realSrc}
            alt="Real robot camera"
            className="h-full w-full object-cover"
          />
        </div>

        <span className="pointer-events-none absolute top-3 left-3 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white backdrop-blur-xs">
          Real camera
        </span>
        <span className="pointer-events-none absolute top-3 right-3 rounded-md bg-black/55 px-2 py-0.5 font-mono text-[11px] text-white backdrop-blur-xs">
          MuJoCo 3.6 twin
        </span>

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
          aria-label="Compare real robot camera and MuJoCo digital twin"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <p className="text-sm text-muted-foreground">{cur.caption}</p>
    </div>
  )
}

export function ContactPhysicsExplorer() {
  const c = useChartPalette()
  const [tab, setTab] = useState<'latch' | 'crush' | 'slip'>('latch')

  const W = 720
  const H = 285
  const ml = 48
  const mr = 24
  const mt = 24
  const mb = 44
  const pw = W - ml - mr
  const ph = H - mt - mb

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {[
          { id: 'latch' as const, label: 'Directional latch forces' },
          { id: 'crush' as const, label: 'PP wall crush & bind' },
          { id: 'slip' as const, label: 'Clock-aligned PP slip' },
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

      <div className="rounded-xl bg-foreground/[0.03] p-5">
        {tab === 'latch' && (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 5, 10, 15, 20, 25].map((v) => {
              const y = mt + ph * (1 - v / 26)
              return (
                <g key={v}>
                  <line x1={ml} x2={W - mr} y1={y} y2={y} stroke={v === 0 ? c.axis : c.grid} />
                  <text
                    x={ml - 8}
                    y={y + 4}
                    textAnchor="end"
                    fill={c.muted}
                    fontSize="10.5"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {v} N
                  </text>
                </g>
              )
            })}

            {/* Real Run #2 pop band */}
            <rect
              x={ml}
              y={mt + ph * (1 - 7.5 / 26)}
              width={pw}
              height={ph * ((7.5 - 4.5) / 26)}
              fill={c.green}
              opacity={0.12}
            />
            <text x={ml + 8} y={mt + ph * (1 - 7.5 / 26) - 6} textAnchor="start" fill={c.green} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              Real Run #2 unlatch band (4.5–7.5 N)
            </text>

            {LID_DATA.latchForces.map((d, i) => {
              const step = pw / LID_DATA.latchForces.length
              const bw = step * 0.56
              const x = ml + i * step + (step - bw) / 2
              const bh = (d.n / 26) * ph
              const y = mt + ph - bh
              const col =
                d.kind === 'flex'
                  ? c.green
                  : d.kind === 'shut'
                    ? c.amber
                    : d.kind === 'easy' || d.kind === 'jam'
                      ? c.red
                      : c.blue
              return (
                <g key={d.label}>
                  <rect x={x} y={y} width={bw} height={bh} rx="4" fill={col} opacity={d.kind === 'easy' ? 0.55 : 0.88} />
                  <text
                    x={x + bw / 2}
                    y={y - 6}
                    textAnchor="middle"
                    fill={c.ink}
                    fontSize="10.5"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {d.n.toFixed(1)}
                  </text>
                  <text
                    x={x + bw / 2}
                    y={mt + ph + 16}
                    textAnchor="middle"
                    fill={c.muted}
                    fontSize="9.8"
                  >
                    {d.label}
                  </text>
                  {d.kind === 'shut' && (
                    <text x={x + bw / 2} y={mt + ph + 29} textAnchor="middle" fill={c.amber} fontSize="9">
                      stays shut
                    </text>
                  )}
                </g>
              )
            })}
          </svg>
        )}

        {tab === 'crush' && (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 0.5, 1.0, 1.5, 2.0, 2.5].map((v) => {
              const y = mt + ph * (1 - v / 2.6)
              return (
                <g key={v}>
                  <line x1={ml} x2={W - mr - 46} y1={y} y2={y} stroke={v === 0 ? c.axis : c.grid} />
                  <text x={ml - 8} y={y + 4} textAnchor="end" fill={c.blue} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                    {v.toFixed(1)} mm
                  </text>
                </g>
              )
            })}
            {[0, 10, 20, 30, 40, 50].map((f) => {
              const x = ml + (f / 54) * (pw - 46)
              return (
                <text key={f} x={x} y={mt + ph + 18} textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                  {f} N
                </text>
              )
            })}
            <text x={ml + (pw - 46) / 2} y={mt + ph + 36} textAnchor="middle" fill={c.muted} fontSize="10.5">
              Metal lateral pinch force on grey base (N)
            </text>

            {/* Linear fit line k = 17.05 N/mm */}
            <line
              x1={ml}
              y1={mt + ph}
              x2={ml + (40 / 54) * (pw - 46)}
              y2={mt + ph * (1 - (40 / 17.05) / 2.6)}
              stroke={c.blue}
              strokeDasharray="4 4"
              strokeWidth="1.2"
              opacity={0.6}
            />

            {/* Measured H1 wall deflection points */}
            {LID_DATA.wallCrush.jawForceN.map((f, i) => {
              const x = ml + (f / 54) * (pw - 46)
              const y = mt + ph * (1 - LID_DATA.wallCrush.deflectionMm[i] / 2.6)
              const bottomOut = i === LID_DATA.wallCrush.jawForceN.length - 1
              return (
                <circle
                  key={f}
                  cx={x}
                  cy={y}
                  r={bottomOut ? 5.2 : 4.2}
                  fill={bottomOut ? c.red : c.blue}
                />
              )
            })}

            {/* 3D Latch pop force vs pinch (right scale 0..22 N) */}
            <path
              d={
                'M' +
                LID_DATA.wallCrush.pinchPop
                  .map((pt) => {
                    const x = ml + (pt.pinchN / 54) * (pw - 46)
                    const y = mt + ph * (1 - pt.popN / 22)
                    return `${x.toFixed(1)} ${y.toFixed(1)}`
                  })
                  .join(' L')
              }
              fill="none"
              stroke={c.green}
              strokeWidth="2"
            />
            {LID_DATA.wallCrush.pinchPop.map((pt) => {
              const x = ml + (pt.pinchN / 54) * (pw - 46)
              const y = mt + ph * (1 - pt.popN / 22)
              const isLeft = pt.pinchN === 0
              return (
                <g key={pt.pinchN}>
                  <circle cx={x} cy={y} r="4.5" fill={c.green} />
                  <text
                    x={isLeft ? x + 8 : x}
                    y={y - 9}
                    textAnchor={isLeft ? 'start' : 'middle'}
                    fill={c.green}
                    fontSize="10"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {pt.popN} N
                  </text>
                </g>
              )
            })}
            <text x={W - mr - 38} y={mt + 12} fill={c.green} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              pop force
            </text>
            <text x={ml + 12} y={mt + 14} fill={c.blue} fontSize="10.5">
              Measured wall stiffness: k = 17.05 N/mm (R² = 0.9922) · rack bottom-out at 82.4 mm
            </text>
          </svg>
        )}

        {tab === 'slip' && (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 10, 20, 30].map((mm) => {
              const y = mt + ph * (1 - mm / 32)
              return (
                <g key={mm}>
                  <line x1={ml} x2={W - mr} y1={y} y2={y} stroke={mm === 0 ? c.axis : c.grid} />
                  <text x={ml - 8} y={y + 4} textAnchor="end" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                    {mm} mm
                  </text>
                </g>
              )
            })}
            {[0, 1, 2, 3, 4].map((s) => {
              const x = ml + ((s + 0.4) / 4.4) * pw
              return (
                <text key={s} x={x} y={mt + ph + 18} textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                  +{s}s
                </text>
              )
            })}
            <text x={ml + pw / 2} y={mt + ph + 36} textAnchor="middle" fill={c.muted} fontSize="10.5">
              Time relative to lift start (0.0 s clock shift)
            </text>

            {/* Real 118 ms <10 mm bracket */}
            <rect
              x={ml + ((LID_DATA.slipCollapse.bracketS[0] + 0.4) / 4.4) * pw}
              y={mt}
              width={((LID_DATA.slipCollapse.bracketS[1] - LID_DATA.slipCollapse.bracketS[0]) / 4.4) * pw}
              height={ph}
              fill={c.amber}
              opacity={0.25}
            />
            <line
              x1={ml + ((LID_DATA.slipCollapse.simCrossS + 0.4) / 4.4) * pw}
              x2={ml + ((LID_DATA.slipCollapse.simCrossS + 0.4) / 4.4) * pw}
              y1={mt}
              y2={mt + ph}
              stroke={c.blue}
              strokeDasharray="3 3"
              strokeWidth="1.4"
            />

            {/* Real trace */}
            <path
              d={
                'M' +
                LID_DATA.slipCollapse.timesS
                  .map((s, i) => {
                    const x = ml + ((s + 0.4) / 4.4) * pw
                    const y = mt + ph * (1 - LID_DATA.slipCollapse.realMm[i] / 32)
                    return `${x.toFixed(1)} ${y.toFixed(1)}`
                  })
                  .join(' L')
              }
              fill="none"
              stroke={c.ink}
              strokeWidth="2.2"
            />
            {/* Sim trace */}
            <path
              d={
                'M' +
                LID_DATA.slipCollapse.timesS
                  .map((s, i) => {
                    const x = ml + ((s + 0.4) / 4.4) * pw
                    const y = mt + ph * (1 - LID_DATA.slipCollapse.simMm[i] / 32)
                    return `${x.toFixed(1)} ${y.toFixed(1)}`
                  })
                  .join(' L')
              }
              fill="none"
              stroke={c.blue}
              strokeDasharray="6 4"
              strokeWidth="2.2"
            />
            {LID_DATA.slipCollapse.timesS.map((s, i) => {
              const x = ml + ((s + 0.4) / 4.4) * pw
              return (
                <g key={s}>
                  <circle cx={x} cy={mt + ph * (1 - LID_DATA.slipCollapse.realMm[i] / 32)} r="4.8" fill={c.ink} />
                  <circle cx={x} cy={mt + ph * (1 - LID_DATA.slipCollapse.simMm[i] / 32)} r="3.4" fill={c.blue} />
                </g>
              )
            })}
            <text x={W - mr - 8} y={mt + 18} textAnchor="end" fill={c.ink} fontSize="11">
              Real: [28.0, 7.6, 1.2] mm  ·  Sim: [28.0, 7.80, 1.04] mm
            </text>
            <text x={W - mr - 8} y={mt + 35} textAnchor="end" fill={c.blue} fontSize="10.5">
              Sim crosses 10 mm at +0.519 s — dead inside the 118 ms real bracket
            </text>
            <text x={W - mr - 8} y={mt + 52} textAnchor="end" fill={c.green} fontSize="10.5">
              10 / 10 historical real-failure L1 replay windows PASS (82 / 82 gates)
            </text>
          </svg>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {tab === 'latch'
          ? 'All latch resistance comes from 3D contact geometry — zero analytical detent cheats. Before direct hardware probes, our easy sim popped at 0.81 N; on the real box, 7.56 N straight up stays shut.'
          : tab === 'crush'
            ? 'Direct squeeze sweep on the real grey base (blue) coupled via a deadband tendon to the front catch boss (green): squeezing past 14 N monotonically locks the latch tighter.'
            : 'Slip-speed-dependent friction reproduces smooth polypropylene aperture collapse on the exact hardware clock with zero time shift.'}
      </p>
    </div>
  )
}
