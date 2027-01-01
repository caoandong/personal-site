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

export function AgentVsHlScatter() {
  const c = useChartPalette()
  const [hovered, setHovered] = useState<string | null>('HL')

  const W = 720
  const H = 300
  const ml = 50
  const mr = 24
  const mt = 20
  const mb = 44
  const pw = W - ml - mr
  const ph = H - mt - mb

  const sx = (s: number) => ml + (s / 1000) * pw
  const sy = (calls: number) => mt + ph * (1 - calls / 380)

  const selectedRun =
    hovered === 'HL'
      ? {
          id: 'release_r12 (Trial #14)',
          meta: '81.5 s · 65 steps · 7 image looks · 0 faults · 4 ms/step',
          note: 'Same model (GPT Astra), moved offline to write 1,108 lines of pure Python + OpenCV. Self-recovered from Attempt #1 slip and flipped the lid 180° flat.',
        }
      : (() => {
          const r = LID_DATA.agentRuns.find((x) => x.id === hovered)
          if (!r) return null
          return {
            id: `${r.id} (Direct online Astra · Era ${r.era})`,
            meta: `${r.dur_s} s · ${r.calls} calls · ${r.looks} looks · |J5| ${r.max_j5_nm} N·m${r.fault ? ' · HW FAULT' : ''}`,
            note: r.note,
          }
        })()

  return (
    <div className="not-prose my-12 space-y-3">
      <div className="rounded-xl bg-foreground/[0.03] p-5">
        <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.green }} />
            Zero-NN HL code (180° open)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.amber }} />
            Direct VLM opened (1/17)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.red }} />
            Direct VLM HW fault (9/17)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: c.muted }} />
            Direct VLM failed clean (7/17)
          </span>
        </div>

        <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none overflow-visible">
          {[0, 100, 200, 300].map((v) => (
            <g key={v}>
              <line x1={ml} x2={W - mr} y1={sy(v)} y2={sy(v)} stroke={v === 0 ? c.axis : c.grid} />
              <text x={ml - 8} y={sy(v) + 4} textAnchor="end" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                {v}
              </text>
            </g>
          ))}
          {[0, 200, 400, 600, 800, 1000].map((s) => (
            <text key={s} x={sx(s)} y={mt + ph + 18} textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              {s}s
            </text>
          ))}
          <text x={ml + pw / 2} y={mt + ph + 36} textAnchor="middle" fill={c.muted} fontSize="10.5">
            Episode duration (seconds) — hover or click any run
          </text>
          <text
            x={14}
            y={mt + ph / 2}
            textAnchor="middle"
            fill={c.muted}
            fontSize="10.5"
            transform={`rotate(-90 14 ${mt + ph / 2})`}
          >
            Tool / action calls
          </text>

          {LID_DATA.agentRuns.map((r) => {
            const x = sx(r.dur_s)
            const y = sy(r.calls)
            const col = r.lid_open ? c.amber : r.fault ? c.red : c.muted
            const active = hovered === r.id
            return (
              <g
                key={r.id}
                style={{ cursor: 'pointer' }}
                onMouseEnter={() => setHovered(r.id)}
                onClick={() => setHovered(r.id)}
              >
                <circle
                  cx={x}
                  cy={y}
                  r={active ? 7.5 : 5.2}
                  fill={col}
                  opacity={hovered && !active ? 0.45 : 0.9}
                  stroke={active ? c.ink : 'none'}
                  strokeWidth="1.4"
                />
              </g>
            )
          })}

          {/* Zero-NN HL release_r12 */}
          <g
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setHovered('HL')}
            onClick={() => setHovered('HL')}
          >
            <circle
              cx={sx(81.5)}
              cy={sy(65)}
              r={hovered === 'HL' ? 9 : 7}
              fill={c.green}
              stroke={c.ink}
              strokeWidth="1.6"
            />
            <text x={sx(81.5) + 13} y={sy(65) + 4} fill={c.green} fontSize="11" fontWeight="500">
              release_r12 (81.5 s, 180° open)
            </text>
          </g>
        </svg>

        {selectedRun && (
          <div className="mt-3 rounded-lg bg-background/70 px-3.5 py-2.5 text-sm">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className="font-normal text-heading">{selectedRun.id}</span>
              <span className="font-mono text-xs text-muted-foreground">{selectedRun.meta}</span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{selectedRun.note}</p>
          </div>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        All 17 prior direct online GPT Astra runs (2.13 hours, 2,653 tool calls, 1/17 opened, 9/17 hardware faults) versus the frozen zero-NN code policy distilled offline by the exact same model.
      </p>
    </div>
  )
}

export function OfflineEvolutionChart() {
  const c = useChartPalette()
  const [metric, setMetric] = useState<'suites' | 'parsimony'>('suites')

  const W = 720
  const H = 285
  const ml = 46
  const mr = 20
  const mt = 20
  const mb = 44
  const pw = W - ml - mr
  const ph = H - mt - mb
  const data = LID_DATA.offlineIters

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex gap-1 rounded-lg bg-foreground/[0.06] p-1">
        <button
          type="button"
          onClick={() => setMetric('suites')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            metric === 'suites'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          Orthogonal suites
        </button>
        <button
          type="button"
          onClick={() => setMetric('parsimony')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            metric === 'parsimony'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          LOC &amp; scalar regularization
        </button>
      </div>

      <div className="rounded-xl bg-foreground/[0.03] p-5">
        {metric === 'suites' ? (
          <>
            <div className="mb-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-xs" style={{ background: c.blue }} />
                dev64 nominal
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-xs" style={{ background: c.amber }} />
                stress32 (CAN jitter)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-2.5 w-2.5 rounded-xs" style={{ background: c.green }} />
                droop8 (+45 mm shift)
              </span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
              {[0, 25, 50, 75, 100].map((v) => {
                const y = mt + ph * (1 - v / 105)
                return (
                  <g key={v}>
                    <line x1={ml} x2={W - mr} y1={y} y2={y} stroke={v === 0 ? c.axis : c.grid} />
                    <text x={ml - 8} y={y + 4} textAnchor="end" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                      {v}%
                    </text>
                  </g>
                )
              })}
              {data.map((d, i) => {
                const step = pw / data.length
                const bw = step * 0.22
                const cx = ml + i * step + step / 2
                const vals = [
                  { v: d.dev64, col: c.blue, dx: -bw * 1.1 },
                  { v: d.stress32, col: c.amber, dx: 0 },
                  { v: d.droop8, col: c.green, dx: bw * 1.1 },
                ]
                return (
                  <g key={d.id}>
                    {vals.map((b, j) => {
                      const bh = (b.v / 105) * ph
                      return (
                        <rect
                          key={j}
                          x={cx + b.dx - bw / 2}
                          y={mt + ph - bh}
                          width={bw}
                          height={bh}
                          rx="2"
                          fill={b.col}
                          opacity={0.9}
                        />
                      )
                    })}
                    <text x={cx} y={mt + ph + 16} textAnchor="middle" fill={c.ink} fontSize="9.8" fontFamily="ui-monospace, SFMono-Regular, monospace">
                      i{String(i).padStart(2, '0')}
                    </text>
                    <text x={cx} y={mt + ph + 30} textAnchor="middle" fill={c.muted} fontSize="8.6">
                      {d.label.split('·')[0].trim()}
                    </text>
                  </g>
                )
              })}
            </svg>
          </>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 400, 800, 1200].map((v) => {
              const y = mt + ph * (1 - v / 1350)
              return (
                <g key={v}>
                  <line x1={ml} x2={W - mr} y1={y} y2={y} stroke={v === 0 ? c.axis : v === 1200 ? c.red : c.grid} strokeDasharray={v === 1200 ? '4 4' : undefined} />
                  <text x={ml - 8} y={y + 4} textAnchor="end" fill={v === 1200 ? c.red : c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
                    {v}
                  </text>
                </g>
              )
            })}
            <text x={W - mr} y={mt + ph * (1 - 1200 / 1350) - 5} textAnchor="end" fill={c.red} fontSize="10">
              Hard AST cap: 1,200 LOC
            </text>
            {data.map((d, i) => {
              const step = pw / data.length
              const bw = step * 0.48
              const x = ml + i * step + (step - bw) / 2
              const hCtrl = (d.ctrlLoc / 1350) * ph
              const hCv = (d.cvLoc / 1350) * ph
              return (
                <g key={d.id}>
                  <rect x={x} y={mt + ph - hCtrl} width={bw} height={hCtrl} rx="2" fill={c.blue} opacity={0.88} />
                  <rect x={x} y={mt + ph - hCtrl - hCv} width={bw} height={hCv} rx="2" fill={c.green} opacity={0.78} />
                  <text x={x + bw / 2} y={mt + ph - hCtrl - hCv - 6} textAnchor="middle" fill={c.ink} fontSize="9.8" fontFamily="ui-monospace, SFMono-Regular, monospace">
                    {d.ctrlLoc + d.cvLoc}
                  </text>
                  <text x={x + bw / 2} y={mt + ph + 16} textAnchor="middle" fill={c.ink} fontSize="9.8" fontFamily="ui-monospace, SFMono-Regular, monospace">
                    i{String(i).padStart(2, '0')}
                  </text>
                  <text x={x + bw / 2} y={mt + ph + 30} textAnchor="middle" fill={c.muted} fontSize="8.8">
                    {d.scalars} scalars
                  </text>
                </g>
              )
            })}
          </svg>
        )}
      </div>
      <p className="text-sm text-muted-foreground">
        {metric === 'suites'
          ? 'All four Round-1 creative branches saturated dev64 (100%), so orthogonal stress tests did the real selection: Stage A fixed CAN jitter (1/32 -> 32/32), then Stage B fixed +45 mm overhead camera droop (2/8 -> 8/8) with control frozen.'
          : 'Hard parsimony budgets (control LOC in blue, OpenCV LOC in green, <=50 scalars) act as structural regularization — preventing lookup tables and forcing general geometric laws.'}
      </p>
    </div>
  )
}
