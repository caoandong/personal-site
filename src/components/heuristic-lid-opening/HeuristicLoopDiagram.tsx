'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

type NodeId = 'dataset' | 'policy' | 'optimizer' | 'audit' | null

const emptySubscribe = () => () => {}

const CAPTIONS: Record<Exclude<NodeId, null> | 'default', string> = {
  default:
    'The Python policy maps camera images, calibration and robot signals to actions. Astra edits the code between rollouts. No neural nets run on the robot.',
  dataset:
    'We replayed ten failures from the bench, varied the box position, lighting and camera angle, and held back a separate set of trials.',
  policy:
    'The Python program reads images, joint positions and forces and decides what the arms should do next.',
  optimizer:
    'Astra can compare what the cameras saw with the forces the arms felt, then change the code and try again.',
  audit:
    'We capped the policy at 1,200 lines and 50 parameters. We held the controller fixed while working on vision.',
}

function usePalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    cardFill: dark ? '#111112' : '#ffffff',
    cardStroke: dark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)',
    cardActive: dark ? 'rgba(76,143,232,0.75)' : 'rgba(37,99,235,0.65)',
    wire: dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.20)',
    wireSubtle: dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.12)',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    blue: dark ? '#4c8fe8' : '#2563eb',
    amber: dark ? '#d4943a' : '#d97706',
    green: dark ? '#34d399' : '#059669',
  }
}

export function HeuristicLoopDiagram() {
  const c = usePalette()
  const [active, setActive] = useState<NodeId>(null)

  const op = (id: Exclude<NodeId, null>) => (active === null || active === id ? 1 : 0.35)
  const toggle = (id: Exclude<NodeId, null>) => setActive((p) => (p === id ? null : id))

  return (
    <figure className="not-prose my-12 space-y-3">
      <div
        className="overflow-hidden rounded-xl bg-foreground/[0.03] px-4 py-6 sm:px-6"
        onMouseLeave={() => setActive(null)}
      >
        <svg
          viewBox="0 0 760 278"
          role="img"
          aria-label="Heuristic Learning loop: dataset, code policy, AST regularizer, and offline agent optimizer"
          className="hidden w-full select-none overflow-visible sm:block"
        >
          {/* Forward wires: Dataset -> Policy -> Audit */}
          <path
            id="hl-w1"
            d="M 206 94 L 284 94"
            fill="none"
            stroke={active === 'dataset' || active === 'policy' ? c.blue : c.wire}
            strokeWidth="1.3"
          />
          <path
            d="M 278 90 L 284 94 L 278 98"
            fill="none"
            stroke={active === 'dataset' || active === 'policy' ? c.blue : c.wire}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="245" y="84" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            inputs
          </text>

          <path
            id="hl-w2"
            d="M 476 94 L 552 94"
            fill="none"
            stroke={active === 'policy' || active === 'audit' ? c.green : c.wire}
            strokeWidth="1.3"
          />
          <path
            d="M 546 90 L 552 94 L 546 98"
            fill="none"
            stroke={active === 'policy' || active === 'audit' ? c.green : c.wire}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="514" y="84" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            actions
          </text>

          {/* Failure packet loop: Audit -> Optimizer -> Policy */}
          <path
            id="hl-fb1"
            d="M 650 144 L 650 206 Q 650 220 636 220 L 494 220"
            fill="none"
            stroke={active === 'audit' || active === 'optimizer' ? c.amber : c.wireSubtle}
            strokeWidth="1.25"
            strokeDasharray="4 4"
          />
          <path
            d="M 500 216 L 494 220 L 500 224"
            fill="none"
            stroke={active === 'audit' || active === 'optimizer' ? c.amber : c.wireSubtle}
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="572" y="211" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            failed run
          </text>

          <path
            id="hl-fb2"
            d="M 266 220 L 184 220 Q 170 220 170 206 L 170 180 Q 170 166 184 166 L 364 166 Q 380 166 380 152 L 380 144"
            fill="none"
            stroke={active === 'optimizer' || active === 'policy' ? c.blue : c.wire}
            strokeWidth="1.3"
          />
          <path
            d="M 376 150 L 380 144 L 384 150"
            fill="none"
            stroke={active === 'optimizer' || active === 'policy' ? c.blue : c.wire}
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text x="248" y="157" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            revised code
          </text>

          {/* Subtle travelling dots */}
          <circle r="2.8" fill={c.blue} opacity="0.85">
            <animateMotion dur="2.6s" repeatCount="indefinite">
              <mpath href="#hl-w1" />
            </animateMotion>
          </circle>
          <circle r="2.8" fill={c.green} opacity="0.85">
            <animateMotion dur="2.6s" begin="0.7s" repeatCount="indefinite">
              <mpath href="#hl-w2" />
            </animateMotion>
          </circle>
          <circle r="2.6" fill={c.amber} opacity="0.8">
            <animateMotion dur="3.6s" begin="0.3s" repeatCount="indefinite">
              <mpath href="#hl-fb1" />
            </animateMotion>
          </circle>

          {/* Card 1: Dataset / Twin */}
          <g
            style={{ opacity: op('dataset'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('dataset')}
            onClick={() => toggle('dataset')}
          >
            <rect
              x="16"
              y="42"
              width="190"
              height="102"
              rx="10"
              fill={c.cardFill}
              stroke={active === 'dataset' ? c.cardActive : c.cardStroke}
              strokeWidth="1.2"
            />
            <text x="32" y="66" fill={c.blue} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              DATASET
            </text>
            <text x="32" y="88" fill={c.ink} fontSize="13.5" fontWeight="500">
              MuJoCo 3.6 + Real
            </text>
            <text x="32" y="108" fill={c.muted} fontSize="11">
              10 real failures replayed
            </text>
            <text x="32" y="125" fill={c.muted} fontSize="11">
              held-out test cases
            </text>
          </g>

          {/* Card 2: Policy = Pure Code */}
          <g
            style={{ opacity: op('policy'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('policy')}
            onClick={() => toggle('policy')}
          >
            <rect
              x="284"
              y="42"
              width="192"
              height="102"
              rx="10"
              fill={c.cardFill}
              stroke={active === 'policy' ? c.cardActive : c.cardStroke}
              strokeWidth="1.2"
            />
            <text x="300" y="66" fill={c.green} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              POLICY = CODE
            </text>
            <text x="300" y="88" fill={c.ink} fontSize="13.5" fontWeight="500">
              NumPy + OpenCV
            </text>
            <text x="300" y="108" fill={c.muted} fontSize="11">
              1,108 lines · 34 parameters
            </text>
            <text x="300" y="125" fill={c.muted} fontSize="11">
              No neural nets
            </text>
          </g>

          {/* Card 3: Verifier & Regularizer */}
          <g
            style={{ opacity: op('audit'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('audit')}
            onClick={() => toggle('audit')}
          >
            <rect
              x="552"
              y="42"
              width="192"
              height="102"
              rx="10"
              fill={c.cardFill}
              stroke={active === 'audit' ? c.cardActive : c.cardStroke}
              strokeWidth="1.2"
            />
            <text x="568" y="66" fill={c.amber} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              CHECKS
            </text>
            <text x="568" y="88" fill={c.ink} fontSize="13.5" fontWeight="500">
              Code and behavior
            </text>
            <text x="568" y="108" fill={c.muted} fontSize="11">
              Size and parameter limits
            </text>
            <text x="568" y="125" fill={c.muted} fontSize="11">
              Action replay
            </text>
          </g>

          {/* Card 4: Optimizer = Offline Agent */}
          <g
            style={{ opacity: op('optimizer'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('optimizer')}
            onClick={() => toggle('optimizer')}
          >
            <rect
              x="266"
              y="182"
              width="228"
              height="78"
              rx="10"
              fill={c.cardFill}
              stroke={active === 'optimizer' ? c.cardActive : c.cardStroke}
              strokeWidth="1.2"
            />
            <text x="282" y="204" fill={c.blue} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
              OPTIMIZER = AGENT (OFFLINE)
            </text>
            <text x="282" y="225" fill={c.ink} fontSize="13.5" fontWeight="500">
              GPT Astra (offline)
            </text>
            <text x="282" y="244" fill={c.muted} fontSize="11">
              reads traces and edits code
            </text>
          </g>
        </svg>
        <div className="sm:hidden">
          {([
            ['dataset', 'MuJoCo + real trials', 'Observations'],
            ['policy', 'Python policy', 'Action'],
            ['audit', 'Check the result', 'Failed rollout'],
            ['optimizer', 'Astra edits the policy', ''],
          ] as const).map(([id, label, output]) => (
            <div key={id} className="text-center">
              <button
                type="button"
                aria-pressed={active === id}
                onClick={() => toggle(id)}
                className="w-full rounded-lg border border-border bg-background py-2.5 text-sm text-heading aria-pressed:border-current"
              >
                {label}
              </button>
              {output && <div className="py-1 text-xs text-muted-foreground">↓ {output}</div>}
            </div>
          ))}
        </div>
      </div>
      <figcaption aria-live="polite" className="text-sm text-muted-foreground">
        {active ? CAPTIONS[active] : CAPTIONS.default}
      </figcaption>
    </figure>
  )
}
