'use client'

import { useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

const emptySubscribe = () => () => {}

type StepId = 'attempt1' | 'diagnose' | 'regrip' | 'pop' | 'slack' | 'done' | null

const STEP_INFO: Record<Exclude<StepId, null> | 'default', string> = {
  default:
    'Trial 14. Select any step to see the sensor readings.',
  attempt1:
    'The gripper closes on the lid at 31.2 mm. As it lifts, the gap shrinks to 20.4 mm and the effort drops.',
  diagnose:
    'With a gap below 20.6 mm and motor effort below 0.18 N·m, the controller concludes the jaws are empty.',
  regrip:
    'The gripper opens, backs away and reaches 2 mm farther in.',
  pop:
    'The second grip holds at 31.5 mm. The force drops from 11 to 4.5 N as the catch releases.',
  slack:
    'The jaws open to 33.5 mm to let the lid pivot. The left hand moves down to clear the hinge.',
  done:
    'Two cameras check for the exposed yellow rack and the 9 mm spacing of the wells.',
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
          className="hidden w-full select-none overflow-visible sm:block"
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
            { id: 'attempt1' as const, x: 16, y: 28, w: 132, h: 72, tag: 'ENGAGE', title: 'Grip the lid', sub: 'First try / retry', accent: c.blue },
            { id: 'diagnose' as const, x: 194, y: 28, w: 138, h: 72, tag: 'CHECK', title: 'classify_latch()', sub: 'gap + effort + J5', accent: c.amber },
            { id: 'pop' as const, x: 382, y: 28, w: 116, h: 72, tag: 'UNHOOK', title: 'Pop latch', sub: '11.0 → 4.5 N', accent: c.green },
            { id: 'slack' as const, x: 542, y: 28, w: 114, h: 72, tag: 'SWEEP', title: 'Relax grip', sub: 'at 35°', accent: c.green },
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
              2 mm deeper
            </text>
            <text x="108" y="192" fill={c.muted} fontSize="10">
              open 45 mm
            </text>
          </g>
        </svg>
        <ol className="space-y-1 sm:hidden">
          {([
            ['attempt1', 'Grip the lid', '31.2 mm'],
            ['diagnose', 'Empty grip', '20.4 mm'],
            ['regrip', 'Retry', '2 mm deeper'],
            ['pop', 'Latch opens', '11 → 4.5 N'],
            ['slack', 'Loosen grip', '35°'],
            ['done', 'Lid folds flat', '180°'],
          ] as const).map(([id, label, reading]) => (
            <li key={id}>
              <button
                type="button"
                aria-pressed={active === id}
                onClick={() => toggle(id)}
                className="flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left text-sm text-heading aria-pressed:bg-background"
              >
                <span aria-hidden="true" style={{ color: id === 'regrip' || id === 'diagnose' ? c.amber : id === 'attempt1' ? c.blue : c.green }}>
                  {id === 'regrip' ? '↻' : '●'}
                </span>
                {label}
                <span className="ml-auto font-mono text-xs text-muted-foreground">{reading}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <figcaption aria-live="polite" className="text-sm text-muted-foreground">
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
          What we could simplify
        </div>
        <ul className="mt-3 space-y-2.5 text-sm text-body">
          <li>
            <span className="font-normal text-heading">Rendering.</span>{' '}
            We could detect the open box by looking for the yellow rack and the spacing of the wells.
          </li>
          <li>
            <span className="font-normal text-heading">The overhead camera.</span>{' '}
            The mount sagged 30 mm overnight. We used the wrist cameras for the final approach.
          </li>
          <li>
            <span className="font-normal text-heading">Friction.</span>{' '}
            Once the lower jaw supported the lid, our estimate of the friction coefficient mattered much less.
          </li>
        </ul>
      </div>

      <div className="rounded-xl border border-border/70 bg-foreground/[0.025] p-5">
        <div className="font-mono text-xs uppercase tracking-wider text-heading">
          What we had to model
        </div>
        <ul className="mt-3 space-y-2.5 text-sm text-body">
          <li>
            <span className="font-normal text-heading">The lip.</span>{' '}
            The lower jaw had to fit between the lid and the wider base.
          </li>
          <li>
            <span className="font-normal text-heading">Motion limits.</span>{' '}
            The real controller rejected paths that the simulator allowed, including one that dipped below the height limit.
          </li>
          <li>
            <span className="font-normal text-heading">The hinge.</span>{' '}
            After the latch opened the lid needed room to turn between the jaws.
          </li>
        </ul>
      </div>
    </div>
  )
}
