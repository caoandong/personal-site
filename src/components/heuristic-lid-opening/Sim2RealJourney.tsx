'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { LID_DATA } from '@/app/writing/heuristic-lid-opening/data'
import { SyncedRolloutPlayer, type SyncedRolloutSpec } from './SyncedRolloutPlayer'
import { TRIAL_14_SPEC } from './MediaFigures'

const emptySubscribe = () => () => {}

function useChartPalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    dark,
    grid: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
    axis: dark ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.22)',
    cursor: dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.38)',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    blue: dark ? '#4c8fe8' : '#2563eb',
    amber: dark ? '#d4943a' : '#d97706',
    green: dark ? '#34d399' : '#059669',
    red: dark ? '#f87171' : '#dc2626',
  }
}

interface MilestoneTrial {
  trial: string
  release: string
  tag: string
  spec: SyncedRolloutSpec
  headline: string
  detail: string
  meta: string
}

const REAL_MILESTONES: MilestoneTrial[] = [
  {
    trial: 'Trial #1',
    release: 'release_sim_v1 · zero-shot',
    tag: 'Position',
    spec: {
      id: 'trial-01',
      cardHeader: 'Trial 1 · Zero-shot',
      cardSummary: '100/100 in blind sim. On hardware, -7.2 mm X bias clips the 3.9 mm collar and shoves the box.',
      defaultRate: 2,
    },
    headline: 'The gripper clips a corner',
    detail:
      'We were off by 7.2 mm with only 3.9 mm to spare. The next move violated a height limit we’d left out of the simulation.',
    meta: 'Zero-shot',
  },
  {
    trial: 'Trial #4',
    release: 'release_r3',
    tag: 'Speed',
    spec: {
      id: 'trial-04',
      cardHeader: 'Trial 4 · release_r3',
      cardSummary: 'Left arm pins and slides the base cleanly, then trips a 0.20 gripper speed cap in the driver.',
      defaultRate: 2,
    },
    headline: 'The left arm holds the base',
    detail:
      'The simulator accepted a gripper speed of 0.43. The hardware driver capped it at 0.20.',
    meta: '42/42 replay · 0 faults',
  },
  {
    trial: 'Trial #5',
    release: 'release_r4',
    tag: 'Calibration',
    spec: {
      id: 'trial-05',
      cardHeader: 'Trial 5 · release_r4',
      cardSummary: 'Right arm arrives at the latch, exposing a 259 px wrist-camera Z-bound calibration error.',
      defaultRate: 2,
    },
    headline: 'The wrist camera puts the latch too low',
    detail:
      'The camera calibration put the tab 259 pixels below its actual position in the image. We recalibrated with 55 reference points.',
    meta: '40/40 replay · 0 faults',
  },
  {
    trial: 'Trial #9',
    release: 'release_r8',
    tag: 'Contact',
    spec: {
      id: 'trial-09',
      cardHeader: 'Trial 9 · release_r8',
      cardSummary: 'Dead-center 0.0 mm lock and three solid 13.5 mm bites, before pulling too far outward.',
      defaultRate: 4,
    },
    headline: 'The fingers catch the tab three times',
    detail:
      'The grip holds until the arm pulls too far out before it starts to lift.',
    meta: '87/87 replay · 0 faults',
  },
  {
    trial: 'Trial #10',
    release: 'release_r9',
    tag: 'Slip',
    spec: {
      id: 'trial-10',
      cardHeader: 'Trial 10 · release_r9',
      cardSummary: 'Horizontal 0° jaws slide straight up the smooth polypropylene tab without popping the catch.',
      defaultRate: 2,
    },
    headline: 'The gripper slides up the tab',
    detail:
      'The fingers slide along the smooth plastic and clear the top of the lid. The latch stays closed.',
    meta: '65/65 replay · 0 faults',
  },
  {
    trial: 'Trial #13',
    release: 'release_r11',
    tag: 'Hinge',
    spec: {
      id: 'trial-13',
      cardHeader: 'Trial 13 · release_r11',
      cardSummary: '+90° vertical sandwich pops the latch on Attempt 1, then binds the hinge at 35° (|J5| = 3.84 N·m).',
      defaultRate: 2,
    },
    headline: 'The latch opens and the hinge binds',
    detail:
      'The wrist keeps the same angle while the lid pivots. Torque reaches 3.84 N·m, just above the 3.80 N·m limit.',
    meta: '59/59 replay · 0 faults',
  },
  {
    trial: 'Trial #14',
    release: 'release_r12',
    tag: 'Open',
    spec: TRIAL_14_SPEC,
    headline: 'The lid folds flat on the second try',
    detail:
      'The right gripper reaches 2 mm deeper and lifts the lid. Two cameras confirm that the yellow rack is exposed.',
    meta: 'Trial 15 also succeeded',
  },
]

export function RealTrialStepper() {
  const [idx, setIdx] = useState(0)
  const cur = REAL_MILESTONES[idx]

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {REAL_MILESTONES.map((m, i) => (
          <button
            key={m.trial}
            type="button"
            aria-pressed={idx === i}
            onClick={() => setIdx(i)}
            className={`rounded-md px-2.5 py-1.5 font-mono text-xs transition-colors ${
              idx === i
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {m.trial}
          </button>
        ))}
      </div>

      <SyncedRolloutPlayer key={cur.spec.id} spec={cur.spec} />

      <div className="space-y-1.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded bg-foreground/[0.07] px-2 py-0.5 font-mono text-[11px] text-heading">
              {cur.tag}
            </span>
            <span className="text-sm font-normal text-heading">{cur.headline}</span>
          </div>
          <span className="font-mono text-xs text-muted-foreground">{cur.meta}</span>
        </div>
        <p className="text-sm text-muted-foreground">{cur.detail}</p>
      </div>
    </div>
  )
}

function nearestPoint(
  arr: readonly { t: number; pw: number; j5: number; pf: number; phase: string }[],
  t: number
) {
  let best = arr[0]
  let bestD = Infinity
  for (const p of arr) {
    const d = Math.abs(p.t - t)
    if (d < bestD) {
      bestD = d
      best = p
    }
  }
  return best
}

export function LiveTelemetryScrubber() {
  const c = useChartPalette()
  const [cursorT, setCursorT] = useState(5.2)

  const t10 = LID_DATA.traces.t10
  const t13 = LID_DATA.traces.t13
  const t14 = LID_DATA.traces.t14

  const p10 = nearestPoint(t10, cursorT)
  const p13 = nearestPoint(t13, cursorT)
  const p14 = nearestPoint(t14, cursorT)

  const W = 720
  const H = 326
  const ml = 46
  const mr = 18
  const pw = W - ml - mr
  const tMin = -13
  const tMax = 31

  const sx = (t: number) => ml + ((t - tMin) / (tMax - tMin)) * pw
  const lineOf = (
    arr: readonly { t: number; pw: number; j5: number; pf: number }[],
    key: 'pw' | 'j5',
    y0: number,
    h: number,
    maxV: number
  ) =>
    'M' +
    arr
      .map((p) => `${sx(p.t).toFixed(1)} ${(y0 + h * (1 - p[key] / maxV)).toFixed(1)}`)
      .join(' L')

  const cx = sx(cursorT)

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="space-y-4 rounded-xl bg-foreground/[0.03] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span className="inline-flex items-center gap-1.5">
              <i className="inline-block h-2 w-2 rounded-full" style={{ background: c.muted }} />
              Trial #10 · 0° side-pinch
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="inline-block h-2 w-2 rounded-full" style={{ background: c.red }} />
              Trial #13 · +90° rigid clamp
            </span>
            <span className="inline-flex items-center gap-1.5">
              <i className="inline-block h-2 w-2 rounded-full" style={{ background: c.green }} />
              Trial #14 · +90° + 35° slack (180°)
            </span>
          </div>
          <span className="font-mono text-heading">t = {cursorT >= 0 ? `+${cursorT.toFixed(1)}` : cursorT.toFixed(1)} s</span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none overflow-visible">
          {/* Top panel: Gripper opening (mm), y = 26..126 */}
          <text x={ml} y={14} fill={c.muted} fontSize="10">
            PiPER gripper opening — Trial #14 auto-regrips at -8 s and jumps to 33.5 mm slack at +7 s
          </text>
          {[10, 25, 45].map((v) => {
            const y = 26 + 100 * (1 - v / 50)
            return (
              <g key={`pw-${v}`}>
                <line x1={ml} x2={W - mr} y1={y} y2={y} stroke={c.grid} />
                <text x={ml - 8} y={y + 3.5} textAnchor="end" fill={c.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
                  {v}mm
                </text>
              </g>
            )
          })}
          <path d={lineOf(t10, 'pw', 26, 100, 50)} fill="none" stroke={c.muted} strokeWidth="1.5" opacity={0.7} />
          <path d={lineOf(t13, 'pw', 26, 100, 50)} fill="none" stroke={c.red} strokeWidth="1.8" opacity={0.85} />
          <path d={lineOf(t14, 'pw', 26, 100, 50)} fill="none" stroke={c.green} strokeWidth="2.2" />

          {/* Bottom panel: |J5| wrist pitch torque (Nm), y = 164..284 */}
          <text x={ml} y={152} fill={c.muted} fontSize="10">
            PiPER wrist torque |J5| (N·m) — dashed red line: Trial #13’s 3.80 N·m guard
          </text>
          {[0, 2, 3.8].map((v) => {
            const y = 164 + 120 * (1 - v / 4.8)
            return (
              <g key={`j5-${v}`}>
                <line
                  x1={ml}
                  x2={W - mr}
                  y1={y}
                  y2={y}
                  stroke={v === 3.8 ? c.red : v === 0 ? c.axis : c.grid}
                  strokeDasharray={v === 3.8 ? '4 4' : undefined}
                />
                <text x={ml - 8} y={y + 3.5} textAnchor="end" fill={v === 3.8 ? c.red : c.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
                  {v.toFixed(1)}
                </text>
              </g>
            )
          })}
          <path d={lineOf(t10, 'j5', 164, 120, 4.8)} fill="none" stroke={c.muted} strokeWidth="1.5" opacity={0.7} />
          <path d={lineOf(t13, 'j5', 164, 120, 4.8)} fill="none" stroke={c.red} strokeWidth="1.8" opacity={0.85} />
          <path d={lineOf(t14, 'j5', 164, 120, 4.8)} fill="none" stroke={c.green} strokeWidth="2.2" />

          {/* T13 mid-move 3.84 Nm guard trip marker (settled step reads 3.35 Nm at t=6.3s) */}
          <line
            x1={sx(5.85)}
            x2={sx(5.85)}
            y1={164 + 120 * (1 - 3.84 / 4.8)}
            y2={164 + 120 * (1 - 3.25 / 4.8)}
            stroke={c.red}
            strokeDasharray="2 2"
            strokeWidth="1.2"
          />
          <circle cx={sx(5.85)} cy={164 + 120 * (1 - 3.84 / 4.8)} r="4" fill={c.red} />
          <text x={sx(5.85) + 8} y={164 + 120 * (1 - 3.84 / 4.8) - 5} fill={c.red} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            3.84 N·m trip
          </text>

          {/* Clamp alignment line t=0 */}
          <line x1={sx(0)} x2={sx(0)} y1={26} y2={284} stroke={c.axis} strokeDasharray="2 3" />
          <text x={sx(0) + 4} y={298} fill={c.muted} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            t=0 clamp
          </text>

          {/* Interactive cursor */}
          <line x1={cx} x2={cx} y1={26} y2={284} stroke={c.cursor} strokeWidth="1.2" />

          {[-10, 0, 10, 20, 30].map((s) => (
            <text key={s} x={sx(s)} y={314} textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              {s >= 0 ? `+${s}s` : `${s}s`}
            </text>
          ))}
        </svg>

        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground">scrub</span>
          <input
            type="range"
            min={tMin}
            max={tMax}
            step={0.2}
            value={cursorT}
            onChange={(e) => setCursorT(Number(e.target.value))}
            aria-label="Scrub live robot telemetry time"
            className="h-1.5 flex-1 cursor-pointer accent-foreground"
          />
        </div>

        <div className="grid gap-2 text-xs sm:grid-cols-3">
          <div className="rounded-lg bg-background/70 px-3 py-2">
            <div className="font-mono text-muted-foreground">Trial #10 (0° pinch)</div>
            <div className="mt-1 font-mono text-[11.5px] text-heading">
              gap {p10.pw} mm · F {p10.pf.toFixed(1)} N
            </div>
            <div className="font-mono text-[11.5px] text-muted-foreground">
              |J5| {p10.j5.toFixed(2)} N·m
            </div>
          </div>
          <div className="rounded-lg bg-background/70 px-3 py-2">
            <div className="font-mono" style={{ color: c.red }}>
              Trial #13 (+90° rigid)
            </div>
            <div className="mt-1 font-mono text-[11.5px] text-heading">
              gap {p13.pw} mm · F {p13.pf.toFixed(1)} N
            </div>
            <div className="font-mono text-[11.5px] text-muted-foreground">
              |J5| {p13.j5.toFixed(2)} N·m
            </div>
          </div>
          <div className="rounded-lg bg-background/70 px-3 py-2">
            <div className="font-mono" style={{ color: c.green }}>
              Trial #14 (+90° + slack)
            </div>
            <div className="mt-1 font-mono text-[11.5px] text-heading">
              gap {p14.pw} mm · F {p14.pf.toFixed(1)} N
            </div>
            <div className="font-mono text-[11.5px] text-muted-foreground">
              |J5| {p14.j5.toFixed(2)} N·m
            </div>
          </div>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        Zero marks the final grasp in each trial. At −8 seconds you can see the slip in trial 14. At +5 seconds compare the wrist torque in trials 13 and 14.
      </p>
    </div>
  )
}
