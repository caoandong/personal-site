'use client'

import { useMemo, useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import { LAB_DATA } from '@/app/writing/sim-ready-lab/data'

const emptySubscribe = () => () => {}

function useChartPalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    dark,
    grid: dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.07)',
    axis: dark ? 'rgba(255,255,255,0.24)' : 'rgba(0,0,0,0.22)',
    marker: dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.2)',
    cursor: dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.38)',
    cursorFill: dark ? '#121211' : '#f4f4f2',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    blue: dark ? '#4c8fe8' : '#2563eb',
    blueLight: dark ? '#a9c8f5' : '#60a5fa',
    blueDeep: dark ? '#3d72bf' : '#1d4ed8',
    amber: dark ? '#c98128' : '#d97706',
  }
}

export function PowerRailChart() {
  const el = LAB_DATA.electronics
  const c = useChartPalette()
  const [idx, setIdx] = useState(17)
  const [view, setView] = useState<'chart' | 'visual'>('chart')

  const t = el.times_ms[idx]
  const v24 = el.mains_24v[idx]
  const eff = el.mains_effort_n[idx]
  const lc = el.mains_lifecycle[idx]
  const upsV = el.ups_24v[idx]

  const W = 740
  const H = 290
  const ml = 42
  const mr = 94
  const mt = 18
  const mb = 28
  const pw = W - ml - mr
  const ph = H - mt - mb

  const sx = (ms: number) => ml + (ms / 400) * pw
  const sy = (v: number) => mt + ph * (1 - v / 26)

  const paths = useMemo(() => {
    const xAt = (ms: number) => ml + (ms / 400) * pw
    const yAt = (v: number) => mt + ph * (1 - v / 26)
    const lineOf = (arr: readonly number[]) =>
      'M' + arr.map((v, i) => `${xAt(el.times_ms[i]).toFixed(1)} ${yAt(v).toFixed(1)}`).join(' L')
    const effLine =
      'M' +
      el.mains_effort_n
        .map((e, i) => `${xAt(el.times_ms[i]).toFixed(1)} ${yAt((e / 28) * 14).toFixed(1)}`)
        .join(' L')
    return {
      ups: lineOf(el.ups_24v),
      v24: lineOf(el.mains_24v),
      v5: lineOf(el.mains_5v),
      eff: effLine,
    }
  }, [el, ml, mt, ph, pw])

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex gap-1 rounded-lg bg-foreground/[0.06] p-1">
        <button
          type="button"
          onClick={() => setView('chart')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            view === 'chart'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          Rail decay
        </button>
        <button
          type="button"
          onClick={() => setView('visual')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            view === 'visual'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          Hardware states
        </button>
      </div>

      {view === 'chart' ? (
        <div className="space-y-4 rounded-xl bg-foreground/[0.03] p-5">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 5, 10, 15, 20, 24].map((v) => (
              <g key={v}>
                <line
                  x1={ml}
                  x2={W - mr}
                  y1={sy(v)}
                  y2={sy(v)}
                  stroke={v === 0 ? c.axis : c.grid}
                />
                <text
                  x={ml - 10}
                  y={sy(v) + 4}
                  textAnchor="end"
                  fill={c.muted}
                  fontSize="11"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {v}V
                </text>
              </g>
            ))}

            {[0, 60, 140, 220, 280, 360, 400].map((ms) => (
              <text
                key={ms}
                x={sx(ms)}
                y={H - 6}
                textAnchor="middle"
                fill={c.muted}
                fontSize="11"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                {ms}ms
              </text>
            ))}

            <line
              x1={sx(el.outage_ms)}
              x2={sx(el.outage_ms)}
              y1={mt}
              y2={mt + ph}
              stroke={c.marker}
              strokeDasharray="3 4"
            />
            <line
              x1={sx(el.restore_ms)}
              x2={sx(el.restore_ms)}
              y1={mt}
              y2={mt + ph}
              stroke={c.marker}
              strokeDasharray="3 4"
            />
            <text x={sx(el.outage_ms) + 6} y={mt + 12} fill={c.muted} fontSize="11">
              mains cut
            </text>
            <text x={sx(el.restore_ms) + 6} y={mt + 12} fill={c.muted} fontSize="11">
              restored
            </text>

            <line
              x1={ml}
              x2={W - mr}
              y1={sy(el.uvlo_24_v)}
              y2={sy(el.uvlo_24_v)}
              stroke={c.marker}
              strokeDasharray="2 4"
            />

            <path d={paths.ups} fill="none" stroke={c.blueLight} strokeWidth="1.8" />
            <path d={paths.v24} fill="none" stroke={c.blue} strokeWidth="2.2" />
            <path d={paths.v5} fill="none" stroke={c.blueDeep} strokeWidth="1.5" />
            <path
              d={paths.eff}
              fill="none"
              stroke={c.ink}
              strokeOpacity="0.55"
              strokeWidth="1.3"
              strokeDasharray="4 4"
            />

            <line x1={sx(t)} x2={sx(t)} y1={mt} y2={mt + ph} stroke={c.cursor} />
            <circle cx={sx(t)} cy={sy(v24)} r="4.5" fill={c.cursorFill} stroke={c.ink} strokeWidth="1.8" />
            <circle cx={sx(t)} cy={sy(upsV)} r="3" fill={c.blueLight} />

            <text x={W - mr + 10} y={sy(24) + 3} fill={c.ink} fontSize="11">
              UPS 24 V
            </text>
            <text x={W - mr + 10} y={sy(el.uvlo_24_v) + 4} fill={c.muted} fontSize="11">
              20.5 V UVLO
            </text>
            <text x={W - mr + 10} y={sy(14) + 4} fill={c.muted} fontSize="11">
              motor effort
            </text>
            <text x={W - mr + 10} y={sy(5) + 4} fill={c.muted} fontSize="11">
              logic 5 V
            </text>
          </svg>

          <div className="flex flex-wrap items-center gap-4 pt-1 font-mono text-xs text-muted-foreground">
            <input
              type="range"
              min={0}
              max={el.times_ms.length - 1}
              step={1}
              value={idx}
              onChange={(e) => setIdx(Number(e.target.value))}
              aria-label="Inspect time across mains outage and recovery"
              className="h-1 min-w-[160px] flex-1 cursor-ew-resize accent-primary"
            />
            <span className="tabular-nums text-heading">
              {t.toFixed(0)} ms · {v24.toFixed(1)} V · {eff.toFixed(1)} N
              {lc === 'ABSENT' ? ' · UVLO' : ''}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { src: '/writing/sim-ready-lab/images/xpr205-rest.webp', label: '120 V · settled' },
            { src: '/writing/sim-ready-lab/images/xpr205-actuated.webp', label: 'Doors open · draft' },
            { src: '/writing/sim-ready-lab/images/xpr205-blackout.webp', label: '0 V · frozen at 68 ms' },
          ].map((it) => (
            <figure key={it.label} className="space-y-1.5">
              <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
                <img src={it.src} alt={it.label} className="aspect-[4/3] w-full object-cover" />
              </div>
              <figcaption className="text-xs text-muted-foreground">{it.label}</figcaption>
            </figure>
          ))}
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        Cutting mains AC at 60 ms discharges the 24 V and 5 V rails along their RC time constants.
        At 68 ms the controller hits undervoltage lockout, clamping motor effort to 0.0 N while
        UPS-backed instruments hold 24.0 V on battery.
      </p>
    </div>
  )
}

export function BiologyDataExplorer() {
  const c = useChartPalette()
  const [mode, setMode] = useState<'bca' | 'txtl'>('bca')
  const [gain, setGain] = useState(1.0)

  const bca = LAB_DATA.biology.bca
  const txtl = LAB_DATA.biology.txtl

  const W = 740
  const H = 290
  const ml = 44
  const mr = 104
  const mt = 18
  const mb = 28
  const pw = W - ml - mr
  const ph = H - mt - mb

  const bcaGeom = useMemo(() => {
    const sx = (conc: number) => ml + (conc / 2100) * pw
    const sy = (a: number) => mt + ph * (1 - Math.min(Math.max(a, 0), 2.5) / 2.5)
    const { amax, k } = bca.curve
    const sd = bca.plate_gain_log_sd
    const hiM = Math.exp(sd)
    const loM = Math.exp(-sd)

    const cs = Array.from({ length: 81 }, (_, i) => i * 25)
    const fitPts = cs.map((conc) => [sx(conc), sy((amax * conc) / (k + conc))])
    const hiPts = cs.map((conc) => [sx(conc), sy(((amax * conc) / (k + conc)) * hiM)])
    const loPts = cs.map((conc) => [sx(conc), sy(((amax * conc) / (k + conc)) * loM)])
    const gainPts = cs.map((conc) => [sx(conc), sy(((amax * conc) / (k + conc)) * gain)])

    const toPath = (pts: number[][]) =>
      'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')

    const band =
      'M' +
      hiPts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L') +
      ' L' +
      [...loPts]
        .reverse()
        .map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(' L') +
      ' Z'

    return {
      sx,
      sy,
      fit: toPath(fitPts),
      hi: toPath(hiPts),
      lo: toPath(loPts),
      band,
      gainCurve: toPath(gainPts),
      endFitY: fitPts[fitPts.length - 1][1],
      endHiY: hiPts[hiPts.length - 1][1],
      endLoY: loPts[loPts.length - 1][1],
    }
  }, [bca, gain, pw, ph])

  const txtlGeom = useMemo(() => {
    const sx = (min: number) => ml + (min / 240) * pw
    const sy = (uM: number) => mt + ph * (1 - Math.min(Math.max(uM, 0), 14) / 14)
    const specs = [
      { key: 'sealed_30c' as const, label: '30 °C sealed', stroke: c.blue, dash: '' },
      { key: 'sealed_37c' as const, label: '37 °C sealed', stroke: c.blueLight, dash: '' },
      { key: 'unsealed_30c' as const, label: '30 °C unsealed', stroke: c.blue, dash: '4 4' },
      { key: 'sealed_42c' as const, label: '42 °C thermal', stroke: c.blueDeep, dash: '' },
      { key: 'promoterless_30c' as const, label: 'no promoter', stroke: c.muted, dash: '2 3' },
    ]
    return {
      sx,
      sy,
      curves: specs.map((sp) => {
        const s = txtl.named[sp.key]
        const d =
          'M' +
          s.mature_uM
            .map((u, i) => `${sx(txtl.times_min[i]).toFixed(1)} ${sy(u).toFixed(1)}`)
            .join(' L')
        return {
          ...sp,
          d,
          endY: sy(s.mature_uM[s.mature_uM.length - 1]),
        }
      }),
    }
  }, [txtl, pw, ph, c.blue, c.blueLight, c.blueDeep, c.muted])

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        <button
          type="button"
          onClick={() => setMode('bca')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            mode === 'bca'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          BCA calibration
        </button>
        <button
          type="button"
          onClick={() => setMode('txtl')}
          className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
            mode === 'txtl'
              ? 'bg-background text-heading shadow-xs'
              : 'text-muted-foreground hover:text-heading'
          }`}
        >
          Cell-free TX-TL kinetics
        </button>
      </div>

      <div className="space-y-4 rounded-xl bg-foreground/[0.03] p-5">
        {mode === 'bca' ? (
          <>
            <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
              {[0, 0.5, 1.0, 1.5, 2.0, 2.5].map((y) => (
                <g key={y}>
                  <line
                    x1={ml}
                    x2={W - mr}
                    y1={bcaGeom.sy(y)}
                    y2={bcaGeom.sy(y)}
                    stroke={y === 0 ? c.axis : c.grid}
                  />
                  <text
                    x={ml - 10}
                    y={bcaGeom.sy(y) + 4}
                    textAnchor="end"
                    fill={c.muted}
                    fontSize="11"
                    fontFamily="ui-monospace, SFMono-Regular, monospace"
                  >
                    {y.toFixed(1)}
                  </text>
                </g>
              ))}
              {[0, 500, 1000, 1500, 2000].map((conc) => (
                <text
                  key={conc}
                  x={bcaGeom.sx(conc)}
                  y={H - 6}
                  textAnchor="middle"
                  fill={c.muted}
                  fontSize="11"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {conc}
                </text>
              ))}

              <path d={bcaGeom.band} fill={c.blue} fillOpacity={c.dark ? '0.14' : '0.1'} />
              <path d={bcaGeom.hi} fill="none" stroke={c.blueLight} strokeWidth="1.2" strokeOpacity="0.85" />
              <path d={bcaGeom.lo} fill="none" stroke={c.blueDeep} strokeWidth="1.2" strokeOpacity="0.7" />

              {bca.points.map(([conc, od], idx) => (
                <circle
                  key={idx}
                  cx={bcaGeom.sx(conc)}
                  cy={bcaGeom.sy(Math.max(0, od - bca.blank_mean))}
                  r="2.6"
                  fill={c.amber}
                  fillOpacity="0.82"
                />
              ))}

              <path d={bcaGeom.fit} fill="none" stroke={c.ink} strokeWidth="2" />
              {Math.abs(gain - 1.0) > 0.005 && (
                <path
                  d={bcaGeom.gainCurve}
                  fill="none"
                  stroke={c.blue}
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
              )}

              <text x={W - mr + 10} y={bcaGeom.endHiY + 4} fill={c.muted} fontSize="11">
                +1 SD gain
              </text>
              <text x={W - mr + 10} y={bcaGeom.endFitY + 4} fill={c.ink} fontSize="11">
                fitted model
              </text>
              <text x={W - mr + 10} y={bcaGeom.endLoY + 4} fill={c.muted} fontSize="11">
                −1 SD gain
              </text>
            </svg>

            <div className="flex items-center gap-4 pt-1 font-mono text-xs text-muted-foreground">
              <span className="shrink-0">Gain</span>
              <input
                type="range"
                min={0.75}
                max={1.3}
                step={0.01}
                value={gain}
                onChange={(e) => setGain(Number(e.target.value))}
                aria-label="Simulated instrument gain multiplier"
                className="h-1 flex-1 cursor-ew-resize accent-primary"
              />
              <span className="w-12 text-right tabular-nums text-heading">{gain.toFixed(2)}×</span>
            </div>
          </>
        ) : (
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible">
            {[0, 4, 8, 12].map((u) => (
              <g key={u}>
                <line
                  x1={ml}
                  x2={W - mr}
                  y1={txtlGeom.sy(u)}
                  y2={txtlGeom.sy(u)}
                  stroke={u === 0 ? c.axis : c.grid}
                />
                <text
                  x={ml - 10}
                  y={txtlGeom.sy(u) + 4}
                  textAnchor="end"
                  fill={c.muted}
                  fontSize="11"
                  fontFamily="ui-monospace, SFMono-Regular, monospace"
                >
                  {u} µM
                </text>
              </g>
            ))}
            {[0, 60, 120, 180, 240].map((m) => (
              <text
                key={m}
                x={txtlGeom.sx(m)}
                y={H - 6}
                textAnchor="middle"
                fill={c.muted}
                fontSize="11"
                fontFamily="ui-monospace, SFMono-Regular, monospace"
              >
                {m}m
              </text>
            ))}

            {txtlGeom.curves.map((crv, idx) => (
              <g key={crv.key}>
                <path
                  d={crv.d}
                  fill="none"
                  stroke={crv.stroke}
                  strokeWidth={idx === 0 ? 2.2 : 1.6}
                  strokeDasharray={crv.dash || undefined}
                />
                <text
                  x={W - mr + 10}
                  y={crv.endY + (crv.key === 'unsealed_30c' ? 10 : 4)}
                  fill={idx === 0 ? c.ink : c.muted}
                  fontSize="11"
                >
                  {crv.label}
                </text>
              </g>
            ))}
          </svg>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {mode === 'bca'
          ? 'Real BCA absorbance data (amber, doi:10.5281/zenodo.21363720) fitted to 7.1 % RMS and validated without refitting shape parameters at 7.5 % RMS across 29 held-out datasets.'
          : 'Coupled RK4 ODE trajectories integrated directly from raw FASTA sequences. Forgetting a thermal seal evaporates volume from 50 µL to 25.9 µL and drops final sfGFP yield from 12.5 µM to 7.8 µM.'}
      </p>
    </div>
  )
}
