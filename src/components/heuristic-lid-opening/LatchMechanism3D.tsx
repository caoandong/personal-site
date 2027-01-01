'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useTheme } from 'next-themes'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

const emptySubscribe = () => () => {}

type GripMode = 'side_pinch' | 'rigid_90' | 'slack_r12'

const MODES: Array<{
  id: GripMode
  label: string
  caption: string
  badge: string
}> = [
  {
    id: 'side_pinch',
    label: '0° Side-pinch (Trial #10)',
    badge: 'Slips on μ≈0.25 PP · lid stays 0°',
    caption:
      'Horizontal jaws pinch the 14 mm smooth polypropylene tab from left and right. Even at 0.0 mm lateral error, friction cannot beat the snap latch — the jaws slide straight off while the lid stays shut.',
  },
  {
    id: 'rigid_90',
    label: '+90° Rigid clamp (Trial #13)',
    badge: 'Pops latch! · |J5| = 3.84 N·m binds at 35°',
    caption:
      'Rolling the wrist +90° creates pure form-closure: lower jaw under the z=35.5 mm overhang, upper jaw on the lid roof. It pops the latch on Attempt #1, but staying clamped at fixed pitch binds the hinge and tilts the box.',
  },
  {
    id: 'slack_r12',
    label: '+90° Tangent + 35° slack (Trial #14)',
    badge: '180° flat open · sweep |J5| ≤ 1.09 N·m (-72%)',
    caption:
      'Tangent wrist pitch + opening the jaws to 33.5 mm at 35° frees the hinge so the box sits dead-flat. At 65°, Metal steps down below 27 mm (lower_brace) so the inverted lid folds flat to 180°.',
  },
]

export function LatchMechanism3D() {
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false)
  const { resolvedTheme } = useTheme()
  const dark = mounted && resolvedTheme === 'dark'
  const mountRef = useRef<HTMLDivElement | null>(null)
  const [mode, setMode] = useState<GripMode>('slack_r12')
  const [progress, setProgress] = useState(0.55)
  const [playing, setPlaying] = useState(true)

  const stateRef = useRef({ mode, progress, playing })
  const themeMatsRef = useRef<{
    tableMat: THREE.MeshStandardMaterial
    lidEdgeMat: THREE.LineBasicMaterial
    baseEdgeMat: THREE.LineBasicMaterial
    jawMat: THREE.MeshStandardMaterial
  } | null>(null)

  useEffect(() => {
    stateRef.current = { mode, progress, playing }
  }, [mode, progress, playing])

  useEffect(() => {
    const mats = themeMatsRef.current
    if (!mats) return
    mats.tableMat.color.setHex(dark ? 0x1b1c20 : 0xe9e6e0)
    mats.lidEdgeMat.color.setHex(dark ? 0xd4d4d8 : 0x52525b)
    mats.lidEdgeMat.opacity = dark ? 0.55 : 0.42
    mats.baseEdgeMat.color.setHex(dark ? 0x9ca3af : 0x3f3f46)
    mats.jawMat.color.setHex(dark ? 0x4b4d56 : 0x262629)
  }, [dark])

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(container.clientHeight, 1),
      0.01,
      20
    )
    camera.position.set(-0.26, 0.19, 0.25)

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.08
    container.appendChild(renderer.domElement)

    const pmrem = new THREE.PMREMGenerator(renderer)
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.08
    controls.target.set(0, 0.048, 0)
    controls.minDistance = 0.16
    controls.maxDistance = 0.65
    controls.maxPolarAngle = Math.PI * 0.49

    // Subtle studio lighting
    const key = new THREE.DirectionalLight(0xffffff, 1.35)
    key.position.set(-0.4, 0.8, 0.6)
    scene.add(key)
    const rim = new THREE.DirectionalLight(0xdbeafe, 0.55)
    rim.position.set(0.5, 0.4, -0.5)
    scene.add(rim)

    // Tabletop plane (theme-adaptive architectural studio plinth)
    const isDarkNow = document.documentElement.classList.contains('dark')
    const tableGeo = new THREE.BoxGeometry(0.46, 0.008, 0.34)
    const tableMat = new THREE.MeshStandardMaterial({
      color: isDarkNow ? 0x1b1c20 : 0xe9e6e0,
      roughness: 0.9,
      metalness: 0.02,
    })
    const table = new THREE.Mesh(tableGeo, tableMat)
    table.position.y = -0.004
    scene.add(table)

    const lidEdgeMat = new THREE.LineBasicMaterial({
      color: isDarkNow ? 0xd4d4d8 : 0x52525b,
      transparent: true,
      opacity: isDarkNow ? 0.55 : 0.42,
    })
    const baseEdgeMat = new THREE.LineBasicMaterial({
      color: isDarkNow ? 0x9ca3af : 0x3f3f46,
      transparent: true,
      opacity: 0.25,
    })

    // Box root (pivots slightly when rigid_90 binds!)
    const boxRoot = new THREE.Group()
    // Pivot around rear-right base edge (+0.044, 0, 0)
    boxRoot.position.set(0.044, 0, 0)
    scene.add(boxRoot)

    const boxLocal = new THREE.Group()
    boxLocal.position.set(-0.044, 0, 0)
    boxRoot.add(boxLocal)

    // Grey lower base (88mm X x 124mm Z in three coords, Y is up!)
    // Mapping: box X -> three X (-X is front latch, +X is rear hinge), box Z -> three Y (up), box Y -> three Z
    const greyMat = new THREE.MeshStandardMaterial({
      color: 0xb8bcc2,
      roughness: 0.62,
      metalness: 0.05,
    })
    const baseGeo = new THREE.BoxGeometry(0.084, 0.038, 0.120)
    const baseBody = new THREE.Mesh(baseGeo, greyMat)
    baseBody.position.set(0, 0.019, 0)
    baseBody.add(new THREE.LineSegments(new THREE.EdgesGeometry(baseGeo), baseEdgeMat))
    boxLocal.add(baseBody)

    // Flared grey perimeter collar (89mm X x 124mm Z, y = 38..44.5 mm)
    const collarMat = new THREE.MeshStandardMaterial({
      color: 0xa5aab2,
      roughness: 0.55,
      metalness: 0.06,
    })
    const collar = new THREE.Mesh(new THREE.BoxGeometry(0.089, 0.0065, 0.124), collarMat)
    collar.position.set(0, 0.04125, 0)
    boxLocal.add(collar)

    // Front catch boss on grey wall
    const catchBoss = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 0.014), collarMat)
    catchBoss.position.set(-0.045, 0.037, 0)
    boxLocal.add(catchBoss)

    // Yellow 96-tip rack sitting cleanly at y = 44.3 mm
    const yellowMat = new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.42,
      metalness: 0.02,
    })
    const rackPlate = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.003, 0.114), yellowMat)
    rackPlate.position.set(0, 0.0445, 0)
    boxLocal.add(rackPlate)

    // 8 x 12 instanced well dots on yellow rack
    const wellGeo = new THREE.CylinderGeometry(0.0024, 0.0024, 0.0012, 10)
    const wellMat = new THREE.MeshStandardMaterial({ color: 0xb48204, roughness: 0.6 })
    const wells = new THREE.InstancedMesh(wellGeo, wellMat, 96)
    const dummy = new THREE.Object3D()
    let wi = 0
    for (let r = 0; r < 8; r++) {
      for (let col = 0; col < 12; col++) {
        dummy.position.set(-0.0315 + r * 0.009, 0.0462, -0.0495 + col * 0.009)
        dummy.updateMatrix()
        wells.setMatrixAt(wi++, dummy.matrix)
      }
    }
    boxLocal.add(wells)

    // Hinged translucent lid pivoting around (+0.0447, 0.0445, 0)
    const lidPivot = new THREE.Group()
    lidPivot.position.set(0.0447, 0.0445, 0)
    boxLocal.add(lidPivot)

    const lidMat = new THREE.MeshPhysicalMaterial({
      color: 0xf4f5f2,
      roughness: 0.25,
      metalness: 0.0,
      transmission: 0.52,
      transparent: true,
      opacity: 0.72,
      thickness: 0.003,
    })
    const lidShellGeo = new THREE.BoxGeometry(0.082, 0.0175, 0.120)
    const lidShell = new THREE.Mesh(lidShellGeo, lidMat)
    lidShell.position.set(-0.0447, 0.00875, 0)
    lidShell.add(new THREE.LineSegments(new THREE.EdgesGeometry(lidShellGeo), lidEdgeMat))
    lidPivot.add(lidShell)

    // White paper label on lid roof
    const labelMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.035, 0.0005, 0.062),
      new THREE.MeshStandardMaterial({ color: 0xfafafa, roughness: 0.9 })
    )
    labelMesh.position.set(-0.0447, 0.0178, 0)
    lidPivot.add(labelMesh)

    // Hanging translucent 14 mm U-loop tab at front (-X) edge of lid
    const tabPivot = new THREE.Group()
    tabPivot.position.set(-0.086, 0.004, 0)
    lidPivot.add(tabPivot)
    const tabMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.22,
      transparent: true,
      opacity: 0.85,
    })
    const tabMesh = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.012, 0.015), tabMat)
    tabMesh.position.set(-0.002, -0.006, 0)
    tabPivot.add(tabMesh)

    // Metal arm stabilizing blades (straddling the grey base along Z = +-44.5 mm)
    const jawMat = new THREE.MeshStandardMaterial({
      color: isDarkNow ? 0x4b4d56 : 0x262629,
      roughness: 0.42,
      metalness: 0.28,
    })
    themeMatsRef.current = { tableMat, lidEdgeMat, baseEdgeMat, jawMat }
    const metalGroup = new THREE.Group()
    boxLocal.add(metalGroup)
    const metalBladeGeo = new THREE.BoxGeometry(0.007, 0.011, 0.056)
    const metalLeft = new THREE.Mesh(metalBladeGeo, jawMat)
    const metalRight = new THREE.Mesh(metalBladeGeo, jawMat)
    metalLeft.position.set(-0.048, 0.024, 0.054)
    metalRight.position.set(0.048, 0.024, 0.054)
    metalGroup.add(metalLeft, metalRight)
    const metalBridge = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.014), jawMat)
    metalBridge.position.set(0, 0.024, 0.086)
    metalGroup.add(metalBridge)

    // PiPER gripper (approaching from -X)
    const piperGroup = new THREE.Group()
    scene.add(piperGroup)
    const piperWrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.015, 0.028, 20),
      new THREE.MeshStandardMaterial({ color: 0x3b3b40, roughness: 0.4, metalness: 0.35 })
    )
    piperWrist.rotation.z = Math.PI / 2
    piperWrist.position.set(-0.055, 0, 0)
    piperGroup.add(piperWrist)

    const piperAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.012, 0.016, 0.036),
      new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.35, metalness: 0.2 })
    )
    piperAccent.position.set(-0.038, 0, 0)
    piperGroup.add(piperAccent)

    const fingerGeo = new THREE.BoxGeometry(0.044, 0.006, 0.009)
    const fingerA = new THREE.Mesh(fingerGeo, jawMat)
    const fingerB = new THREE.Mesh(fingerGeo, jawMat)
    fingerA.position.set(-0.012, 0.016, 0)
    fingerB.position.set(-0.012, -0.016, 0)
    piperGroup.add(fingerA, fingerB)

    // Circular hinge arc guide line (0 -> 180 deg)
    const arcPts: THREE.Vector3[] = []
    for (let i = 0; i <= 48; i++) {
      const a = (i / 48) * Math.PI
      const r = 0.084
      arcPts.push(new THREE.Vector3(0.0447 - r * Math.cos(a), 0.0445 + r * Math.sin(a), 0))
    }
    const arcGeo = new THREE.BufferGeometry().setFromPoints(arcPts)
    const arcLine = new THREE.Line(
      arcGeo,
      new THREE.LineDashedMaterial({ color: 0x2563eb, dashSize: 0.006, gapSize: 0.005, transparent: true, opacity: 0.45 })
    )
    arcLine.computeLineDistances()
    scene.add(arcLine)

    // Animation loop
    let raf = 0
    let lastT = performance.now()
    const hingePos = new THREE.Vector3(0.0447, 0.0445, 0)

    const updateKinematics = (m: GripMode, p: number) => {
      // Clamp p in [0, 1]
      const u = Math.max(0, Math.min(1, p))
      let lidRad = 0
      let boxTiltRad = 0
      let tabFlex = 0
      let metalY = 0.024
      let metalZ = 0.054

      if (m === 'side_pinch') {
        // Horizontal jaws (roll = 0): open along Z, pinch 14mm tab, slide upward uselessly
        piperGroup.rotation.set(0, 0, -0.25)
        const slideU = Math.max(0, (u - 0.25) / 0.75)
        const gapHalf = u < 0.2 ? 0.013 : 0.0065 - 0.0015 * slideU
        fingerA.position.set(-0.012, 0, gapHalf)
        fingerB.position.set(-0.012, 0, -gapHalf)
        fingerA.rotation.set(0, 0, 0)
        fingerB.rotation.set(0, 0, 0)
        piperGroup.position.set(-0.044 - 0.004 * slideU, 0.040 + 0.036 * slideU, 0)
        lidRad = 0.02 * Math.sin(slideU * Math.PI)
        tabFlex = 0.05 * Math.sin(slideU * Math.PI)
      } else if (m === 'rigid_90') {
        // Vertical jaws (roll = +90): pops cleanly to ~35 deg, then rigid pitch binds hinge & tilts whole box!
        const popU = Math.min(1, u / 0.55)
        const bindU = Math.max(0, (u - 0.55) / 0.45)
        lidRad = (35 * Math.PI) / 180 * popU
        tabFlex = 0.25 * Math.sin(Math.min(1, u * 3) * Math.PI)
        boxTiltRad = -0.17 * bindU // lifts left/front side of box off table!

        const r = 0.080
        const px = hingePos.x - r * Math.cos(lidRad)
        const py = hingePos.y + r * Math.sin(lidRad) + 0.016 * bindU
        piperGroup.position.set(px, py, 0)
        piperGroup.rotation.set(0, 0, -0.35) // fixed 20-deg pitch binds hinge!
        const halfGap = u < 0.12 ? 0.022 : 0.0145 // stays rigidly clamped
        fingerA.position.set(-0.012, halfGap, 0)
        fingerB.position.set(-0.012, -halfGap, 0)
      } else {
        // release_r12: Attempt pop -> tangent pitch -> 35-deg slack release (33.5mm) -> 65-deg lower_brace -> 180-deg flat!
        const openU = Math.max(0, (u - 0.12) / 0.88)
        lidRad = Math.PI * openU
        const deg = (lidRad * 180) / Math.PI
        tabFlex = deg < 20 ? 0.28 * Math.sin((deg / 20) * Math.PI) : 0

        // PiPER follows circular arc up to 125 deg, then withdraws while gravity finishes 125 -> 180
        const sweepDeg = Math.min(deg, 125)
        const sweepRad = (sweepDeg * Math.PI) / 180
        const withdrawU = Math.max(0, (deg - 125) / 55)
        const r = 0.078
        const px = hingePos.x - r * Math.cos(sweepRad) - 0.045 * withdrawU
        const py = hingePos.y + r * Math.sin(sweepRad) + 0.03 * withdrawU
        piperGroup.position.set(px, py, 0)

        // Smooth tangent wrist pitch: +0.35 * min(angle, 35)
        const pitchRad = -0.35 - ((0.35 * Math.min(deg, 35)) * Math.PI) / 180
        piperGroup.rotation.set(0, 0, pitchRad)

        // Timed slack release at 35 deg (20 mm -> 33.5 mm), then open 45 mm at retreat
        let halfGap = 0.022
        if (u >= 0.10 && deg < 35) halfGap = 0.0145
        else if (deg >= 35 && deg < 125) halfGap = 0.019
        else if (deg >= 125) halfGap = 0.0225
        fingerA.position.set(-0.012, halfGap, 0)
        fingerB.position.set(-0.012, -halfGap, 0)

        // Metal lower_brace handoff at 65 deg: steps down below 27 mm inverted lid!
        if (deg >= 62) {
          const drop = Math.min(1, (deg - 62) / 14)
          metalY = 0.024 - 0.011 * drop
          metalZ = 0.054 + 0.014 * drop
        }
      }

      lidPivot.rotation.z = -lidRad
      boxRoot.rotation.z = boxTiltRad
      tabPivot.rotation.z = -tabFlex
      metalLeft.position.set(-0.048, metalY, metalZ)
      metalRight.position.set(0.048, metalY, metalZ)
      metalBridge.position.set(0, metalY, metalZ + 0.032)
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - lastT) / 1000)
      lastT = now
      const st = stateRef.current
      if (st.playing) {
        const next = (st.progress + dt * 0.22) % 1
        st.progress = next
        setProgress(next)
      }
      updateKinematics(st.mode, st.progress)
      controls.update()
      renderer.render(scene, camera)
    }
    raf = requestAnimationFrame(tick)

    const ro = new ResizeObserver(() => {
      if (!container) return
      const w = container.clientWidth
      const h = Math.max(container.clientHeight, 1)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    return () => {
      themeMatsRef.current = null
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.dispose()
      pmrem.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  const cur = MODES.find((m) => m.id === mode) ?? MODES[2]
  const degReadout =
    mode === 'side_pinch'
      ? 0
      : mode === 'rigid_90'
        ? Math.round(35 * Math.min(1, progress / 0.55))
        : Math.round(180 * Math.max(0, (progress - 0.12) / 0.88))

  return (
    <div className="not-prose my-12 space-y-4">
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setMode(m.id)
              setProgress(0.05)
              setPlaying(true)
            }}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              mode === m.id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="relative h-[360px] w-full overflow-hidden rounded-xl border border-border/70 bg-[#f4f4f2] sm:h-[410px] dark:bg-[#121213]">
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-background/80 px-2.5 py-1 font-mono text-xs text-heading backdrop-blur-xs">
            lid {degReadout}°
          </span>
          <span className="rounded-md bg-background/80 px-2.5 py-1 font-mono text-xs text-muted-foreground backdrop-blur-xs">
            {cur.badge}
          </span>
        </div>

        <span className="pointer-events-none absolute top-3 right-3 hidden rounded-md bg-background/70 px-2 py-1 text-[11px] text-muted-foreground backdrop-blur-xs sm:inline">
          drag to orbit
        </span>

        <div className="absolute right-3 bottom-3 left-3 flex items-center gap-3 rounded-lg bg-background/85 px-3 py-2 backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="rounded-md bg-foreground/[0.08] px-2.5 py-1 font-mono text-xs text-heading transition-colors hover:bg-foreground/[0.14]"
          >
            {playing ? 'Pause' : 'Play'}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.005}
            value={progress}
            onChange={(e) => {
              setPlaying(false)
              setProgress(Number(e.target.value))
            }}
            aria-label="Scrub lid opening animation"
            className="h-1.5 flex-1 cursor-pointer accent-foreground"
          />
          <span className="w-10 text-right font-mono text-xs text-muted-foreground">
            {Math.round(progress * 100)}%
          </span>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{cur.caption}</p>
    </div>
  )
}
