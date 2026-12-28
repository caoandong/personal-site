import {
  DirectionalLight,
  Group,
  MathUtils,
  Matrix4,
  NeutralToneMapping,
  type Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three'
import { studio } from './studio'

export type Triple = readonly [number, number, number]

/** which way the tool is turned, the point in the middle of the picture, and half the width and height that must fit */
export interface View {
  readonly turn: Quaternion
  readonly centre: Vector3
  readonly across: number
  readonly tall: number
}

const FIELD = 22
/** how far the camera is away, measured by half the size of what it sees. Nearly the same in every window, see draw */
const FAR = 6.4

/** Looks from the direction `from` with `up` at the top, so close that all points (x, y, z, x, ...) just fit: what is nearer looks larger and needs more room. room > 1 leaves space.
 *  `beside`: other points that must stay inside to the left and right, but may leave the picture above and below */
export const view = (
  from: Triple,
  up: Triple,
  points: readonly number[],
  room = 1,
  beside: readonly number[] = []
): View => {
  const z = new Vector3(...from).normalize()
  const x = new Vector3(...up).cross(z).normalize()
  const y = z.clone().cross(x)
  /** along x, y and z of the picture */
  const seen = (list: readonly number[]): number[] =>
    list.map((_, i) => {
      const [a, b, c] = [0, 1, 2].map((k) => list[i - (i % 3) + k])
      const axis = [x, y, z][i % 3]
      return a * axis.x + b * axis.y + c * axis.z
    })
  const all = seen(points)
  const wide = seen(beside)
  /** smallest and largest value on one axis. shrink: how much larger something near looks, by its depth */
  const range = (
    list: readonly number[],
    axis: 0 | 1 | 2,
    middle = 0,
    far = Infinity,
    depth = 0
  ): readonly [number, number] => {
    let [low, high] = [Infinity, -Infinity]
    for (let i = 0; i < list.length; i += 3) {
      const near = Math.max(0.1, 1 - (list[i + 2] - depth) / far)
      const v = (list[i + axis] - middle) / near
      low = Math.min(low, v)
      high = Math.max(high, v)
    }
    return [low, high]
  }
  const half = ([low, high]: readonly [number, number]): number =>
    (high - low) / 2
  const mean = ([low, high]: readonly [number, number]): number =>
    (high + low) / 2
  const depth = mean(range(all, 2))
  let [across, tall] = [half(range(all, 0)), half(range(all, 1))]
  let [right, up_] = [mean(range(all, 0)), mean(range(all, 1))]
  for (let i = 0; i < 10; i++) {
    const far = FAR * Math.max(across, tall)
    const flat = range(all, 0, right, far, depth)
    const more = range(wide, 0, right, far, depth)
    const sides = [
      Math.min(flat[0], more[0]),
      Math.max(flat[1], more[1]),
    ] as const
    const ends = range(all, 1, up_, far, depth)
    right += mean(sides)
    up_ += mean(ends)
    across = half(sides)
    tall = half(ends)
  }
  return {
    turn: new Quaternion()
      .setFromRotationMatrix(new Matrix4().makeBasis(x, y, z))
      .invert(),
    centre: new Vector3()
      .addScaledVector(x, right)
      .addScaledVector(y, up_)
      .addScaledVector(z, depth),
    across: across * room,
    tall: tall * room,
  }
}

const grow = (a: number, b: number, amount: number): number =>
  Math.exp(MathUtils.lerp(Math.log(a), Math.log(b), amount))

export const between = (a: View, b: View, amount: number): View => ({
  turn: a.turn.clone().slerp(b.turn, amount),
  centre: a.centre.clone().lerp(b.centre, amount),
  across: grow(a.across, b.across, amount),
  tall: grow(a.tall, b.tall, amount),
})

export interface Area {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

export interface Stage {
  readonly holder: Group
  readonly look: (view: View) => void
  /** turn given by the person's hand fades out as the page moves on */
  readonly relax: (amount: number) => void
  /** the part of the canvas that the picture may fill, as shares of its width and height */
  readonly frame: (area: Area) => void
  readonly resize: () => void
  readonly draw: () => void
  /** the graphics card learns how to draw something before it is seen for the first time */
  readonly prepare: (part: Object3D) => void
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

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
  key.shadow.normalBias = 0.35
  key.shadow.bias = -0.0004
  scene.add(key, key.target)

  const holder = new Group()
  const turned = new Group()
  turned.add(holder)
  scene.add(turned)

  const hand = { yaw: 0, pitch: 0 }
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
    camera.near = Math.max(2, far - size * 5)
    camera.far = far + size * 6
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
    holder.position.copy(aim.centre).negate()

    const reach = Math.max(size * 1.35, 90)
    key.position
      .set(-0.55, 1, 0.9)
      .normalize()
      .multiplyScalar(reach * 2)
    Object.assign(key.shadow.camera, {
      left: -reach,
      right: reach,
      top: reach,
      bottom: -reach,
      near: reach * 0.4,
      far: reach * 4,
    })
    key.shadow.camera.updateProjectionMatrix()
    renderer.render(scene, camera)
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
    holder,
    look: (next) => {
      aim = next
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
    prepare: (part) => {
      renderer.compile(part, camera, scene)
    },
    night: (on) => {
      scene.environmentIntensity = on ? 0.56 : 0.62
      key.intensity = on ? 1.25 : 1.55
    },
    stop: () => {
      over.abort()
      scene.environment?.dispose()
      renderer.dispose()
      // browsers allow only a few 3D pictures at a time, this one must not wait for the clean-up
      renderer.forceContextLoss()
      canvas.remove()
    },
  }
}
