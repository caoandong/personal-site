'use client'

import { useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'

const emptySubscribe = () => () => {}

function useVectorPalette() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  return {
    dark,
    paper: dark ? '#111112' : '#fafafa',
    ink: dark ? '#f4f2ed' : '#171717',
    inkSoft: dark ? 'rgba(244,242,237,0.45)' : 'rgba(23,23,23,0.38)',
    hairline: dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
    baseFill: dark ? '#26272b' : '#e5e7eb',
    collarFill: dark ? '#34363c' : '#d4d7dd',
    lidFill: dark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.72)',
    jawFill: dark ? '#e4e4e7' : '#27272a',
    jawAccent: dark ? '#a1a1aa' : '#3f3f46',
    yellow: dark ? '#eab308' : '#ca8a04',
    yellowSoft: dark ? 'rgba(234,179,8,0.22)' : 'rgba(234,179,8,0.28)',
    blue: dark ? '#60a5fa' : '#2563eb',
    amber: dark ? '#f59e0b' : '#d97706',
    green: dark ? '#34d399' : '#059669',
    red: dark ? '#f87171' : '#dc2626',
    muted: dark ? '#8e8b82' : '#71717a',
  }
}

/**
 * Minimalist Pure-Vector Illustration 1:
 * Human fingernail vs. fat parallel robot jaws on a 14 mm lab snap-latch.
 */
export function FingernailVsGripperIllustration() {
  const c = useVectorPalette()

  return (
    <figure className="not-prose my-12 space-y-2.5">
      <div className="overflow-hidden rounded-xl border border-border/70 bg-foreground/[0.025] px-4 py-6 sm:px-8">
        <svg
          viewBox="0 0 760 280"
          role="img"
          aria-label="Minimalist vector comparison of a human fingernail flicking a 14 mm pipette tip box latch versus oversized parallel robot jaws"
          className="w-full select-none overflow-visible"
        >
          {/* Center divider */}
          <line x1="380" y1="22" x2="380" y2="258" stroke={c.hairline} strokeDasharray="3 4" />

          {/* ==================== LEFT: HUMAN FINGERNAIL ==================== */}
          <text
            x="24"
            y="30"
            fill={c.muted}
            fontSize="10.5"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            01 · HUMAN FINGERNAIL
          </text>

          {/* Table baseline */}
          <line x1="36" y1="222" x2="344" y2="222" stroke={c.hairline} strokeWidth="1.2" />

          {/* Grey lower base cutaway (side elevation) */}
          <path
            d="M 140 222 L 136 146 L 316 146 L 312 222 Z"
            fill={c.baseFill}
            stroke={c.ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Flared grey collar */}
          <rect
            x="130"
            y="134"
            width="192"
            height="14"
            rx="2"
            fill={c.collarFill}
            stroke={c.ink}
            strokeWidth="1.25"
          />
          {/* Catch barb protruding left */}
          <path
            d="M 130 144 L 122 144 L 122 150 L 130 153 Z"
            fill={c.collarFill}
            stroke={c.ink}
            strokeWidth="1.15"
            strokeLinejoin="round"
          />
          {/* Yellow 96-tip rack peeking inside */}
          <rect x="148" y="130" width="156" height="5" rx="1" fill={c.yellowSoft} stroke={c.yellow} strokeWidth="0.9" />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <line
              key={i}
              x1={158 + i * 14.5}
              y1="130"
              x2={158 + i * 14.5}
              y2="122"
              stroke={c.yellow}
              strokeWidth="1.2"
              opacity={0.7}
            />
          ))}

          {/* Translucent lid (slightly lifting around rear hinge at x=316, y=134) */}
          <g transform="rotate(-7 316 134)">
            <path
              d="M 137 134 L 143 92 L 310 92 L 316 134 Z"
              fill={c.lidFill}
              stroke={c.ink}
              strokeWidth="1.25"
              strokeLinejoin="round"
            />
            {/* Hanging 14 mm translucent U-loop flexing outward */}
            <path
              d="M 137 128 L 125 128 L 116 159 L 123 161 L 129 136"
              fill={c.lidFill}
              stroke={c.blue}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            {/* Upper arched thumb ledge */}
            <path d="M 135 96 L 143 92 L 143 102 L 135 102 Z" fill={c.lidFill} stroke={c.ink} strokeWidth="1.1" />
          </g>
          {/* Rear hinge pin */}
          <circle cx="316" cy="134" r="3.5" fill={c.paper} stroke={c.ink} strokeWidth="1.3" />

          {/* Minimal geometric human finger + fingernail flicking under the tab */}
          <path
            d="M 38 192 C 62 184, 84 176, 108 164 C 115 160, 118 153, 113 148 C 107 143, 96 146, 86 151 L 38 168"
            fill={c.paper}
            stroke={c.ink}
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Fingernail detail */}
          <path
            d="M 103 149 C 109 147, 114 149, 115 153 C 112 155, 108 156, 103 155 Z"
            fill={c.blue}
            opacity={0.28}
            stroke={c.blue}
            strokeWidth="1.1"
          />

          {/* Clean outward+upward flick motion arc */}
          <path
            d="M 110 140 Q 94 116, 116 92"
            fill="none"
            stroke={c.blue}
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <path
            d="M 110 92 L 116 92 L 116 98"
            fill="none"
            stroke={c.blue}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Dimension callouts */}
          <text x="116" y="78" textAnchor="middle" fill={c.blue} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            flex 3 mm + lift
          </text>
          <text x="226" y="246" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            4.5–7.5 N with outward flex
          </text>

          {/* ==================== RIGHT: FAT PARALLEL GRIPPER ==================== */}
          <text
            x="408"
            y="30"
            fill={c.muted}
            fontSize="10.5"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
          >
            02 · PARALLEL ROBOT JAWS (FRONT VIEW)
          </text>

          {/* Table baseline */}
          <line x1="416" y1="222" x2="724" y2="222" stroke={c.hairline} strokeWidth="1.2" />

          {/* Front elevation of tip box showing flared collar wider than lid! */}
          {/* Lower grey base (narrower at foot, flaring to 86.7 mm collar) */}
          <path
            d="M 488 222 L 480 148 L 660 148 L 652 222 Z"
            fill={c.baseFill}
            stroke={c.ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Flared grey collar (86.7 mm) */}
          <rect
            x="474"
            y="136"
            width="192"
            height="13"
            rx="2"
            fill={c.collarFill}
            stroke={c.ink}
            strokeWidth="1.25"
          />
          {/* Narrower tapered translucent lid (5.3 mm narrower!) */}
          <path
            d="M 485 136 L 492 94 L 648 94 L 655 136 Z"
            fill={c.lidFill}
            stroke={c.ink}
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          {/* Yellow rack glow inside lid */}
          <rect x="496" y="114" width="148" height="18" rx="1" fill={c.yellowSoft} />

          {/* Tiny 14 mm hanging U-loop centered at x=570 */}
          <rect
            x="554"
            y="132"
            width="32"
            height="24"
            rx="2.5"
            fill={c.paper}
            stroke={c.ink}
            strokeWidth="1.35"
          />
          <rect x="560" y="138" width="20" height="10" rx="1" fill={c.collarFill} stroke={c.ink} strokeWidth="0.9" />

          {/* Left & Right Metal jaws showing razor-thin 3.9 mm per-side clearance */}
          <rect x="448" y="142" width="18" height="62" rx="3" fill={c.jawFill} opacity={0.22} stroke={c.inkSoft} strokeWidth="1.1" strokeDasharray="3 2" />
          <rect x="674" y="142" width="18" height="62" rx="3" fill={c.jawFill} opacity={0.22} stroke={c.inkSoft} strokeWidth="1.1" strokeDasharray="3 2" />
          {/* 3.9 mm clearance markers */}
          <line x1="466" y1="142" x2="474" y2="142" stroke={c.red} strokeWidth="1.5" />
          <text x="454" y="130" textAnchor="middle" fill={c.red} fontSize="9.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            3.9 mm
          </text>

          {/* Chunky PiPER parallel fingers descending onto the tiny 14 mm tab */}
          <path
            d="M 526 54 L 548 54 L 552 152 L 530 152 Z"
            fill={c.jawFill}
            stroke={c.ink}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M 592 54 L 614 54 L 610 152 L 588 152 Z"
            fill={c.jawFill}
            stroke={c.ink}
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          {/* Slip arrows upward */}
          <path d="M 540 120 L 540 96" stroke={c.amber} strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M 536 101 L 540 96 L 544 101" fill="none" stroke={c.amber} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 600 120 L 600 96" stroke={c.amber} strokeWidth="1.5" strokeDasharray="3 2" />
          <path d="M 596 101 L 600 96 L 604 101" fill="none" stroke={c.amber} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />

          {/* Dimension brackets for 14 mm tab */}
          <line x1="554" y1="168" x2="586" y2="168" stroke={c.ink} strokeWidth="1.1" />
          <line x1="554" y1="164" x2="554" y2="172" stroke={c.ink} strokeWidth="1.1" />
          <line x1="586" y1="164" x2="586" y2="172" stroke={c.ink} strokeWidth="1.1" />
          <text x="570" y="182" textAnchor="middle" fill={c.ink} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            14 mm tab
          </text>

          <text x="570" y="246" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            smooth PP (μ ≈ 0.25) · collar 5.3 mm wider than lid
          </text>
        </svg>
      </div>
      <figcaption className="text-sm text-muted-foreground">
        Pure-vector cutaway of why this tiny lab task hurts: a human fingernail easily flexes the 14 mm tab outward while lifting, whereas parallel robot jaws have 3.9 mm per side around the flared collar and slide right off the smooth lid.
      </figcaption>
    </figure>
  )
}

/**
 * Minimalist Pure-Vector Illustration 3:
 * Friction Side-Pinch (roll=0, slips) vs. Form-Closure Vertical Sandwich (roll=+90 + 35-deg slack).
 */
export function FrictionVsFormClosureIllustration() {
  const c = useVectorPalette()

  return (
    <figure className="not-prose my-12 space-y-2.5">
      <div className="overflow-hidden rounded-xl border border-border/70 bg-foreground/[0.025] px-4 py-6 sm:px-8">
        <svg
          viewBox="0 0 760 290"
          role="img"
          aria-label="Vector mechanical comparison of horizontal friction side-pinch versus 90-degree vertical jaw sandwich form-closure with 35-degree slack release"
          className="w-full select-none overflow-visible"
        >
          <line x1="355" y1="22" x2="355" y2="268" stroke={c.hairline} strokeDasharray="3 4" />

          {/* ==================== LEFT: 0° FRICTION SIDE-PINCH ==================== */}
          <text x="20" y="28" fill={c.amber} fontSize="10.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            BEFORE · 0° FRICTION SIDE-PINCH (TRIALS #7–#10)
          </text>

          <line x1="32" y1="236" x2="328" y2="236" stroke={c.hairline} strokeWidth="1.2" />

          {/* Box front view */}
          <rect x="102" y="160" width="156" height="76" rx="2" fill={c.baseFill} stroke={c.ink} strokeWidth="1.2" />
          <rect x="96" y="148" width="168" height="12" rx="2" fill={c.collarFill} stroke={c.ink} strokeWidth="1.2" />
          <path d="M 106 148 L 112 108 L 248 108 L 254 148 Z" fill={c.lidFill} stroke={c.ink} strokeWidth="1.2" />
          <rect x="116" y="128" width="128" height="16" rx="1" fill={c.yellowSoft} />

          {/* 14 mm tab */}
          <rect x="164" y="144" width="32" height="24" rx="2" fill={c.paper} stroke={c.ink} strokeWidth="1.3" />
          <rect x="170" y="150" width="20" height="9" rx="1" fill={c.collarFill} />

          {/* Horizontal jaws squeezing left & right */}
          <rect x="142" y="138" width="20" height="36" rx="3" fill={c.jawFill} stroke={c.ink} strokeWidth="1.15" />
          <rect x="198" y="138" width="20" height="36" rx="3" fill={c.jawFill} stroke={c.ink} strokeWidth="1.15" />

          {/* Inward squeeze arrows */}
          <path d="M 122 156 L 138 156" stroke={c.muted} strokeWidth="1.3" />
          <path d="M 134 152 L 138 156 L 134 160" fill="none" stroke={c.muted} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 238 156 L 222 156" stroke={c.muted} strokeWidth="1.3" />
          <path d="M 226 152 L 222 156 L 226 160" fill="none" stroke={c.muted} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />

          {/* Upward slip trajectories showing jaws sliding right off */}
          <path d="M 152 134 L 152 78" stroke={c.amber} strokeWidth="1.6" strokeDasharray="4 3" />
          <path d="M 148 84 L 152 78 L 156 84" fill="none" stroke={c.amber} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 208 134 L 208 78" stroke={c.amber} strokeWidth="1.6" strokeDasharray="4 3" />
          <path d="M 204 84 L 208 78 L 212 84" fill="none" stroke={c.amber} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

          <text x="180" y="64" textAnchor="middle" fill={c.amber} fontSize="10.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            μ·F_pinch &lt; F_latch → slides off
          </text>
          <text x="180" y="258" textAnchor="middle" fill={c.muted} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            ±1 mm tolerance · 0° open
          </text>

          {/* ==================== RIGHT: +90° VERTICAL FORM-CLOSURE ==================== */}
          <text x="382" y="26" fill={c.green} fontSize="10.5" fontFamily="ui-monospace, SFMono-Regular, monospace">
            AFTER · +90° FORM-CLOSURE SANDWICH + 35° SLACK (TRIAL #14)
          </text>

          <line x1="382" y1="242" x2="740" y2="242" stroke={c.hairline} strokeWidth="1.2" />

          {/* Box side cutaway (front x=494, rear hinge x=608 -> lid radius = 114) */}
          <path d="M 498 242 L 494 176 L 606 176 L 602 242 Z" fill={c.baseFill} stroke={c.ink} strokeWidth="1.2" />
          <rect x="488" y="166" width="124" height="11" rx="2" fill={c.collarFill} stroke={c.ink} strokeWidth="1.2" />

          {/* Metal lower_brace stepping down below 27 mm inverted lid */}
          <rect x="616" y="204" width="42" height="13" rx="2.5" fill={c.jawFill} opacity={0.85} />
          <text x="637" y="229" textAnchor="middle" fill={c.muted} fontSize="9.2" fontFamily="ui-monospace, SFMono-Regular, monospace">
            lower_brace
          </text>
          <text x="637" y="239" textAnchor="middle" fill={c.muted} fontSize="8.8" fontFamily="ui-monospace, SFMono-Regular, monospace">
            (&lt; 27 mm)
          </text>

          {/* Exposed yellow 96-tip rack */}
          <rect x="500" y="160" width="100" height="6" rx="1" fill={c.yellowSoft} stroke={c.yellow} strokeWidth="1" />
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <line key={i} x1={508 + i * 12} y1="160" x2={508 + i * 12} y2="152" stroke={c.yellow} strokeWidth="1.3" />
          ))}

          {/* Ghost closed lid at 0 deg */}
          <path
            d="M 492 166 L 496 134 L 604 134 L 608 166 Z"
            fill="none"
            stroke={c.inkSoft}
            strokeWidth="1.1"
            strokeDasharray="3 3"
          />
          {/* Ghost hanging tab */}
          <path d="M 492 160 L 485 160 L 485 184 L 490 184" fill="none" stroke={c.inkSoft} strokeWidth="1.1" strokeDasharray="2 2" />

          {/* Vertical sandwich jaws clamping top & bottom of front lid skirt! */}
          <rect x="432" y="122" width="72" height="12" rx="2.5" fill={c.jawFill} stroke={c.ink} strokeWidth="1.1" />
          <rect x="432" y="185" width="66" height="12" rx="2.5" fill={c.jawFill} stroke={c.ink} strokeWidth="1.1" />
          <rect x="422" y="120" width="14" height="79" rx="3" fill={c.jawAccent} stroke={c.ink} strokeWidth="1.1" />

          {/* Mechanical interlock callout rings */}
          <circle cx="488" cy="185" r="4" fill="none" stroke={c.green} strokeWidth="1.5" />
          <circle cx="498" cy="134" r="4" fill="none" stroke={c.green} strokeWidth="1.5" />

          {/* Circular 180-deg hinge arc centered at (608, 166), radius 114 -> peaks at y=52, cleanly below header */}
          <path
            id="fc-arc"
            d="M 494 166 A 114 114 0 0 1 722 166"
            fill="none"
            stroke={c.blue}
            strokeWidth="1.6"
            strokeDasharray="5 4"
          />
          <path d="M 717 160 L 722 166 L 715 169" fill="none" stroke={c.blue} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />

          {/* Animated pulse sweeping along the 180-deg hinge arc */}
          <circle r="3.4" fill={c.blue}>
            <animateMotion dur="3.4s" repeatCount="indefinite">
              <mpath href="#fc-arc" />
            </animateMotion>
          </circle>

          {/* 35-deg slack release marker mathematically on arc: (608 - 114*cos(35°), 166 - 114*sin(35°)) = (514.6, 100.6) */}
          <circle cx="514.6" cy="100.6" r="4.2" fill={c.green} />
          <text x="504" y="92" textAnchor="end" fill={c.green} fontSize="9.8" fontFamily="ui-monospace, SFMono-Regular, monospace">
            35° slack (33.5 mm)
          </text>

          {/* Open lid folded 180-deg flat to the back (right of hinge x=608) */}
          <path
            d="M 608 166 L 722 166 L 718 198 L 612 198 Z"
            fill={c.lidFill}
            stroke={c.green}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <circle cx="608" cy="166" r="3.6" fill={c.paper} stroke={c.ink} strokeWidth="1.3" />

          <text x="668" y="158" textAnchor="middle" fill={c.green} fontSize="10" fontFamily="ui-monospace, SFMono-Regular, monospace">
            180° flat
          </text>
          <text x="566" y="264" textAnchor="middle" fill={c.muted} fontSize="9.4" fontFamily="ui-monospace, SFMono-Regular, monospace">
            ±20 mm tolerance · +12.6 mm arm clearance · sweep |J5| ≤ 1.09 N·m
          </text>
        </svg>
      </div>
      <figcaption className="text-sm text-muted-foreground">
        Pure-vector cutaway of the turning point: rotating PiPER +90° switches from slippery friction-closure (left) to a top-and-bottom mechanical sandwich (right), while opening to 33.5 mm at 35° frees the 1-DoF hinge so the lid folds flat to 180°.
      </figcaption>
    </figure>
  )
}
