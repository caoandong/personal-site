'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

type StageId = 'researcher' | 'engineer' | 'verifier' | null

const emptySubscribe = () => () => {}

const LANES = [
  { id: 'cad', label: 'CAD & internals', y: 65, delay: '0s' },
  { id: 'physics', label: 'Contact physics', y: 107, delay: '1.1s' },
  { id: 'hmi', label: 'Touchscreen & API', y: 149, delay: '2.2s' },
  { id: 'bio', label: 'Bio models', y: 191, delay: '3.3s' },
] as const

const STAGE_CAPTIONS: Record<Exclude<StageId, null> | 'default', string> = {
  default:
    'Autonomous loop per instrument: a researcher compiles the spec, a parallel engineering swarm builds every layer, and a verifier tests the result in MuJoCo until it passes.',
  researcher:
    'Researcher: collects photos, manuals, papers, and UI videos, reconstructs touchscreens in a VM, and packages the API, electronics, and mechanical spec.',
  engineer:
    'Engineer swarm: builds parametric CAD with working internals, watertight collision physics, compiled Rust electronics, and data-fitted biological models in parallel.',
  verifier:
    'Verifier: drops a robot into MuJoCo to operate the instrument under real contact physics and checks renders against manufacturer photos, sending failures back to the swarm.',
}

function useDiagramPalette() {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'

  return {
    dark,
    cardFill: dark ? '#111112' : '#ffffff',
    pillFill: dark ? '#141416' : '#ffffff',
    cardStroke: dark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)',
    cardStrokeActive: dark ? 'rgba(76,143,232,0.72)' : 'rgba(37,99,235,0.6)',
    dashBorder: dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.12)',
    wire: dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.2)',
    wireSubtle: dark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.14)',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    accent: dark ? '#4c8fe8' : '#2563eb',
    amber: dark ? '#c98128' : '#d97706',
    portFill: dark ? '#111112' : '#fafafa',
  }
}

export function AgentSwarmDiagram() {
  const c = useDiagramPalette()
  const [active, setActive] = useState<StageId>(null)

  const stageOpacity = (id: Exclude<StageId, null>) =>
    active === null || active === id ? 1 : 0.36

  const wireStroke = (stages: Array<Exclude<StageId, null>>) =>
    active !== null && stages.includes(active) ? c.accent : c.wire

  const feedbackStroke =
    active === 'verifier' || active === 'engineer' ? c.amber : c.wireSubtle

  const caption = active ? STAGE_CAPTIONS[active] : STAGE_CAPTIONS.default

  const toggleStage = (id: Exclude<StageId, null>) =>
    setActive((prev) => (prev === id ? null : id))

  return (
    <figure className="not-prose my-12 space-y-3">
      <div
        className="overflow-hidden rounded-xl bg-foreground/[0.03] px-4 py-6 sm:px-6 sm:py-7"
        onMouseLeave={() => setActive(null)}
      >
        {/* Desktop / tablet horizontal schematic */}
        <svg
          viewBox="0 0 780 286"
          role="img"
          aria-label="Researcher, engineer swarm, and verifier multi-agent loop"
          className="hidden w-full select-none overflow-visible sm:block"
        >
          {/* Input wisps into Researcher */}
          <g
            style={{
              opacity: stageOpacity('researcher'),
              transition: 'opacity 180ms ease',
            }}
          >
            {[108, 128, 148].map((y) => (
              <g key={y}>
                <path
                  d={`M 4 ${y} C 12 ${y}, 13 128, 20 128`}
                  fill="none"
                  stroke={c.wireSubtle}
                  strokeWidth="1.1"
                />
                <circle cx="4" cy={y} r="1.6" fill={c.muted} opacity="0.55" />
              </g>
            ))}
          </g>

          {/* Wire 1: Researcher -> Engineer swarm */}
          <g
            style={{
              opacity:
                active === null || active === 'researcher' || active === 'engineer'
                  ? 1
                  : 0.3,
              transition: 'opacity 180ms ease',
            }}
          >
            <path
              id="swarm-wire-spec"
              d="M 171 128 L 228 128"
              fill="none"
              stroke={wireStroke(['researcher', 'engineer'])}
              strokeWidth="1.25"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <path
              d="M 223 124.2 L 228 128 L 223 131.8"
              fill="none"
              stroke={wireStroke(['researcher', 'engineer'])}
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="199"
              y="117"
              textAnchor="middle"
              fill={c.muted}
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              spec
            </text>
          </g>

          {/* Engineer swarm fan-out and fan-in braids */}
          <g
            style={{
              opacity: stageOpacity('engineer'),
              transition: 'opacity 180ms ease',
            }}
          >
            {LANES.map((lane) => {
              const fanOut = `M 237 128 C 256 128, 256 ${lane.y}, 276 ${lane.y}`
              const fanIn = `M 448 ${lane.y} C 468 ${lane.y}, 468 128, 487 128`
              const braidStroke =
                active === 'engineer' ? c.accent : c.wireSubtle
              return (
                <g key={lane.id}>
                  <path
                    id={`swarm-out-${lane.id}`}
                    d={fanOut}
                    fill="none"
                    stroke={braidStroke}
                    strokeWidth="1.15"
                    style={{ transition: 'stroke 180ms ease' }}
                  />
                  <path
                    id={`swarm-in-${lane.id}`}
                    d={fanIn}
                    fill="none"
                    stroke={braidStroke}
                    strokeWidth="1.15"
                    style={{ transition: 'stroke 180ms ease' }}
                  />
                </g>
              )
            })}
          </g>

          {/* Wire 2: Engineer swarm -> Verifier */}
          <g
            style={{
              opacity:
                active === null || active === 'engineer' || active === 'verifier'
                  ? 1
                  : 0.3,
              transition: 'opacity 180ms ease',
            }}
          >
            <path
              id="swarm-wire-twin"
              d="M 493 128 L 548 128"
              fill="none"
              stroke={wireStroke(['engineer', 'verifier'])}
              strokeWidth="1.25"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <path
              d="M 543 124.2 L 548 128 L 543 131.8"
              fill="none"
              stroke={wireStroke(['engineer', 'verifier'])}
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="520"
              y="117"
              textAnchor="middle"
              fill={c.muted}
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              twin
            </text>
          </g>

          {/* Wire 3: Verifier -> Ready */}
          <g
            style={{
              opacity: stageOpacity('verifier'),
              transition: 'opacity 180ms ease',
            }}
          >
            <path
              id="swarm-wire-pass"
              d="M 705 128 L 743 128"
              fill="none"
              stroke={wireStroke(['verifier'])}
              strokeWidth="1.25"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="724"
              y="117"
              textAnchor="middle"
              fill={c.muted}
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              pass
            </text>
            <circle
              cx="754"
              cy="128"
              r="7.5"
              fill="none"
              stroke={c.accent}
              strokeWidth="1.15"
              opacity="0.34"
            />
            <circle cx="754" cy="128" r="3" fill={c.accent} />
            <text
              x="754"
              y="151"
              textAnchor="middle"
              fill={c.muted}
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
            >
              ready
            </text>
          </g>

          {/* Feedback return arc: Verifier -> Engineer swarm */}
          <g
            style={{
              opacity:
                active === null || active === 'verifier' || active === 'engineer'
                  ? 1
                  : 0.28,
              transition: 'opacity 180ms ease',
            }}
          >
            <path
              d="M 628 175 L 628 240 Q 628 256, 612 256 L 378 256 Q 362 256, 362 240 L 362 227"
              fill="none"
              stroke={feedbackStroke}
              strokeWidth="1.2"
              strokeDasharray="3.5 3.5"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <path
              d="M 358.2 232 L 362 226.5 L 365.8 232"
              fill="none"
              stroke={feedbackStroke}
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="495"
              y="273"
              textAnchor="middle"
              fill={active === 'verifier' ? c.amber : c.muted}
              fontSize="10.5"
              fontFamily="ui-monospace, SFMono-Regular, monospace"
              style={{ transition: 'fill 180ms ease' }}
            >
              fail · refine
            </text>
          </g>

          {/* Subtle ambient kinetic pulses (disabled when reduced motion is enabled) */}
          <g className="motion-reduce:hidden" pointerEvents="none">
            <circle r="2.2" fill={c.accent} opacity="0.85">
              <animateMotion
                dur="6s"
                repeatCount="indefinite"
                path="M 171 128 L 234 128 C 256 128, 256 65, 276 65 L 448 65 C 468 65, 468 128, 490 128 L 554 128"
              />
              <animate
                attributeName="opacity"
                values="0;0.85;0.85;0"
                keyTimes="0;0.12;0.88;1"
                dur="6s"
                repeatCount="indefinite"
              />
            </circle>
            <circle r="2.2" fill={c.accent} opacity="0.85">
              <animateMotion
                dur="6s"
                begin="3s"
                repeatCount="indefinite"
                path="M 171 128 L 234 128 C 256 128, 256 149, 276 149 L 448 149 C 468 149, 468 128, 490 128 L 554 128"
              />
              <animate
                attributeName="opacity"
                values="0;0.85;0.85;0"
                keyTimes="0;0.12;0.88;1"
                dur="6s"
                begin="3s"
                repeatCount="indefinite"
              />
            </circle>
          </g>

          {/* STAGE 1: Researcher */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspect Researcher agent stage"
            onMouseEnter={() => setActive('researcher')}
            onFocus={() => setActive('researcher')}
            onBlur={() => setActive(null)}
            onClick={() => toggleStage('researcher')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleStage('researcher')
              }
            }}
            className="outline-none focus:outline-none"
            style={{
              cursor: 'pointer',
              opacity: stageOpacity('researcher'),
              transition: 'opacity 180ms ease',
            }}
          >
            <rect
              x="20"
              y="84"
              width="148"
              height="88"
              rx="12"
              fill={c.cardFill}
              stroke={active === 'researcher' ? c.cardStrokeActive : c.cardStroke}
              strokeWidth="1.15"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="36"
              y="111"
              fill={c.ink}
              fontSize="13.5"
              fontWeight="500"
              letterSpacing="-0.01em"
            >
              Researcher
            </text>
            <text x="36" y="132" fill={c.muted} fontSize="11.5">
              Photos, manuals,
            </text>
            <text x="36" y="148" fill={c.muted} fontSize="11.5">
              UI videos, papers
            </text>
            <circle
              cx="20"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'researcher' ? c.accent : c.wireSubtle}
              strokeWidth="1.25"
            />
            <circle
              cx="168"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'researcher' ? c.accent : c.wire}
              strokeWidth="1.25"
            />
          </g>

          {/* STAGE 2: Engineer swarm */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspect Engineer swarm stage"
            onMouseEnter={() => setActive('engineer')}
            onFocus={() => setActive('engineer')}
            onBlur={() => setActive(null)}
            onClick={() => toggleStage('engineer')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleStage('engineer')
              }
            }}
            className="outline-none focus:outline-none"
            style={{
              cursor: 'pointer',
              opacity: stageOpacity('engineer'),
              transition: 'opacity 180ms ease',
            }}
          >
            <text
              x="362"
              y="21"
              textAnchor="middle"
              fill={c.ink}
              fontSize="12.5"
              fontWeight="500"
              letterSpacing="-0.01em"
            >
              Engineer swarm
            </text>
            <rect
              x="254"
              y="34"
              width="216"
              height="188"
              rx="14"
              fill="none"
              stroke={active === 'engineer' ? c.cardStrokeActive : c.dashBorder}
              strokeWidth="1.1"
              strokeDasharray="3.5 3.5"
              style={{ transition: 'stroke 180ms ease' }}
            />

            {LANES.map((lane) => (
              <g key={lane.id}>
                <rect
                  x="276"
                  y={lane.y - 15}
                  width="172"
                  height="30"
                  rx="8"
                  fill={c.pillFill}
                  stroke={active === 'engineer' ? c.cardStrokeActive : c.cardStroke}
                  strokeWidth="1.05"
                  style={{ transition: 'stroke 180ms ease' }}
                />
                <circle
                  cx="291"
                  cy={lane.y}
                  r="2.3"
                  fill={active === 'engineer' ? c.accent : c.muted}
                  opacity={active === 'engineer' ? 0.95 : 0.5}
                  style={{ transition: 'fill 180ms ease, opacity 180ms ease' }}
                />
                <text
                  x="303"
                  y={lane.y + 4}
                  fill={c.ink}
                  fontSize="12"
                  letterSpacing="-0.005em"
                >
                  {lane.label}
                </text>
              </g>
            ))}

            {/* Splitter and collector precision nodes */}
            <circle
              cx="234"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'engineer' ? c.accent : c.wire}
              strokeWidth="1.25"
            />
            <circle
              cx="490"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'engineer' ? c.accent : c.wire}
              strokeWidth="1.25"
            />
          </g>

          {/* STAGE 3: Verifier */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspect Verifier agent stage"
            onMouseEnter={() => setActive('verifier')}
            onFocus={() => setActive('verifier')}
            onBlur={() => setActive(null)}
            onClick={() => toggleStage('verifier')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                toggleStage('verifier')
              }
            }}
            className="outline-none focus:outline-none"
            style={{
              cursor: 'pointer',
              opacity: stageOpacity('verifier'),
              transition: 'opacity 180ms ease',
            }}
          >
            <rect
              x="554"
              y="84"
              width="148"
              height="88"
              rx="12"
              fill={c.cardFill}
              stroke={active === 'verifier' ? c.cardStrokeActive : c.cardStroke}
              strokeWidth="1.15"
              style={{ transition: 'stroke 180ms ease' }}
            />
            <text
              x="570"
              y="111"
              fill={c.ink}
              fontSize="13.5"
              fontWeight="500"
              letterSpacing="-0.01em"
            >
              Verifier
            </text>
            <text x="570" y="132" fill={c.muted} fontSize="11.5">
              MuJoCo robot
            </text>
            <text x="570" y="148" fill={c.muted} fontSize="11.5">
              &amp; photo match
            </text>
            <circle
              cx="554"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'verifier' ? c.accent : c.wire}
              strokeWidth="1.25"
            />
            <circle
              cx="702"
              cy="128"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'verifier' ? c.accent : c.wire}
              strokeWidth="1.25"
            />
            <circle
              cx="628"
              cy="172"
              r="3.2"
              fill={c.portFill}
              stroke={active === 'verifier' ? c.amber : c.wireSubtle}
              strokeWidth="1.25"
            />
          </g>
        </svg>

        {/* Mobile vertical schematic */}
        <div className="flex flex-col items-center gap-3 sm:hidden">
          <button
            type="button"
            onClick={() => toggleStage('researcher')}
            className="w-full max-w-xs rounded-xl border border-foreground/10 bg-background px-4 py-3 text-left transition-opacity"
            style={{ opacity: stageOpacity('researcher') }}
          >
            <div className="text-sm font-medium text-heading">Researcher</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              Photos, manuals, UI videos, papers
            </div>
          </button>

          <div className="flex flex-col items-center gap-0.5 font-mono text-[10px] text-muted-foreground">
            <span className="h-3 w-px bg-foreground/20" />
            <span>spec</span>
            <span className="h-3 w-px bg-foreground/20" />
          </div>

          <button
            type="button"
            onClick={() => toggleStage('engineer')}
            className="w-full max-w-xs rounded-xl border border-dashed border-foreground/15 px-3.5 py-3 text-left transition-opacity"
            style={{ opacity: stageOpacity('engineer') }}
          >
            <div className="mb-2 text-sm font-medium text-heading">Engineer swarm</div>
            <div className="grid grid-cols-2 gap-2">
              {LANES.map((lane) => (
                <div
                  key={lane.id}
                  className="rounded-lg border border-foreground/10 bg-background px-2.5 py-1.5 text-xs text-heading"
                >
                  {lane.label}
                </div>
              ))}
            </div>
          </button>

          <div className="flex flex-col items-center gap-0.5 font-mono text-[10px] text-muted-foreground">
            <span className="h-3 w-px bg-foreground/20" />
            <span>twin</span>
            <span className="h-3 w-px bg-foreground/20" />
          </div>

          <button
            type="button"
            onClick={() => toggleStage('verifier')}
            className="w-full max-w-xs rounded-xl border border-foreground/10 bg-background px-4 py-3 text-left transition-opacity"
            style={{ opacity: stageOpacity('verifier') }}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-heading">Verifier</span>
              <span className="font-mono text-[10px] text-muted-foreground">
                pass → ready
              </span>
            </div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              MuJoCo robot &amp; photo match · loops back on fail
            </div>
          </button>
        </div>
      </div>

      <figcaption className="text-sm text-muted-foreground transition-colors">
        {caption}
      </figcaption>
    </figure>
  )
}
