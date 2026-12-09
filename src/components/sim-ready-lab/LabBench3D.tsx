'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'

type DeviceId = 'xpr205' | 'flex' | 'clariostar' | 'e5810r'

interface SimState {
  xprDoorsOpen: boolean
  xprTareG: number
  xprMainsOn: boolean
  xprUvloTripped: boolean
  xprBusV: number
  xprDisplayedG: number
  flexDoorOpen: boolean
  flexRunning: boolean
  flexFaultLatched: boolean
  flexWellIndex: number
  clarioEjected: boolean
  clarioHoodOpen: boolean
  clarioScanning: boolean
  e5810LidOpen: boolean
  e5810Spinning: boolean
  e5810Rpm: number
  xray: boolean
}

const INITIAL_SIM: SimState = {
  xprDoorsOpen: false,
  xprTareG: 0,
  xprMainsOn: true,
  xprUvloTripped: false,
  xprBusV: 24.0,
  xprDisplayedG: 15.0,
  flexDoorOpen: false,
  flexRunning: true,
  flexFaultLatched: false,
  flexWellIndex: 0,
  clarioEjected: true,
  clarioHoodOpen: false,
  clarioScanning: false,
  e5810LidOpen: false,
  e5810Spinning: true,
  e5810Rpm: 4000,
  xray: false,
}

const DEVICE_META: Record<
  DeviceId,
  {
    label: string
    name: string
    glb: string
    fallbackImg: string
    camAz: number
    camEl: number
    camDistScale: number
    xrayMats: string[]
  }
> = {
  xpr205: {
    label: 'XPR205',
    name: 'Mettler Toledo XPR205',
    glb: '/writing/sim-ready-lab/models/xpr205.glb',
    fallbackImg: '/writing/sim-ready-lab/images/xpr205-actuated.webp',
    camAz: -32,
    camEl: 20,
    camDistScale: 2.02,
    xrayMats: ['pure_white', 'satin_silver_body', 'dark_charcoal_base'],
  },
  flex: {
    label: 'Opentrons Flex',
    name: 'Opentrons Flex',
    glb: '/writing/sim-ready-lab/models/opentrons-flex.glb',
    fallbackImg: '/writing/sim-ready-lab/images/flex-interlock.webp',
    camAz: 28,
    camEl: 16,
    camDistScale: 2.58,
    xrayMats: ['gantry_satin_white', 'obsidian_bezel'],
  },
  clariostar: {
    label: 'CLARIOstar Plus',
    name: 'BMG CLARIOstar Plus',
    glb: '/writing/sim-ready-lab/models/clariostar-plus.glb',
    fallbackImg: '/writing/sim-ready-lab/images/clariostar-ejected.webp',
    camAz: -32,
    camEl: 22,
    camDistScale: 2.55,
    xrayMats: ['pearl_white', 'dark_chassis_grey'],
  },
  e5810r: {
    label: 'Eppendorf 5810 R',
    name: 'Eppendorf 5810 R',
    glb: '/writing/sim-ready-lab/models/eppendorf-5810r.glb',
    fallbackImg: '/writing/sim-ready-lab/images/e5810r-spin-xray.webp',
    camAz: 24,
    camEl: 30,
    camDistScale: 2.18,
    xrayMats: ['epp_housing_white'],
  },
}

const FLEX_WELLS = [
  { slot: 'C2', well: 'D6', x: -0.0273, y: -0.0328, z: -0.145, op: 'Aspirate 150 µL' },
  { slot: 'B2', well: 'A1', x: -0.095, y: 0.045, z: -0.132, op: 'Dispense 150 µL' },
  { slot: 'A2', well: 'C4', x: -0.015, y: 0.095, z: -0.12, op: 'Mix Master Mix' },
  { slot: 'B3', well: 'H12', x: 0.088, y: 0.035, z: -0.155, op: 'Pick Up 200 µL Tips' },
]

function paintXprScreen(ctx: CanvasRenderingContext2D, s: SimState) {
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  ctx.fillStyle = s.xprUvloTripped ? '#050506' : '#111214'
  ctx.fillRect(0, 0, w, h)
  if (s.xprUvloTripped) return

  ctx.fillStyle = '#F4F2ED'
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('XPR205', 34, 46)

  const stable = !s.xprDoorsOpen
  ctx.fillStyle = stable ? '#4C8FE8' : '#C98128'
  ctx.beginPath()
  ctx.arc(w - 230, 41, 6, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = '#B9B6AE'
  ctx.textAlign = 'right'
  ctx.font = '400 16px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`${stable ? 'STABLE' : 'DRAFT'}   ${s.xprBusV.toFixed(1)} V`, w - 34, 46)

  ctx.fillStyle = 'rgba(244,242,237,0.1)'
  ctx.fillRect(34, 66, w - 68, 1)

  ctx.textAlign = 'right'
  ctx.fillStyle = '#F4F2ED'
  ctx.font = '300 116px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(s.xprDisplayedG.toFixed(5), w - 92, 268)
  ctx.fillStyle = '#7E7B73'
  ctx.font = '300 42px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText('g', w - 42, 268)

  ctx.fillStyle = 'rgba(244,242,237,0.1)'
  ctx.fillRect(34, 332, w - 68, 1)
  ctx.textAlign = 'left'
  ctx.fillStyle = '#9A9890'
  ctx.font = '400 16px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(`Tare ${s.xprTareG.toFixed(2)} g`, 34, 376)
  ctx.textAlign = 'right'
  ctx.fillText(`Shields ${s.xprDoorsOpen ? 'Open' : 'Closed'}`, w - 34, 376)
  ctx.textAlign = 'left'
}

function paintFlexScreen(ctx: CanvasRenderingContext2D, s: SimState) {
  const w = ctx.canvas.width
  const h = ctx.canvas.height
  ctx.fillStyle = '#111214'
  ctx.fillRect(0, 0, w, h)

  ctx.fillStyle = '#F4F2ED'
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText('FLEX', 34, 46)

  const fault = s.flexFaultLatched || s.flexDoorOpen
  ctx.fillStyle = fault ? '#D94A4A' : '#4C8FE8'
  ctx.beginPath()
  ctx.arc(w - 180, 41, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = fault ? '#EC8686' : '#B9B6AE'
  ctx.textAlign = 'right'
  ctx.fillText(fault ? 'FAULTED' : 'ACTIVE', w - 34, 46)

  ctx.fillStyle = 'rgba(244,242,237,0.1)'
  ctx.fillRect(34, 66, w - 68, 1)

  const cur = FLEX_WELLS[s.flexWellIndex % FLEX_WELLS.length]
  const slots = ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'C1', 'C2', 'C3', 'D1', 'D2', 'D3']
  const sw = 120
  const sh = 66
  slots.forEach((sl, idx) => {
    const r = Math.floor(idx / 3)
    const c = idx % 3
    const x = 34 + c * (sw + 10)
    const y = 98 + r * (sh + 10)
    const isCur = sl === cur.slot
    ctx.fillStyle = isCur
      ? fault
        ? 'rgba(217,74,74,0.22)'
        : 'rgba(76,143,232,0.2)'
      : 'rgba(244,242,237,0.03)'
    ctx.strokeStyle = isCur ? (fault ? '#D94A4A' : '#4C8FE8') : 'rgba(244,242,237,0.12)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.roundRect(x, y, sw, sh, 6)
    ctx.fill()
    ctx.stroke()
    ctx.textAlign = 'left'
    ctx.fillStyle = isCur ? '#F4F2ED' : '#7E7B73'
    ctx.font = '400 15px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(sl, x + 12, y + 26)
  })

  const rx = 468
  ctx.textAlign = 'left'
  ctx.fillStyle = fault ? '#EC8686' : '#7E7B73'
  ctx.font = '400 14px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(fault ? 'SAFETY INTERLOCK' : 'ACTIVE OPERATION', rx, 146)

  ctx.fillStyle = '#F4F2ED'
  ctx.font = '300 42px -apple-system, BlinkMacSystemFont, sans-serif'
  ctx.fillText(fault ? 'Motion Halted' : cur.op, rx, 202)

  ctx.fillStyle = '#9A9890'
  ctx.font = '400 17px ui-monospace, SFMono-Regular, Menlo, monospace'
  ctx.fillText(fault ? 'DOOR OPEN · 0.0 N' : `Slot ${cur.slot} · Well ${cur.well}`, rx, 242)
}

export function LabBench3D() {
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'

  const [device, setDevice] = useState<DeviceId>('xpr205')
  const [sim, setSim] = useState<SimState>(INITIAL_SIM)
  const [loadedDevice, setLoadedDevice] = useState<DeviceId | null>(null)
  const [webglError, setWebglError] = useState(false)
  const loading = loadedDevice !== device && !webglError

  const mountRef = useRef<HTMLDivElement | null>(null)
  const simRef = useRef<SimState>(sim)
  const deviceRef = useRef<DeviceId>(device)
  const isDarkRef = useRef<boolean>(isDark)
  const resetCamRef = useRef<(() => void) | null>(null)
  const themeSyncRef = useRef<((dark: boolean) => void) | null>(null)

  useEffect(() => {
    simRef.current = sim
  }, [sim])

  useEffect(() => {
    deviceRef.current = device
  }, [device])

  useEffect(() => {
    isDarkRef.current = isDark
    themeSyncRef.current?.(isDark)
  }, [isDark])

  const toggleXprDoors = useCallback(() => {
    setSim((prev) => (prev.xprUvloTripped ? prev : { ...prev, xprDoorsOpen: !prev.xprDoorsOpen }))
  }, [])

  const tareXpr = useCallback(() => {
    setSim((prev) => {
      if (prev.xprUvloTripped) return prev
      return { ...prev, xprTareG: prev.xprTareG > 0 ? 0 : 15.0 }
    })
  }, [])

  const toggleXprMains = useCallback(() => {
    setSim((prev) => ({ ...prev, xprMainsOn: !prev.xprMainsOn }))
  }, [])

  const toggleFlexDoor = useCallback(() => {
    setSim((prev) => {
      const nextOpen = !prev.flexDoorOpen
      if (nextOpen) {
        return { ...prev, flexDoorOpen: true, flexRunning: false, flexFaultLatched: true }
      }
      return { ...prev, flexDoorOpen: false }
    })
  }, [])

  const clearFlexFault = useCallback(() => {
    setSim((prev) =>
      prev.flexDoorOpen ? prev : { ...prev, flexFaultLatched: false, flexRunning: true }
    )
  }, [])

  const stepFlexWell = useCallback(() => {
    setSim((prev) => {
      if (prev.flexDoorOpen || prev.flexFaultLatched) return prev
      return { ...prev, flexWellIndex: (prev.flexWellIndex + 1) % FLEX_WELLS.length, flexRunning: true }
    })
  }, [])

  const toggleClarioCarrier = useCallback(() => {
    setSim((prev) => ({ ...prev, clarioEjected: !prev.clarioEjected }))
  }, [])

  const toggleClarioHood = useCallback(() => {
    setSim((prev) => ({ ...prev, clarioHoodOpen: !prev.clarioHoodOpen }))
  }, [])

  const triggerClarioRead = useCallback(() => {
    setSim((prev) => ({ ...prev, clarioEjected: false, clarioScanning: true }))
    window.setTimeout(() => {
      setSim((p) => ({ ...p, clarioScanning: false }))
    }, 2400)
  }, [])

  const toggle5810Spin = useCallback(() => {
    setSim((prev) => {
      const nextSpin = !prev.e5810Spinning
      return nextSpin
        ? { ...prev, e5810LidOpen: false, e5810Spinning: true }
        : { ...prev, e5810Spinning: false }
    })
  }, [])

  const toggle5810Lid = useCallback(() => {
    setSim((prev) => {
      if (prev.e5810Spinning || prev.e5810Rpm > 60) return prev
      return { ...prev, e5810LidOpen: !prev.e5810LidOpen }
    })
  }, [])

  // Firmware simulation loop (RC decay, airflow draft jitter, centrifuge RPM)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setSim((prev) => {
        let nextBus = prev.xprBusV
        if (prev.xprMainsOn) {
          nextBus = Math.min(24.0, prev.xprBusV + (24.0 - prev.xprBusV) * 0.35)
          if (24.0 - nextBus < 0.05) nextBus = 24.0
        } else {
          nextBus = prev.xprBusV * Math.exp(-0.08 / 0.16)
          if (nextBus < 0.05) nextBus = 0
        }
        const uvlo = nextBus < 20.5

        const jitter =
          !uvlo && prev.xprDoorsOpen
            ? Math.sin(performance.now() * 0.009) * 0.0018 + (Math.random() - 0.5) * 0.0022
            : 0
        const disp = 15.0 - prev.xprTareG + jitter

        let nextRpm = prev.e5810Rpm
        if (prev.e5810Spinning) {
          nextRpm = Math.min(4000, prev.e5810Rpm + (4000 - prev.e5810Rpm) * 0.12 + 45)
        } else {
          nextRpm = Math.max(0, prev.e5810Rpm * 0.86 - 30)
        }

        if (
          Math.abs(nextBus - prev.xprBusV) < 1e-4 &&
          uvlo === prev.xprUvloTripped &&
          Math.abs(disp - prev.xprDisplayedG) < 1e-6 &&
          Math.abs(nextRpm - prev.e5810Rpm) < 0.5
        ) {
          return prev
        }
        return {
          ...prev,
          xprBusV: nextBus,
          xprUvloTripped: uvlo,
          xprDisplayedG: disp,
          e5810Rpm: nextRpm,
        }
      })
    }, 80)
    return () => window.clearInterval(timer)
  }, [])

  // Three.js WebGL stage
  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        logarithmicDepthBuffer: true,
        powerPreference: 'high-performance',
      })
    } catch {
      queueMicrotask(() => setWebglError(true))
      return
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.04
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = envTex

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.02,
      20
    )

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.07
    controls.enablePan = false
    controls.minPolarAngle = 0.18
    controls.maxPolarAngle = Math.PI * 0.49

    const hemi = new THREE.HemisphereLight('#ffffff', '#d4d4d0', 0.55)
    scene.add(hemi)

    const keyLight = new THREE.DirectionalLight('#fffaf2', 1.75)
    keyLight.position.set(1.6, 2.2, 1.8)
    keyLight.castShadow = true
    keyLight.shadow.mapSize.set(1024, 1024)
    keyLight.shadow.bias = -0.0005
    keyLight.shadow.normalBias = 0.003
    scene.add(keyLight)

    const fillLight = new THREE.DirectionalLight('#dce8ff', 0.68)
    fillLight.position.set(-1.8, 1.2, 1.4)
    scene.add(fillLight)

    const rimLight = new THREE.DirectionalLight('#eef4ff', 0.95)
    rimLight.position.set(-0.6, 1.4, -2.0)
    scene.add(rimLight)

    const floorGeo = new THREE.CircleGeometry(2.6, 48)
    const floorMat = new THREE.ShadowMaterial({ opacity: 0.14 })
    const floor = new THREE.Mesh(floorGeo, floorMat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    scene.add(floor)

    const applyStageTheme = (dark: boolean) => {
      scene.background = new THREE.Color(dark ? '#111110' : '#f2f2f0')
      floorMat.opacity = dark ? 0.34 : 0.13
      hemi.groundColor.set(dark ? '#181816' : '#dcdcd8')
      hemi.intensity = dark ? 0.45 : 0.62
      renderer.toneMappingExposure = dark ? 1.04 : 0.98
    }
    applyStageTheme(document.documentElement.classList.contains('dark') || isDarkRef.current)
    themeSyncRef.current = applyStageTheme

    const mo = new MutationObserver(() => {
      applyStageTheme(document.documentElement.classList.contains('dark'))
    })
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const screenCanvas = document.createElement('canvas')
    screenCanvas.width = 800
    screenCanvas.height = 468
    const screenCtx = screenCanvas.getContext('2d')
    const screenTex = new THREE.CanvasTexture(screenCanvas)
    screenTex.colorSpace = THREE.SRGBColorSpace
    screenTex.flipY = false

    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath('/draco/')
    const loader = new GLTFLoader()
    loader.setDRACOLoader(dracoLoader)
    const meta = DEVICE_META[device]

    const linkMap = new Map<
      string,
      { obj: THREE.Object3D; restPos: THREE.Vector3; restRot: THREE.Euler }
    >()
    const matOriginals = new Map<
      THREE.MeshStandardMaterial,
      {
        transparent: boolean
        opacity: number
        depthWrite: boolean
        polygonOffset: boolean
        polygonOffsetFactor: number
        polygonOffsetUnits: number
        color: THREE.Color
      }
    >()
    const screenMats: THREE.MeshStandardMaterial[] = []
    const statusLedMats: THREE.MeshStandardMaterial[] = []
    const flexLedMats: THREE.MeshStandardMaterial[] = []
    const xrayTargetMats: THREE.MeshStandardMaterial[] = []
    const xrayTargetMeshes: THREE.Mesh[] = []

    const animState = {
      xprDoor: 0,
      flexDoor: 0,
      flexGx: 0,
      flexGy: 0,
      flexPz: 0,
      clarioEject: 0,
      clarioHood: 0,
      clarioScanPhase: 0,
      e5810Lid: 0,
      e5810Tray: 0,
      e5810Angle: 0,
      e5810Swing: 0,
    }

    let defaultCamPos = new THREE.Vector3(0.6, 0.45, 0.85)
    let defaultTarget = new THREE.Vector3(0, 0.16, 0)

    const fitView = (obj: THREE.Object3D) => {
      const box = new THREE.Box3().setFromObject(obj)
      const size = box.getSize(new THREE.Vector3())
      const center = box.getCenter(new THREE.Vector3())
      obj.position.y -= box.min.y
      center.y -= box.min.y

      const span = Math.max(size.x, size.y, size.z, 0.25)
      const dist = span * meta.camDistScale
      const az = THREE.MathUtils.degToRad(meta.camAz)
      const el = THREE.MathUtils.degToRad(meta.camEl)

      camera.near = Math.max(0.01, span * 0.04)
      camera.far = span * 14
      camera.updateProjectionMatrix()

      defaultTarget = new THREE.Vector3(center.x, center.y * 0.98, center.z)
      defaultCamPos = new THREE.Vector3(
        defaultTarget.x + Math.sin(az) * Math.cos(el) * dist,
        defaultTarget.y + Math.sin(el) * dist,
        defaultTarget.z + Math.cos(az) * Math.cos(el) * dist
      )
      camera.position.copy(defaultCamPos)
      controls.target.copy(defaultTarget)
      controls.minDistance = span * 0.72
      controls.maxDistance = span * 3.4
      controls.update()
    }

    resetCamRef.current = () => {
      camera.position.copy(defaultCamPos)
      controls.target.copy(defaultTarget)
      controls.update()
    }

    let disposed = false
    let appliedXray: boolean | null = null

    loader.load(
      meta.glb,
      (gltf) => {
        if (disposed) return
        const rootGroup = gltf.scene
        scene.add(rootGroup)

        rootGroup.traverse((child) => {
          if (child.name.startsWith('Link_')) {
            const key = child.name.slice(5)
            linkMap.set(key, {
              obj: child,
              restPos: child.position.clone(),
              restRot: child.rotation.clone(),
            })
          }
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh
            mesh.castShadow = true
            mesh.receiveShadow = true
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
            mats.forEach((m) => {
              if (!m || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return
              const sm = m as THREE.MeshStandardMaterial
              const mlow = sm.name.toLowerCase()

              // Enforce FrontSide on closed watertight B-Rep solids to eliminate back-face z-fighting
              sm.side = THREE.FrontSide

              if (
                mlow.includes('glass') ||
                mlow.includes('acrylic') ||
                mlow.includes('clear_plate') ||
                mlow.includes('plate_clear')
              ) {
                sm.transparent = true
                sm.opacity = mlow.includes('smoked') ? 0.24 : mlow.includes('plate') ? 0.42 : 0.16
                sm.roughness = 0.06
                sm.metalness = 0.05
                sm.depthWrite = false
                mesh.castShadow = false
                mesh.renderOrder = 12
              }

              // Clean depth hierarchy for surface decals and trims so flush CAD contacts never z-fight
              if (
                mlow.includes('decal') ||
                mlow.includes('brand') ||
                mlow.includes('badge') ||
                mlow.includes('label') ||
                mlow.includes('wordmark') ||
                mlow.includes('nameplate') ||
                mlow.includes('rear_io') ||
                mlow === 'screen_ui'
              ) {
                sm.polygonOffset = true
                sm.polygonOffsetFactor = -2
                sm.polygonOffsetUnits = -2
              } else if (
                mlow.includes('rubber') ||
                mlow.includes('seam') ||
                mlow.includes('chrome') ||
                mlow.includes('purple') ||
                mlow.includes('led')
              ) {
                sm.polygonOffset = true
                sm.polygonOffsetFactor = -1
                sm.polygonOffsetUnits = -1
              }

              if (!matOriginals.has(sm)) {
                matOriginals.set(sm, {
                  transparent: sm.transparent,
                  opacity: sm.opacity,
                  depthWrite: sm.depthWrite,
                  polygonOffset: sm.polygonOffset,
                  polygonOffsetFactor: sm.polygonOffsetFactor,
                  polygonOffsetUnits: sm.polygonOffsetUnits,
                  color: sm.color.clone(),
                })
              }

              if (mlow === 'screen_ui') {
                sm.map = null
                sm.color.set('#050506')
                sm.emissive.set('#ffffff')
                sm.emissiveMap = screenTex
                sm.emissiveIntensity = 1.05
                sm.roughness = 0.12
                sm.needsUpdate = true
                screenMats.push(sm)
              }
              if (mlow === 'statuslight_green') statusLedMats.push(sm)
              if (mlow === 'cyan_led_bar') flexLedMats.push(sm)
              if (meta.xrayMats.some((xm) => mlow === xm || mlow.startsWith(xm))) {
                if (!xrayTargetMats.includes(sm)) xrayTargetMats.push(sm)
                xrayTargetMeshes.push(mesh)
              }
            })
          }
        })

        fitView(rootGroup)
        appliedXray = null
        setLoadedDevice(device)
      },
      undefined,
      () => {
        if (!disposed) {
          setWebglError(true)
        }
      }
    )

    const ro = new ResizeObserver(() => {
      if (!container || disposed) return
      const w = container.clientWidth
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    })
    ro.observe(container)

    let rafId = 0
    let lastTime = performance.now()
    let lastScreenPaint = 0

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick)
      const dt = Math.min(0.05, (now - lastTime) / 1000)
      lastTime = now
      const s = simRef.current
      const dev = deviceRef.current

      if (screenCtx && now - lastScreenPaint > 85) {
        lastScreenPaint = now
        if (dev === 'xpr205') {
          paintXprScreen(screenCtx, s)
          screenTex.needsUpdate = true
        } else if (dev === 'flex') {
          paintFlexScreen(screenCtx, s)
          screenTex.needsUpdate = true
        }
      }

      if (xrayTargetMats.length > 0 && s.xray !== appliedXray) {
        appliedXray = s.xray
        xrayTargetMats.forEach((sm) => {
          const orig = matOriginals.get(sm)
          if (!orig) return
          if (s.xray) {
            sm.transparent = true
            sm.opacity = 0.14
            sm.depthWrite = false
            sm.side = THREE.FrontSide
            sm.polygonOffset = true
            sm.polygonOffsetFactor = 4
            sm.polygonOffsetUnits = 4
            sm.color.set('#4c7cc2')
          } else {
            sm.transparent = orig.transparent
            sm.opacity = orig.opacity
            sm.depthWrite = orig.depthWrite
            sm.polygonOffset = orig.polygonOffset
            sm.polygonOffsetFactor = orig.polygonOffsetFactor
            sm.polygonOffsetUnits = orig.polygonOffsetUnits
            sm.color.copy(orig.color)
          }
          sm.needsUpdate = true
        })
        xrayTargetMeshes.forEach((mesh) => {
          mesh.renderOrder = s.xray ? 20 : 0
          mesh.castShadow = !s.xray
        })
      }

      const lerpRate = Math.min(1, dt * 6.5)

      if (dev === 'xpr205') {
        const targetDoor = s.xprUvloTripped ? animState.xprDoor : s.xprDoorsOpen ? 1 : 0
        animState.xprDoor += (targetDoor - animState.xprDoor) * lerpRate

        const ld = linkMap.get('left_draft_door')
        const rd = linkMap.get('right_draft_door')
        const td = linkMap.get('top_draft_door')
        if (ld) ld.obj.position.z = ld.restPos.z - animState.xprDoor * 0.145
        if (rd) rd.obj.position.z = rd.restPos.z - animState.xprDoor * 0.145
        if (td) td.obj.position.z = td.restPos.z - animState.xprDoor * 0.105

        screenMats.forEach((m) => {
          m.emissiveIntensity = s.xprUvloTripped ? 0 : 1.05
        })
        statusLedMats.forEach((m) => {
          if (s.xprUvloTripped) {
            m.emissiveIntensity = 0
            m.color.set('#141414')
          } else if (s.xprDoorsOpen) {
            m.emissive.set('#d9841e')
            m.color.set('#d9841e')
            m.emissiveIntensity = 1.6
          } else {
            m.emissive.set('#28d468')
            m.color.set('#28d468')
            m.emissiveIntensity = 1.6
          }
        })
      } else if (dev === 'flex') {
        const targetDoor = s.flexDoorOpen ? 1 : 0
        animState.flexDoor += (targetDoor - animState.flexDoor) * lerpRate
        const fd = linkMap.get('front_door')
        if (fd) fd.obj.rotation.x = fd.restRot.x - animState.flexDoor * THREE.MathUtils.degToRad(68)

        const w = FLEX_WELLS[s.flexWellIndex % FLEX_WELLS.length]
        const frozen = s.flexDoorOpen || s.flexFaultLatched || !s.flexRunning
        if (!frozen) {
          animState.flexGx += (w.x - animState.flexGx) * lerpRate
          animState.flexGy += (w.y - animState.flexGy) * lerpRate
          const bob = Math.sin(now * 0.004) * 0.014
          animState.flexPz += (w.z + bob - animState.flexPz) * lerpRate
        }
        const gy = linkMap.get('gantry_y')
        const gx = linkMap.get('gantry_x')
        const pz = linkMap.get('pipette_z')
        if (gy) gy.obj.position.z = gy.restPos.z - animState.flexGy
        if (gx) gx.obj.position.x = gx.restPos.x + animState.flexGx
        if (pz) pz.obj.position.y = pz.restPos.y + animState.flexPz

        const fault = s.flexDoorOpen || s.flexFaultLatched
        flexLedMats.forEach((m) => {
          m.emissive.set(fault ? '#e02424' : '#00aeff')
          m.color.set(fault ? '#e02424' : '#00aeff')
          m.emissiveIntensity = fault ? 2.1 : 1.5
        })
      } else if (dev === 'clariostar') {
        animState.clarioEject += ((s.clarioEjected ? 1 : 0) - animState.clarioEject) * lerpRate
        animState.clarioHood += ((s.clarioHoodOpen ? 1 : 0) - animState.clarioHood) * lerpRate
        if (s.clarioScanning) animState.clarioScanPhase += dt * 4.5

        const door = linkMap.get('plate_door_link')
        const cy = linkMap.get('carrier_y_link')
        const lid = linkMap.get('top_lid_link')
        const ex = linkMap.get('lvf_ex_slide_link')
        const em = linkMap.get('lvf_em_slide_link')
        const injA = linkMap.get('injector_a_plunger_link')

        if (door) {
          const openFrac = Math.min(1, animState.clarioEject * 2.4)
          door.obj.rotation.x = door.restRot.x - openFrac * THREE.MathUtils.degToRad(85)
        }
        if (cy) cy.obj.position.z = cy.restPos.z + animState.clarioEject * 0.215
        if (lid) lid.obj.rotation.x = lid.restRot.x - animState.clarioHood * THREE.MathUtils.degToRad(56)
        if (ex) ex.obj.position.x = ex.restPos.x + Math.sin(animState.clarioScanPhase) * 0.025
        if (em) em.obj.position.x = em.restPos.x - Math.sin(animState.clarioScanPhase) * 0.025
        if (injA) injA.obj.position.y = injA.restPos.y - (s.clarioScanning ? 0.022 : 0)
      } else if (dev === 'e5810r') {
        animState.e5810Lid += ((s.e5810LidOpen ? 1 : 0) - animState.e5810Lid) * lerpRate
        animState.e5810Tray += ((s.e5810LidOpen ? 1 : 0) - animState.e5810Tray) * lerpRate

        const omegaVis = (s.e5810Rpm / 4000) * 14.0
        animState.e5810Angle += omegaVis * dt

        const omegaReal = (s.e5810Rpm * 2 * Math.PI) / 60
        const targetSwing = Math.min(
          THREE.MathUtils.degToRad(84),
          Math.atan((omegaReal * omegaReal * 0.118) / 9.81)
        )
        animState.e5810Swing += (targetSwing - animState.e5810Swing) * Math.min(1, dt * 5)

        const lid = linkMap.get('top_lid')
        const tray = linkMap.get('condensate_tray')
        const rotor = linkMap.get('rotor_cross')
        const b1 = linkMap.get('bucket_1')
        const b2 = linkMap.get('bucket_2')
        const b3 = linkMap.get('bucket_3')
        const b4 = linkMap.get('bucket_4')

        if (lid) lid.obj.rotation.x = lid.restRot.x - animState.e5810Lid * THREE.MathUtils.degToRad(76)
        if (tray) tray.obj.position.z = tray.restPos.z + animState.e5810Tray * 0.115
        if (rotor) rotor.obj.rotation.y = animState.e5810Angle
        if (b1) b1.obj.rotation.z = animState.e5810Swing
        if (b2) b2.obj.rotation.x = animState.e5810Swing
        if (b3) b3.obj.rotation.z = -animState.e5810Swing
        if (b4) b4.obj.rotation.x = -animState.e5810Swing
      }

      controls.update()
      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(tick)

    return () => {
      disposed = true
      themeSyncRef.current = null
      mo.disconnect()
      cancelAnimationFrame(rafId)
      ro.disconnect()
      controls.dispose()
      dracoLoader.dispose()
      envTex.dispose()
      pmrem.dispose()
      screenTex.dispose()
      floorGeo.dispose()
      floorMat.dispose()
      renderer.dispose()
    }
  }, [device])

  const meta = DEVICE_META[device]

  return (
    <div className="not-prose my-12 space-y-3">
      {/* Instrument selector */}
      <div className="inline-flex flex-wrap gap-1 rounded-lg bg-foreground/[0.06] p-1">
        {(Object.keys(DEVICE_META) as DeviceId[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setDevice(id)}
            className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
              device === id
                ? 'bg-background text-heading shadow-xs'
                : 'text-muted-foreground hover:text-heading'
            }`}
          >
            {DEVICE_META[id].label}
          </button>
        ))}
      </div>

      {/* Full-width live 3D studio stage with top-right X-Ray icon control */}
      <div
        onDoubleClick={() => resetCamRef.current?.()}
        className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted"
      >
        {webglError ? (
          <img
            src={meta.fallbackImg}
            alt={meta.name}
            className="h-full w-full object-contain"
          />
        ) : (
          <div
            ref={mountRef}
            className={`h-full w-full cursor-grab transition-opacity duration-300 active:cursor-grabbing ${
              loading ? 'opacity-0' : 'opacity-100'
            }`}
          />
        )}

        <button
          type="button"
          onClick={() => setSim((p) => ({ ...p, xray: !p.xray }))}
          aria-pressed={sim.xray}
          aria-label="Toggle X-Ray view"
          title="X-Ray view"
          className={`absolute top-3 right-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg backdrop-blur-md transition-colors ${
            sim.xray
              ? 'bg-primary text-primary-foreground shadow-xs'
              : 'bg-background/75 text-muted-foreground hover:bg-background hover:text-heading'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            width="17"
            height="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 3 3.5 7.5 12 12l8.5-4.5L12 3Z" />
            <path d="M3.5 12.5 12 17l8.5-4.5" />
            <path d="M3.5 16.5 12 21l8.5-4.5" />
          </svg>
        </button>
      </div>

      {/* Minimal action buttons only */}
      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {device === 'xpr205' && (
          <>
            <ControlButton active={sim.xprDoorsOpen} onClick={toggleXprDoors}>
              {sim.xprDoorsOpen ? 'Close doors' : 'Open doors'}
            </ControlButton>
            <ControlButton active={sim.xprTareG > 0} onClick={tareXpr}>
              {sim.xprTareG > 0 ? 'Clear tare' : 'Tare'}
            </ControlButton>
            <ControlButton danger={!sim.xprMainsOn} onClick={toggleXprMains}>
              {sim.xprMainsOn ? 'Cut mains' : 'Restore mains'}
            </ControlButton>
          </>
        )}

        {device === 'flex' && (
          <>
            <ControlButton danger={sim.flexDoorOpen} onClick={toggleFlexDoor}>
              {sim.flexDoorOpen ? 'Close door' : 'Open door'}
            </ControlButton>
            <ControlButton onClick={stepFlexWell}>Move pipette</ControlButton>
            {sim.flexFaultLatched && !sim.flexDoorOpen && (
              <ControlButton active onClick={clearFlexFault}>
                Clear fault
              </ControlButton>
            )}
          </>
        )}

        {device === 'clariostar' && (
          <>
            <ControlButton active={sim.clarioEjected} onClick={toggleClarioCarrier}>
              {sim.clarioEjected ? 'Retract carrier' : 'Eject carrier'}
            </ControlButton>
            <ControlButton active={sim.clarioHoodOpen} onClick={toggleClarioHood}>
              {sim.clarioHoodOpen ? 'Close hood' : 'Open hood'}
            </ControlButton>
            <ControlButton active={sim.clarioScanning} onClick={triggerClarioRead}>
              Scan
            </ControlButton>
          </>
        )}

        {device === 'e5810r' && (
          <>
            <ControlButton active={sim.e5810Spinning} onClick={toggle5810Spin}>
              {sim.e5810Spinning ? 'Brake rotor' : 'Spin 4,000 rpm'}
            </ControlButton>
            <ControlButton active={sim.e5810LidOpen} onClick={toggle5810Lid}>
              {sim.e5810LidOpen ? 'Close lid' : 'Open lid'}
            </ControlButton>
          </>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Articulated OpenCASCADE B-Rep models running live in WebGL. Orbit directly, actuate doors
        and rotors, or toggle X-Ray to inspect internal assemblies.
      </p>
    </div>
  )
}

function ControlButton({
  children,
  onClick,
  active,
  danger,
}: {
  children: React.ReactNode
  onClick: () => void
  active?: boolean
  danger?: boolean
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`cursor-pointer rounded-md px-3 py-1.5 text-sm transition-colors ${
        danger
          ? 'bg-red-500/15 text-red-500 hover:bg-red-500/22'
          : active
            ? 'bg-primary text-primary-foreground'
            : 'bg-foreground/[0.06] text-heading hover:bg-foreground/[0.11]'
      }`}
    >
      {children}
    </button>
  )
}
