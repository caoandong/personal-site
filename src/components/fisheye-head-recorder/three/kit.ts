import {
  Box3,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { makePage, paint, setNight, type Own, type Page } from './paint'

/** one piece of the device. `group` carries the motion, everything inside stays as drawn. Lengths in millimetres */
export interface Body {
  readonly name: string
  readonly group: Group
  readonly middle: Vector3
  /** some points of its surface, x, y, z, x, ... */
  readonly points: readonly number[]
  readonly fade: (alpha: number) => void
  /** 0: own colour, 1: paler, for parts that were put on earlier */
  readonly pale: (amount: number) => void
  /** 1: orange, for screws and nuts that are easy to miss */
  readonly mark: (amount: number) => void
  /** For wires that hold a part which still moves. 0: as they lie in the finished device. Up to 1: the other shapes that the 3D file has for them, one after the other */
  readonly bend: (amount: number) => void
}

export interface Kit {
  readonly root: Group
  readonly bodies: ReadonlyMap<string, Body>
  /** colours for the dark page */
  readonly night: (on: boolean) => void
}

const URLS = {
  device: new URL('../models/device.glb', import.meta.url),
  strap: new URL('../models/strap.glb', import.meta.url),
  lab: new URL('../models/lab.glb', import.meta.url),
} as const
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)

export const loadFile = (
  name: keyof typeof URLS
): ReturnType<GLTFLoader['loadAsync']> => loader.loadAsync(URLS[name].href)

const pointsOf = (group: Group): number[] => {
  const points: number[] = []
  const point = new Vector3()
  group.updateMatrixWorld(true)
  group.traverse((item) => {
    if (!(item instanceof Mesh)) return
    const at = item.geometry.getAttribute('position')
    const step = Math.max(1, Math.floor(at.count / 400))
    for (let i = 0; i < at.count; i += step)
      point
        .fromBufferAttribute(at, i)
        .applyMatrix4(item.matrixWorld)
        .toArray(points, points.length)
  })
  return points
}

const makeBody = (node: Object3D, page: Page): Body => {
  const own: Own = { pale: { value: 0 }, mark: { value: 0 } }
  const materials: Material[] = []
  /** how much of every other shape there is */
  const shapes: number[][] = []
  const keep = <M extends Material>(material: M): M => {
    materials.push(material)
    return material
  }
  const copy = node.clone(true)
  copy.traverse((item) => {
    if (item instanceof LineSegments)
      item.material = keep(
        paint(new LineBasicMaterial({ vertexColors: true }), page, own)
      )
    else if (item instanceof Mesh) {
      const given = item.material as MeshStandardMaterial
      item.material = keep(
        paint(
          new MeshStandardMaterial({
            roughness: given.roughness,
            metalness: given.metalness,
            vertexColors: true,
            polygonOffset: true,
            polygonOffsetFactor: 1,
            polygonOffsetUnits: 1,
          }),
          page,
          own
        )
      )
      item.castShadow = item.receiveShadow = true
      if (item.morphTargetInfluences) shapes.push(item.morphTargetInfluences)
    }
  })
  const group = new Group().add(copy)
  group.matrixAutoUpdate = false
  const points = pointsOf(group)
  return {
    name: node.userData.name ?? node.name,
    group,
    points,
    middle: new Box3().setFromArray(points).getCenter(new Vector3()),
    fade: (alpha) => {
      group.visible = alpha > 0.004
      const solid = alpha > 0.996
      for (const material of materials) {
        if (material.transparent === solid) {
          material.transparent = !solid
          material.needsUpdate = true
        }
        material.opacity = solid ? 1 : alpha
      }
    },
    pale: (amount) => {
      own.pale.value = amount
    },
    mark: (amount) => {
      own.mark.value = amount
    },
    bend: (amount) => {
      for (const shares of shapes)
        shares.forEach((_, i) => {
          shares[i] = Math.max(0, 1 - Math.abs(amount * shares.length - 1 - i))
        })
    },
  }
}

/** the parts of the device, ready to be moved. Shapes are shared between kits, colours are not */
export const buildKit = (
  nodes: readonly Object3D[],
  page = makePage()
): Kit => {
  const bodies = new Map(
    nodes.map((node) => {
      const body = makeBody(node, page)
      return [body.name, body] as const
    })
  )
  const root = new Group()
  for (const { group } of bodies.values()) root.add(group)
  return {
    root,
    bodies,
    night: (on) => setNight(page, on),
  }
}

/** frees what the kit holds on the graphics card */
export const dropKit = (kit: Kit): void => {
  kit.root.removeFromParent()
  kit.root.traverse((item) => {
    if (item instanceof Mesh || item instanceof LineSegments) {
      ;(item.material as Material).dispose()
      item.geometry.dispose()
    }
  })
}
