'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

const emptySubscribe = () => () => {}

type StepId = 'attempt1' | 'diagnose' | 'regrip' | 'pop' | 'slack' | 'done' | null

const STEP_INFO: Record<Exclude<StepId, null> | 'default', string> = {
  default:
    'Live deterministic recovery recorded in Trial #14: Attempt #1 actually slipped off the lid, and 26 lines of contact classification caught it in 4 ms, adjusted +2 mm deeper, and nailed Attempt #2.',
  attempt1:
    's33–s34 (Attempt #1): PiPER sandwiches the lid (31.2 mm, -2.09 N·m) and pulls pop1, but the jaws slip into empty air (20.4 mm, -0.16 N·m).',
  diagnose:
    's35 (4 ms self-diagnosis): classify_latch() checks gap < 20.6 mm & effort < 0.18 N·m and deterministically emits State.EMPTY — zero VLM latency, zero guesswork.',
  regrip:
    's36–s37 (geometric fallback): opens to 45 mm, backs out to safe approach (z = 80.4 mm), increments dx = +2.0 mm deeper into the front lid skirt, and re-enters.',
  pop:
    's38–s40 (Attempt #2 pop): locks solidly at 31.5 mm / -2.09 N·m and snaps the catch open (force drops 11.0 -> 4.5 N).',
  slack:
    's42–s48 (35° slack + 65° lower_brace): opens jaws to 33.5 mm so the hinge pivots freely (|J5| <= 1.09 N·m) while Metal steps down below 27 mm to clear the inverted lid.',
  done:
    's56–s64 (180° flat + dual proof): both arms withdraw, overview + metal_wrist independently verify exposed yellow wells + 9 mm grid periodicity -> DONE.',
}

function usePalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    cardFill: dark ? '#111112' : '#ffffff',
    cardStroke: dark ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.09)',
    wire: dark ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.20)',
    ink: dark ? '#f4f2ed' : '#171717',
    muted: dark ? '#8e8b82' : '#71717a',
    blue: dark ? '#4c8fe8' : '#2563eb',
    amber: dark ? '#d4943a' : '#d97706',
    green: dark ? '#34d399' : '#059669',
    red: dark ? '#f87171' : '#dc2626',
  }
}

export function RecoveryStateMachine() {
  const c = usePalette()
  const [active, setActive] = useState<StepId>(null)

  const op = (id: Exclude<StepId, null>) => (active === null || active === id ? 1 : 0.35)
  const toggle = (id: Exclude<StepId, null>) => setActive((p) => (p === id ? null : id))

  return (
    <figure className="not-prose my-12 space-y-3">
      <div
        className="overflow-hidden rounded-xl bg-foreground/[0.03] px-4 py-6 sm:px-6"
        onMouseLeave={() => setActive(null)}
      >
        <svg
          viewBox="0 0 760 225"
          role="img"
          aria-label="Deterministic self-recovery state machine from Trial 14"
          className="w-full select-none overflow-visible"
        >
          {/* Main forward path: attempt1 -> diagnose -> pop -> slack -> done */}
          <path d="M 148 64 L 194 64" fill="none" stroke={c.wire} strokeWidth="1.25" />
          <path d="M 332 64 L 382 64" fill="none" stroke={c.green} strokeWidth="1.35" />
          <path d="M 498 64 L 542 64" fill="none" stroke={c.green} strokeWidth="1.35" />
          <path d="M 656 64 L 690 64" fill="none" stroke={c.green} strokeWidth="1.35" />

          {/* Retry branch: diagnose -> regrip -> back to attempt */}
          <path
            id="rec-loop"
            d="M 263 102 L 263 158 Q 263 170 251 170 L 204 170"
            fill="none"
            stroke={c.amber}
            strokeWidth="1.3"
            strokeDasharray="4 3"
          />
          <path
            d="M 96 170 L 82 170 Q 70 170 70 158 L 70 104"
            fill="none"
            stroke={c.amber}
            strokeWidth="1.3"
          />
          <path d="M 66 110 L 70 104 L 74 110" fill="none" stroke={c.amber} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <circle r="2.6" fill={c.amber}>
            <animateMotion dur="2.6s" repeatCount="indefinite">
              <mpath href="#rec-loop" />
            </animateMotion>
          </circle>

          <text x="357" y="54" textAnchor="middle" fill={c.green} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            gripped
          </text>
          <text x="275" y="136" fill={c.amber} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            EMPTY (20.4 mm)
          </text>

          {[
            { id: 'attempt1' as const, x: 16, y: 28, w: 132, h: 72, tag: 'ENGAGE', title: 'Sandwich bite', sub: 's33 / s38', accent: c.blue },
            { id: 'diagnose' as const, x: 194, y: 28, w: 138, h: 72, tag: '4 MS CHECK', title: 'classify_latch()', sub: 'gap + effort + J5', accent: c.amber },
            { id: 'pop' as const, x: 382, y: 28, w: 116, h: 72, tag: 'UNHOOK', title: 'Pop latch', sub: '11.0 -> 4.5 N', accent: c.green },
            { id: 'slack' as const, x: 542, y: 28, w: 114, h: 72, tag: 'SWEEP', title: '35° slack', sub: '|J5| <= 1.09', accent: c.green },
          ].map((n) => (
            <g
              key={n.id}
              style={{ opacity: op(n.id), cursor: 'pointer', transition: 'opacity 180ms ease' }}
              onMouseEnter={() => setActive(n.id)}
              onClick={() => toggle(n.id)}
            >
              <rect
                x={n.x}
                y={n.y}
                width={n.w}
                height={n.h}
                rx="9"
                fill={c.cardFill}
                stroke={active === n.id ? n.accent : c.cardStroke}
                strokeWidth="1.2"
              />
              <text x={n.x + 12} y={n.y + 20} fill={n.accent} fontSize="9.2" fontFamily="ui-monospace, SFMono-Regular, monospace">
                {n.tag}
              </text>
              <text x={n.x + 12} y={n.y + 41} fill={c.ink} fontSize="12.5" fontWeight="500">
                {n.title}
              </text>
              <text x={n.x + 12} y={n.y + 58} fill={c.muted} fontSize="10.2">
                {n.sub}
              </text>
            </g>
          ))}

          {/* DONE pill */}
          <g
            style={{ opacity: op('done'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('done')}
            onClick={() => toggle('done')}
          >
            <rect
              x="690"
              y="36"
              width="58"
              height="56"
              rx="9"
              fill={c.green}
              opacity={0.14}
              stroke={c.green}
              strokeWidth="1.2"
            />
            <text x="719" y="61" textAnchor="middle" fill={c.green} fontSize="11" fontFamily="ui-monospace, SFMono-Regular, monospace" fontWeight="600">
              180°
            </text>
            <text x="719" y="77" textAnchor="middle" fill={c.green} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
              DONE
            </text>
          </g>

          {/* Regrip node */}
          <g
            style={{ opacity: op('regrip'), cursor: 'pointer', transition: 'opacity 180ms ease' }}
            onMouseEnter={() => setActive('regrip')}
            onClick={() => toggle('regrip')}
          >
            <rect
              x="96"
              y="138"
              width="108"
              height="64"
              rx="9"
              fill={c.cardFill}
              stroke={active === 'regrip' ? c.amber : c.cardStroke}
              strokeWidth="1.2"
            />
            <text x="108" y="158" fill={c.amber} fontSize="9.2" fontFamily="ui-monospace, SFMono-Regular, monospace">
              REGRIP
            </text>
            <text x="108" y="177" fill={c.ink} fontSize="12" fontWeight="500">
              dx += 2.0 mm
            </text>
            <text x="108" y="192" fill={c.muted} fontSize="10">
              open 45 mm
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="text-sm text-muted-foreground">
        {active ? STEP_INFO[active] : STEP_INFO.default}
      </figcaption>
    </figure>
  )
}

export function MinimalWorldModelGrid() {
  return (
    <div className="not-prose my-12 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-border/70 bg-foreground/[0.025] p-5">
        <div className="font-mono text-xs uppercase tracking-wider text-muted-foreground">
          Thought crucial · turned out ignorable
        </div>
        <ul className="mt-3 space-y-2.5 text-sm text-body">
          <li>
            <span className="font-normal text-heading">Photorealistic RGB &amp; visual DR.</span>{' '}
            Calibrated homography + blue-channel level sets + 9 mm well-pitch autocorrelation hit 13/13 (0 FP) on real bench photos.
          </li>
          <li>
            <span className="font-normal text-heading">Rigid overhead camera mounts.</span>{' '}
            Our overhead gooseneck drooped +30.4 mm overnight; locking fine geometry to bolted wrist cameras made +45 mm ray shifts harmless.
          </li>
          <li>
            <span className="font-normal text-heading">Micro-tuning side-pinch friction.</span>{' '}
            Switching from 0° friction pinch to +90° form-closure made the exact PP friction coefficient almost irrelevant.
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-border/70 bg-foreground/[0.025] p-5">
        <div className="font-mono text-xs uppercase tracking-wider text-heading">
          Ignored at first · decided everything
        </div>
        <ul className="mt-3 space-y-2.5 text-sm text-body">
          <li>
            <span className="font-normal text-heading">Form-closure grasp topology.</span>{' '}
            One +90° wrist roll turned a ±1 mm slippery pinch into a ±20 mm mechanical sandwich with +12.6 mm arm clearance.
          </li>
          <li>
            <span className="font-normal text-heading">Exact controller IK &amp; safety contract.</span>{' '}
            Clamped Rust DLS IK from J2=0 rest (126.3 mm trap), z=-0.035 m floor, speed ≤ 0.20, and 4-point capsules belong inside the world model.
          </li>
          <li>
            <span className="font-normal text-heading">Millimeter fingertip taper &amp; 35° slack.</span>{' '}
            Fixing a +10 mm phantom toe and opening to 33.5 mm at 35° cut sweep |J5| by 72% (3.84 → 1.09 N·m).
          </li>
        </ul>
      </div>
    </div>
  )
}
