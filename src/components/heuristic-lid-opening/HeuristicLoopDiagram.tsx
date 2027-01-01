'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

type NodeId = 'dataset' | 'policy' | 'optimizer' | 'audit' | null

const emptySubscribe = () => () => {}

const CAPTIONS: Record<Exclude<NodeId, null> | 'default', string> = {
  default:
    'Heuristic Learning is still Dataset + Policy + Optimizer — except the policy is deterministic Python code, the optimizer is an offline coding agent, and regularization is a hard AST parsimony budget.',
  dataset:
    'Dataset: a pure-3D MuJoCo 3.6 twin grounded on 10/10 real-failure replays, randomized across box XY/yaw, lighting, CAN jitter, and +45 mm overhead camera droop — plus strictly blind unseen seeds.',
  policy:
    'Policy (pure code): 1,108 logical lines of Python + NumPy + OpenCV and 34 scalar parameters. Takes raw camera frames and joint/wrench signals, outputs guarded actions in 4 ms with zero NNs and zero LLMs.',
  optimizer:
    'Optimizer (GPT Astra offline): reads failure packets (force traces, camera crops, J5 spikes, penetration logs), forms physical hypotheses, and edits the policy code across parallel creative branches.',
  audit:
    'Regularizer & Freeze: recursive AST audit enforces <=1,200 LOC, <=50 scalars, 0 NNs, and 0 hardcoded desk priors. Stage A control files are SHA-256 frozen before Stage B classical CV evolves.',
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
          className="w-full select-none overflow-visible"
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
            raw obs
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
            failure packet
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
            code diff (Stage A → freeze → B)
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
              10/10 L1 replays · droop
            </text>
            <text x="32" y="125" fill={c.muted} fontSize="11">
              blind unseen seeds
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
              Pure NumPy + OpenCV
            </text>
            <text x="300" y="108" fill={c.muted} fontSize="11">
              1,108 LOC · 34 scalars
            </text>
            <text x="300" y="125" fill={c.muted} fontSize="11">
              0 NNs · 0 LLMs · 4 ms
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
              REGULARIZER
            </text>
            <text x="568" y="88" fill={c.ink} fontSize="13.5" fontWeight="500">
              AST Audit + Referee
            </text>
            <text x="568" y="108" fill={c.muted} fontSize="11">
              LOC &amp; scalar caps · 0 leaks
            </text>
            <text x="568" y="125" fill={c.muted} fontSize="11">
              SHA-256 bit-exact replay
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
              GPT Astra (persistent)
            </text>
            <text x="282" y="244" fill={c.muted} fontSize="11">
              diagnoses traces · invents fixes
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="text-sm text-muted-foreground">
        {active ? CAPTIONS[active] : CAPTIONS.default}
      </figcaption>
    </figure>
  )
}
