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
  img: string
  headline: string
  detail: string
  meta: string
}

const REAL_MILESTONES: MilestoneTrial[] = [
  {
    trial: 'Trial #1',
    release: 'release_sim_v1 · zero-shot',
    tag: 'CV + Floor',
    img: '/writing/heuristic-lid-opening/images/real-t01-shove.webp',
    headline: '-7.2 mm X bias shoves the 3.9 mm/side collar',
    detail:
      '100/100 in blind sim, failed on Step 11 on real hardware. The flared grey collar only leaves 3.9 mm per side for Metal, and the sim lacked Rust’s z_min = -0.035 m keep_in floor.',
    meta: '11/11 replay · 0 faults',
  },
  {
    trial: 'Trial #4',
    release: 'release_r3',
    tag: 'Protocol',
    img: '/writing/heuristic-lid-opening/images/real-t04-slide.webp',
    headline: 'First full Metal base pin + 4-step slide on a +17° box',
    detail:
      'Closed-loop wrist jaw-bisector servoing nailed the base dead-center (81.0 mm, -1.00 N·m) and slid cleanly to the work pose — then tripped a PiPER gripper speed cap (0.43 > 0.20).',
    meta: '42/42 replay · 0 faults',
  },
  {
    trial: 'Trial #5',
    release: 'release_r4',
    tag: 'Calibration',
    img: '/writing/heuristic-lid-opening/images/real-t05-piper-arrived.webp',
    headline: 'PiPER arrives dead-center — exposes a 259 px calibration bug',
    detail:
      'PiPER parked right in front of the latch, revealing that S4D’s 8-corner wrist calibration had saturated its Z bound (+50.5 mm). Restoring the 55-landmark fit locked it sub-millimeter.',
    meta: '40/40 replay · 0 faults',
  },
  {
    trial: 'Trial #9',
    release: 'release_r8',
    tag: 'Contact',
    img: '/writing/heuristic-lid-opening/images/real-t09-lock.webp',
    headline: '0.0 mm lateral lock and solid 13.5 mm tab bites (x3)',
    detail:
      'Post-slide overview re-lock and true fingertip geometry put both jaws dead-center on the 14 mm hanging U-loop. Pulling 8 mm straight outward yanked the jaws off the 2.5 mm tab before lifting.',
    meta: '87/87 replay · 0 faults',
  },
  {
    trial: 'Trial #10',
    release: 'release_r9',
    tag: 'Friction Wall',
    img: '/writing/heuristic-lid-opening/images/real-t10-slip.webp',
    headline: 'Horizontal side-pinch hits the μ ≈ 0.25 polypropylene ceiling',
    detail:
      'Full 65-step pipeline ran with zero blocks, yet roll=0° horizontal jaws simply slid straight up the smooth plastic tab without popping the catch. Time to ditch friction-closure.',
    meta: '65/65 replay · 0 faults',
  },
  {
    trial: 'Trial #13',
    release: 'release_r11',
    tag: 'Breakthrough',
    img: '/writing/heuristic-lid-opening/images/real-t13-bind.webp',
    headline: '+90° vertical sandwich pops the latch on Attempt #1 — then binds at 35°',
    detail:
      'After bridging a 126.3 mm clamped Rust IK trap at J2=0, the vertical jaw sandwich snapped the latch open immediately (force dropped 12.7 -> 2.5 N). Rigid clamping past 30° hit |J5| = 3.84 > 3.80 N·m.',
    meta: '59/59 replay · 0 faults',
  },
  {
    trial: 'Trial #14',
    release: 'release_r12 · VICTORY',
    tag: '180° Open',
    img: '/writing/heuristic-lid-opening/images/real-t14-done180.webp',
    headline: 'Auto-regrip -> latch pop -> 35° slack -> 180° flat open (DONE)',
    detail:
      'Attempt #1 slipped; classify_latch() caught it in 4 ms, shifted +2 mm deeper, popped the latch, opened to 33.5 mm at 35° (cutting sweep |J5| by 72%), lowered Metal’s rear jaw, and verified all 96 tips on two cameras.',
    meta: '65/65 replay · 1,253 SHA-256 logs · 0 faults',
  },
]

export function RealTrialStepper() {
  const [idx, setIdx] = useState(REAL_MILESTONES.length - 1)
  const cur = REAL_MILESTONES[idx]

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {REAL_MILESTONES.map((m, i) => (
          <button
            key={m.trial}
            type="button"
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

      <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
        <img
          src={cur.img}
          alt={`${cur.trial}: ${cur.headline}`}
          className="block aspect-[16/10] w-full object-cover"
        />
      </div>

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
        Raw live-robot telemetry aligned to final latch clamp (t = 0 s). Drag the cursor to -8 s to watch Trial #14’s Attempt #1 slip and automatic +2 mm regrip, then drag to +5 s to see Trial #13 spike to 3.84 N·m while Trial #14 glides at ≤ 1.09 N·m.
      </p>
    </div>
  )
}
