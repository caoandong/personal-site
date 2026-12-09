'use client'

import { useState } from 'react'

interface OemItem {
  id: string
  name: string
  realSrc: string
  cadSrc: string
  note: string
}

const OEM_ITEMS: OemItem[] = [
  {
    id: 'xpr205',
    name: 'XPR205',
    realSrc: '/writing/sim-ready-lab/images/oem/xpr205-real.webp',
    cadSrc: '/writing/sim-ready-lab/images/oem/xpr205-cad.webp',
    note: 'Borosilicate draft shields, anodized rails, SmartGrid weighing pan, rear heatsink, and angled terminal matched from vendor blueprints.',
  },
  {
    id: 'flex',
    name: 'Opentrons Flex',
    realSrc: '/writing/sim-ready-lab/images/oem/flex-real.webp',
    cadSrc: '/writing/sim-ready-lab/images/oem/flex-cad.webp',
    note: 'Smoked polycarbonate front door, silver wrap chassis, 8-channel and single-channel pipettes, gripper, and 12-slot aluminum deck.',
  },
  {
    id: 'clariostar',
    name: 'CLARIOstar Plus',
    realSrc: '/writing/sim-ready-lab/images/oem/clariostar-real.webp',
    cadSrc: '/writing/sim-ready-lab/images/oem/clariostar-cad.webp',
    note: 'Sculpted top-hood finger scoop, purple chassis accent seam, and ejected black CNC carrier holding an optical 96-well plate.',
  },
  {
    id: 'e5810r',
    name: 'Eppendorf 5810 R',
    realSrc: '/writing/sim-ready-lab/images/oem/e5810r-real.webp',
    cadSrc: '/writing/sim-ready-lab/images/oem/e5810r-cad.webp',
    note: 'Open top lid, stainless bowl, four-arm S-4-104 swing-bucket rotor, front control fascia, and pull-out condensate tray.',
  },
  {
    id: 'fume-hood',
    name: 'VAV fume hood',
    realSrc: '/writing/sim-ready-lab/images/oem/fume-hood-real.webp',
    cadSrc: '/writing/sim-ready-lab/images/oem/fume-hood-cad.webp',
    note: 'Counterweighted vertical sash, louvered rear exhaust baffle, side service fixtures, airflow monitor, and under-bench acid cabinet.',
  },
]

export function OemComparison() {
  const [selected, setSelected] = useState(OEM_ITEMS[0].id)
  const [view, setView] = useState<'side' | 'wipe'>('side')
  const [pos, setPos] = useState(50)

  const item = OEM_ITEMS.find((x) => x.id === selected) ?? OEM_ITEMS[0]

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
          {OEM_ITEMS.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => setSelected(it.id)}
              className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                selected === it.id
                  ? 'bg-background text-heading shadow-xs'
                  : 'text-muted-foreground hover:text-heading'
              }`}
            >
              {it.name}
            </button>
          ))}
        </div>

        <div className="inline-flex gap-1 rounded-lg bg-foreground/[0.06] p-1">
          <button
            type="button"
            onClick={() => setView('side')}
            className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
              view === 'side'
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            Side by side
          </button>
          <button
            type="button"
            onClick={() => setView('wipe')}
            className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
              view === 'wipe'
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            Wipe
          </button>
        </div>
      </div>

      {view === 'side' ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <figure className="space-y-1.5">
            <div className="aspect-[11/10] overflow-hidden rounded-xl bg-white">
              <img
                src={item.realSrc}
                alt={`${item.name} manufacturer photograph`}
                className="h-full w-full object-contain"
              />
            </div>
            <figcaption className="text-xs text-muted-foreground">Photograph</figcaption>
          </figure>
          <figure className="space-y-1.5">
            <div className="aspect-[11/10] overflow-hidden rounded-xl bg-white">
              <img
                src={item.cadSrc}
                alt={`${item.name} Cycles B-Rep render`}
                className="h-full w-full object-contain"
              />
            </div>
            <figcaption className="text-xs text-muted-foreground">Cycles CAD</figcaption>
          </figure>
        </div>
      ) : (
        <div className="relative mx-auto aspect-[11/10] max-w-2xl select-none overflow-hidden rounded-xl bg-white">
          <img
            src={item.cadSrc}
            alt={`${item.name} Cycles CAD`}
            className="pointer-events-none absolute inset-0 h-full w-full object-contain"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
          >
            <img
              src={item.realSrc}
              alt={`${item.name} manufacturer photograph`}
              className="h-full w-full object-contain"
            />
          </div>
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-black/35"
            style={{ left: `${pos}%` }}
          >
            <div className="absolute top-1/2 left-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/75 text-white">
              <svg
                viewBox="0 0 24 14"
                width="16"
                height="10"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M8 2L3 7l5 5M16 2l5 5-5 5" />
              </svg>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={0.5}
            value={pos}
            onChange={(e) => setPos(Number(e.target.value))}
            aria-label="Compare manufacturer photograph and Cycles CAD"
            className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
          />
        </div>
      )}

      <p className="text-sm text-muted-foreground">{item.note}</p>
    </div>
  )
}

const CAD_STEPS = [
  {
    id: 'brep',
    label: 'Parametric B-Rep',
    src: '/writing/sim-ready-lab/images/xpr205-exploded.webp',
    caption:
      'Every chassis bevel, borosilicate draft shield, and anodized rail is built as exact OpenCASCADE STEP solids with analytical split normals, then exported per kinematic link.',
  },
  {
    id: 'internals',
    label: 'Internal hardware',
    src: '/writing/sim-ready-lab/images/clariostar-xray.webp',
    caption:
      'Openable hoods and bays contain working internal sub-assemblies: dual glass reagent syringes, PTFE tubing, amber bottles, gas struts, and linear variable filters.',
  },
  {
    id: 'collision',
    label: 'Collision hulls',
    src: '/writing/sim-ready-lab/images/clariostar-collision.webp',
    caption:
      'Each visual link pairs with watertight convex and decomposed STL collision hulls (blue) that keep microplate nests open so grippers seat labware physically without clipping.',
  },
  {
    id: 'passive',
    label: 'Passive physics',
    src: '/writing/sim-ready-lab/images/e5810r-spin-xray.webp',
    caption:
      'Zero gravity compensation and zero welds. Under MuJoCo 3.6, the Eppendorf 5810 R rotor drives four passive hinged buckets that swing horizontal to 84° purely from centrifugal load.',
  },
]

export function CadWalkthroughGallery() {
  const [active, setActive] = useState(CAD_STEPS[0].id)
  const cur = CAD_STEPS.find((s) => s.id === active) ?? CAD_STEPS[0]

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {CAD_STEPS.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => setActive(st.id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              active === st.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl bg-[#0d0d0c]">
        <img src={cur.src} alt={cur.label} className="aspect-[16/9] w-full object-contain" />
      </div>

      <p className="text-sm text-muted-foreground">{cur.caption}</p>

      <div className="grid grid-cols-2 gap-3 pt-2 sm:grid-cols-4">
        {[
          {
            src: '/writing/sim-ready-lab/images/clariostar-hood-macro.webp',
            alt: 'CLARIOstar open hood syringes and reagent bottles',
            label: 'Syringes & PTFE lines',
          },
          {
            src: '/writing/sim-ready-lab/images/clariostar-carrier-macro.webp',
            alt: 'CLARIOstar CNC plate carrier macro',
            label: 'CNC plate nest',
          },
          {
            src: '/writing/sim-ready-lab/images/xpr205-smartgrid-macro.webp',
            alt: 'XPR205 SmartGrid weighing pan with sample vial',
            label: 'SmartGrid pan & vial',
          },
          {
            src: '/writing/sim-ready-lab/images/flex-rear-io-macro.webp',
            alt: 'Opentrons Flex rear I/O panel and IEC power inlet',
            label: 'Rear I/O & power inlet',
          },
        ].map((m) => (
          <figure key={m.label} className="space-y-1.5">
            <div className="aspect-square overflow-hidden rounded-lg bg-white">
              <img src={m.src} alt={m.alt} className="h-full w-full object-cover" />
            </div>
            <figcaption className="text-xs text-muted-foreground">{m.label}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}
