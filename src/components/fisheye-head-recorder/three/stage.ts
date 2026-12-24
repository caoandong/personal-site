import {
  CustomBlending,
  DirectionalLight,
  Group,
  HalfFloatType,
  MathUtils,
  Matrix4,
  Mesh,
  NeutralToneMapping,
  type Object3D,
  OneFactor,
  OneMinusSrcAlphaFactor,
  OrthographicCamera,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three'
import { studio } from './studio'

export type Triple = readonly [number, number, number]

/** which way the device is turned, the point in the middle of the picture, and half the width and height that must fit */
export interface View {
  readonly turn: Quaternion
  readonly centre: Vector3
  readonly across: number
  readonly tall: number
}

const FIELD = 22

/** The view turned this way, so close that all points (x, y, z, x, ...) just fit. room > 1 leaves space */
export const fit = (
  turn: Quaternion,
  points: readonly number[],
  room = 1
): View => {
  const back = turn.clone().invert()
  const [x, y, z] = [
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
    new Vector3(0, 0, 1),
  ].map((axis) => axis.applyQuaternion(back)) as [Vector3, Vector3, Vector3]
  const [across, tall, deep] = [x, y, z].map((axis) => {
    let low = Infinity
    let high = -Infinity
    for (let i = 0; i < points.length; i += 3) {
      const at =
        (points[i] ?? 0) * axis.x +
        (points[i + 1] ?? 0) * axis.y +
        (points[i + 2] ?? 0) * axis.z
      low = Math.min(low, at)
      high = Math.max(high, at)
    }
    return { middle: (low + high) / 2, half: (high - low) / 2 }
  }) as [Span, Span, Span]
  return {
    turn,
    centre: new Vector3()
      .addScaledVector(x, across.middle)
      .addScaledVector(y, tall.middle)
      .addScaledVector(z, deep.middle),
    across: across.half * room,
    tall: tall.half * room,
  }
}
/** looks from the direction `from` with `up` at the top */
export const view = (
  from: Triple,
  up: Triple,
  points: readonly number[],
  room = 1
): View => {
  const z = new Vector3(...from).normalize()
  const x = new Vector3(...up).cross(z).normalize()
  const y = z.clone().cross(x)
  return fit(
    new Quaternion()
      .setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
      .invert(),
    points,
    room
  )
}
interface Span {
  readonly middle: number
  readonly half: number
}

const grow = (a: number, b: number, amount: number): number =>
  Math.exp(MathUtils.lerp(Math.log(a), Math.log(b), amount))

export const between = (a: View, b: View, amount: number): View => ({
  turn: a.turn.clone().slerp(b.turn, amount),
  centre: a.centre.clone().lerp(b.centre, amount),
  across: grow(a.across, b.across, amount),
  tall: grow(a.tall, b.tall, amount),
})

/** the same view of something that has been moved by `place` */
export const carried = (a: View, place: Matrix4): View => ({
  ...a,
  turn: a.turn
    .clone()
    .multiply(new Quaternion().setFromRotationMatrix(place).invert()),
  centre: a.centre.clone().applyMatrix4(place),
})

export interface Area {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

/** a piece of the canvas in page pixels, from its upper left corner */
export interface Box {
  readonly x: number
  readonly y: number
  readonly wide: number
  readonly high: number
}

export interface Stage {
  readonly renderer: WebGLRenderer
  readonly holder: Group
  readonly look: (view: View) => void
  /** how solid the picture is, and how solid `guest` is in it. Both fade as one flat picture, so nothing shows through */
  readonly fade: (all: number, guest?: Object3D, share?: number) => void
  /** draws on top of the picture. Gets the room the picture may fill */
  readonly after: (paint: ((room: Box, high: number) => void) | null) => void
  /** turn given by the person's hand fades out as the page moves on */
  readonly relax: (amount: number) => void
  /** the part of the canvas that the picture may fill, as shares of its width and height */
  readonly frame: (area: Area) => void
  readonly resize: () => void
  readonly draw: () => void
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

const SOLID = 0.996
const GONE = 0.004

/** lays a finished picture over the canvas, `share` of it */
const makeOverlay = (): {
  readonly lay: (
    renderer: WebGLRenderer,
    from: WebGLRenderTarget,
    share: number
  ) => void
  readonly stop: () => void
} => {
  const uniforms = { map: { value: from0 }, share: { value: 1 } }
  const material = new ShaderMaterial({
    uniforms,
    vertexShader:
      'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      varying vec2 at; uniform sampler2D map; uniform float share;
      void main() {
        vec4 seen = texture2D(map, at);
        gl_FragColor = vec4(seen.rgb / max(seen.a, 1e-4), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor *= seen.a * share;
      }`,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  })
  const sheet = new Mesh(new PlaneGeometry(2, 2), material)
  sheet.frustumCulled = false
  const scene = new Scene()
  scene.add(sheet)
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1)
  return {
    lay: (renderer, from, share) => {
      uniforms.map.value = from.texture
      uniforms.share.value = share
      renderer.render(scene, camera)
    },
    stop: () => {
      sheet.geometry.dispose()
      material.dispose()
    },
  }
}
const from0 = null as unknown as WebGLRenderTarget['texture']

/** adds a canvas to `place`, and takes it away again when it stops */
export const makeStage = (place: HTMLElement, wake: () => void): Stage => {
  const canvas = document.createElement('canvas')
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.toneMapping = NeutralToneMapping
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = PCFShadowMap

  const scene = new Scene()
  const blur = new PMREMGenerator(renderer)
  scene.environment = blur.fromScene(studio(), 0.03).texture
  scene.environmentIntensity = 0.62
  blur.dispose()

  const camera = new PerspectiveCamera(FIELD, 1, 50, 4000)
  const key = new DirectionalLight(0xffffff, 1.55)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.radius = 5
  key.shadow.bias = -0.0004
  scene.add(key, key.target)

  const holder = new Group()
  const turned = new Group()
  turned.add(holder)
  scene.add(turned)

  const overlay = makeOverlay()
  const sheet = new WebGLRenderTarget(1, 1, {
    type: HalfFloatType,
    samples: 4,
  })
  const hand = { yaw: 0, pitch: 0 }
  let solid = { all: 1, share: 1, guest: undefined as Object3D | undefined }
  let paint: ((room: Box, high: number) => void) | null = null
  let area: Area = { left: 0, right: 1, top: 0, bottom: 1 }
  let aim: View | undefined
  let wide = 0
  let high = 0

  const resize = (): void => {
    const { clientWidth, clientHeight } = canvas
    if (!clientWidth || !clientHeight) return
    const ratio = Math.min(
      devicePixelRatio,
      2,
      Math.sqrt(5.5e6 / (clientWidth * clientHeight))
    )
    if (
      clientWidth === wide &&
      clientHeight === high &&
      renderer.getPixelRatio() === ratio
    )
      return
    wide = clientWidth
    high = clientHeight
    renderer.setPixelRatio(ratio)
    renderer.setSize(wide, high, false)
    wake()
  }

  const onSheet = (share: number): void => {
    sheet.setSize(renderer.domElement.width, renderer.domElement.height)
    renderer.setRenderTarget(sheet)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.autoClear = false
    overlay.lay(renderer, sheet, share)
    renderer.autoClear = true
  }

  const drawScene = (): void => {
    const { all, guest, share } = solid
    if (guest) guest.visible = share > GONE
    if (all <= GONE) {
      renderer.clear()
    } else if (all < SOLID) {
      renderer.clear()
      onSheet(all)
    } else if (guest && share > GONE && share < SOLID) {
      guest.visible = false
      renderer.render(scene, camera)
      guest.visible = true
      onSheet(share)
    } else renderer.render(scene, camera)
  }

  const draw = (): void => {
    if (!aim || !wide || !high) return
    camera.aspect = wide / high
    const scale = Math.min(
      ((area.right - area.left) * wide) / (2 * aim.across),
      ((area.bottom - area.top) * high) / (2 * aim.tall)
    )
    const far = high / (2 * scale * Math.tan(MathUtils.degToRad(FIELD / 2)))
    const size = Math.hypot(aim.across, aim.tall)
    camera.position.set(0, 0, far)
    camera.near = Math.max(far * 0.05, far - size * 5)
    camera.far = far + size * 8
    camera.setViewOffset(
      wide,
      high,
      wide * (0.5 - (area.left + area.right) / 2),
      high * (0.5 - (area.top + area.bottom) / 2),
      wide,
      high
    )

    // turntable: sideways about the picture's own upright, up and down about the screen
    turned.quaternion
      .setFromAxisAngle(new Vector3(1, 0, 0), hand.pitch)
      .multiply(
        new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), hand.yaw)
      )
      .multiply(aim.turn)
    turned.position.copy(aim.centre).negate().applyQuaternion(turned.quaternion)

    const reach = Math.max(size * 1.35, 60)
    key.position
      .set(-0.55, 1, 0.9)
      .normalize()
      .multiplyScalar(reach * 2)
    key.shadow.normalBias = reach / 600
    Object.assign(key.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: reach * 0.4,
      far: reach * 4,
    })
    key.shadow.camera.updateProjectionMatrix()
    drawScene()
    if (!paint) return
    renderer.autoClear = false
    paint(
      {
        x: area.left * wide,
        y: area.top * high,
        wide: (area.right - area.left) * wide,
        high: (area.bottom - area.top) * high,
      },
      high
    )
    renderer.setViewport(0, 0, wide, high)
    renderer.autoClear = true
  }

  const over = new AbortController()
  const { signal } = over
  let held: { id: number; x: number; y: number } | undefined
  canvas.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0) return
      held = { id: event.pointerId, x: event.clientX, y: event.clientY }
      canvas.setPointerCapture(event.pointerId)
      canvas.style.cursor = 'grabbing'
    },
    { signal }
  )
  canvas.addEventListener(
    'pointermove',
    (event) => {
      if (held?.id !== event.pointerId) return
      hand.yaw += (event.clientX - held.x) * 0.007
      if (event.pointerType !== 'touch')
        hand.pitch = MathUtils.clamp(
          hand.pitch + (event.clientY - held.y) * 0.007,
          -1.4,
          1.4
        )
      held = { id: event.pointerId, x: event.clientX, y: event.clientY }
      wake()
    },
    { signal }
  )
  const release = (event: PointerEvent): void => {
    if (held?.id !== event.pointerId) return
    held = undefined
    canvas.style.cursor = ''
  }
  canvas.addEventListener('pointerup', release, { signal })
  canvas.addEventListener('pointercancel', release, { signal })

  place.append(canvas)
  resize()

  return {
    renderer,
    holder,
    look: (next) => {
      aim = next
    },
    fade: (all, guest, share = 1) => {
      solid = { all, guest, share }
    },
    after: (next) => {
      paint = next
    },
    relax: (amount) => {
      if (held) return
      hand.yaw =
        MathUtils.euclideanModulo(hand.yaw + Math.PI, 2 * Math.PI) - Math.PI
      hand.yaw *= 1 - amount
      hand.pitch *= 1 - amount
    },
    frame: (next) => {
      area = next
    },
    resize,
    draw,
    night: (on) => {
      scene.environmentIntensity = on ? 0.56 : 0.62
      key.intensity = on ? 1.25 : 1.55
    },
    stop: () => {
      over.abort()
      scene.environment?.dispose()
      sheet.dispose()
      overlay.stop()
      renderer.dispose()
      // browsers allow only a few 3D pictures at a time, this one must not wait for the clean-up
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
