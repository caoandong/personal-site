import {
  AnimationMixer,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
  type Object3D,
  PMREMGenerator,
  Scene,
  SkinnedMesh,
  type WebGLRenderer,
} from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import rig from '../data/rig.json'
import { makeEyes } from './fisheye'
import { makePage, paint, setNight, type Own } from './paint'
import type { Box, Triple } from './stage'

/** A person who works at a bench with the device on the head: 16 seconds that repeat. Seen from outside, and through the four lenses. */
export interface Lab {
  /** the person, the bench and the things on it, in millimetres */
  readonly outside: Group
  /** goes to this second of the work. Returns where the device is, in millimetres */
  readonly at: (seconds: number) => Matrix4
  /** draws what the lenses see now. Lens i goes into box i, `share(i)` of it. `high`: height of the canvas */
  readonly pictures: (
    boxes: readonly Box[],
    share: (i: number) => number,
    high: number
  ) => void
  readonly night: (on: boolean) => void
  readonly stop: () => void
}

/** the four lenses from the wearer's left to the right */
const ORDER = ['left side', 'left front', 'right front', 'right side'] as const
/** lens pictures per second that a slow computer cannot keep up with are left out, one lens after the other */
const SLOW = 1000 / 40

type Surface = MeshStandardMaterial | MeshBasicMaterial

const ownerOf = (item: Object3D): string => {
  const known = /^(room|bench|bottle|pipette|button|person)$/
  let at: Object3D | null = item
  while (at && !known.test(at.name)) at = at.parent
  return at?.name ?? ''
}

const meshesOf = (root: Object3D): readonly Mesh[] => {
  const found: Mesh[] = []
  root.traverse((item) => {
    if (item instanceof Mesh) found.push(item)
  })
  return found
}

const makeRoom = (renderer: WebGLRenderer): Scene => {
  const { sun, sky, room, back } = rig.light
  const scene = new Scene()
  const blur = new PMREMGenerator(renderer)
  scene.background = new Color(...(back as unknown as Triple))
  scene.environment = blur.fromScene(new RoomEnvironment(), 0.035).texture
  scene.environmentIntensity = room
  blur.dispose()
  const light = new DirectionalLight(
    new Color(...(sun.color as unknown as Triple)),
    sun.power
  )
  light.position.fromArray(sun.from)
  light.target.position.fromArray(sun.to)
  light.castShadow = true
  light.shadow.mapSize.set(2048, 2048)
  light.shadow.radius = 5
  light.shadow.bias = -0.0004
  light.shadow.normalBias = 0.006
  Object.assign(light.shadow.camera, {
    left: -1.35,
    right: 1.35,
    top: 1.35,
    bottom: -1.35,
    near: 0.3,
    far: 4.2,
  })
  scene.add(
    light,
    light.target,
    new HemisphereLight(
      new Color(...(sky.color as unknown as Triple)),
      new Color(...(sky.ground as unknown as Triple)),
      sky.power
    )
  )
  return scene
}

export const buildLab = (file: GLTF, renderer: WebGLRenderer): Lab => {
  const source = file.scene
  const mixer = new AnimationMixer(source)
  for (const clip of file.animations) mixer.clipAction(clip).play()
  const loop = Math.max(...file.animations.map(({ duration }) => duration))
  const originals = meshesOf(source)
  const pairs: (readonly [Object3D, Object3D])[] = []

  /** the same shapes with other surfaces. They follow the originals, which nobody sees */
  const copies = (
    into: Object3D,
    wanted: (mesh: Mesh) => boolean,
    dress: (material: Surface) => Surface
  ): readonly Surface[] => {
    const made = new Map<Surface, Surface>()
    for (const original of originals.filter(wanted)) {
      const given = original.material as Surface
      const material = made.get(given) ?? dress(given.clone())
      made.set(given, material)
      const copy = original.clone(false)
      copy.material = material
      copy.matrixAutoUpdate = false
      const solid = !material.transparent
      copy.castShadow = solid && given.name !== 'lamp'
      copy.receiveShadow = solid
      copy.renderOrder = solid ? 0 : 2
      if (copy instanceof SkinnedMesh) {
        copy.bindMode = 'detached'
        copy.bindMatrix.identity()
        copy.frustumCulled = false
        copy.matrix.identity()
      } else pairs.push([original, copy])
      into.add(copy)
    }
    return [...made.values()]
  }

  const page = makePage()
  const calm: Own = { pale: { value: 0.55 }, mark: { value: 0 } }
  const outside = new Group()
  outside.scale.setScalar(1000)
  const surfaces = copies(
    outside,
    (mesh) =>
      ownerOf(mesh) !== 'room' && (mesh.material as Surface).name !== 'shade',
    (material) => {
      material.depthWrite = !material.transparent
      return paint(material, page, calm)
    }
  )

  const room = makeRoom(renderer)
  const inside = copies(
    room,
    () => true,
    (material) => {
      if (material.name === 'lamp') material.color.setRGB(3.2, 3.2, 3.05)
      if (material.transparent) {
        material.depthWrite = false
        if ('envMapIntensity' in material) material.envMapIntensity = 1.5
      }
      return material
    }
  )

  const eyes = makeEyes(renderer, rig.lens, ORDER.length)
  const lenses = ORDER.map((name) => {
    const lens = rig.lenses.find((one) => one.name === name)
    if (!lens) throw new Error(`no lens called ${name}`)
    return new Matrix4().fromArray(lens.matrix)
  })
  const device = source.getObjectByName('device') ?? source
  const place = new Matrix4()
  const millimetres = new Matrix4()
  const metre = new Matrix4().makeScale(1000, 1000, 1000)
  const back = metre.clone().invert()
  /** how many lenses are drawn again each time, and which one is next */
  let some = ORDER.length
  let turn = 0
  let before = 0
  let slow = 0
  const seen = new Set<number>()

  return {
    outside,
    at: (seconds) => {
      mixer.setTime(((seconds % loop) + loop) % loop)
      source.updateMatrixWorld(true)
      for (const [from, to] of pairs) {
        to.matrix.copy(from.matrixWorld)
        to.matrixWorldNeedsUpdate = true
      }
      return millimetres
        .multiplyMatrices(metre, device.matrixWorld)
        .multiply(back)
    },
    pictures: (boxes, share, high) => {
      const now = performance.now()
      const passed = now - before
      before = now
      if (passed < 200) slow = slow * 0.95 + (passed > SLOW ? 0.05 : 0)
      if (slow > 0.6 && some > 1) {
        some--
        slow = 0
      }
      const ratio = renderer.getPixelRatio()
      const shadows = renderer.shadowMap
      shadows.autoUpdate = false
      shadows.needsUpdate = true
      room.updateMatrixWorld()
      const due =
        seen.size < ORDER.length
          ? ORDER.map((_, i) => i)
          : Array.from({ length: some }, (_, i) => (turn + i) % ORDER.length)
      turn = (turn + some) % ORDER.length
      for (const i of due) {
        eyes.see(
          i,
          room,
          place.multiplyMatrices(device.matrixWorld, lenses[i]),
          boxes[i].wide * ratio
        )
        seen.add(i)
      }
      shadows.autoUpdate = true
      boxes.forEach((box, i) => {
        if (share(i) <= 0) return
        renderer.setViewport(box.x, high - box.y - box.high, box.wide, box.high)
        eyes.lay(i, share(i))
      })
    },
    night: (on) => setNight(page, on),
    stop: () => {
      eyes.stop()
      room.environment?.dispose()
      for (const material of [...surfaces, ...inside]) {
        if ('map' in material) material.map?.dispose()
        material.dispose()
      }
      for (const { geometry } of originals) geometry.dispose()
      outside.removeFromParent()
    },
  }
}
