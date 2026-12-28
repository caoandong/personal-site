import {
  Box3,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { Tool } from '../tools'
import { makePage, type Own, type Page, paint, setNight } from './paint'

/** One piece of the tool. `group` carries its motion, everything inside stays as drawn. Lengths in millimetres */
export interface Body {
  readonly name: string
  readonly group: Group
  readonly middle: Vector3
  /** some points of its surface, x, y, z, x, ... */
  readonly points: readonly number[]
  readonly look: Look
}

/** How a piece is drawn */
export interface Look {
  readonly fade: (alpha: number) => void
  /** 0: own colour, 1: paler, for parts that were put on earlier */
  readonly pale: (amount: number) => void
  /** 1: orange, for screws and nuts that are easy to miss */
  readonly mark: (amount: number) => void
}

/** a cable of the drawing: its radius, its colour, and points on its middle, from the hub on */
export interface Line {
  readonly r: number
  readonly colour: string
  readonly points: readonly Triple[]
}
export type Triple = readonly [number, number, number]

/** What the file of a tool says besides its shapes */
export interface Facts {
  readonly tool: Tool
  /** axes of the camera box: x away from the gripper, y along the jaws, z along the view */
  readonly box: readonly number[]
  readonly cables: Readonly<Record<string, Line>>
  /** the free part of the two finger cables, from the finger to the camera box, for some openings of a jaw */
  readonly loops: {
    readonly open: readonly number[]
    readonly a: readonly (readonly Triple[])[]
    readonly b: readonly (readonly Triple[])[]
    /** the same with the plugs so far in front of their sockets, the jaws as they are drawn */
    readonly unplugged: {
      readonly by: readonly number[]
      readonly a: readonly (readonly Triple[])[]
      readonly b: readonly (readonly Triple[])[]
    }
  }
}

export interface Kit {
  readonly root: Group
  readonly bodies: ReadonlyMap<string, Body>
  readonly facts: Facts
  readonly page: Page
  readonly night: (on: boolean) => void
}

const URLS: Readonly<Record<Tool, URL>> = {
  piper: new URL('../models/piper.glb', import.meta.url),
  metal: new URL('../models/metal.glb', import.meta.url),
  yam: new URL('../models/yam.glb', import.meta.url),
}
/** the robots' own grippers */
const ROBOTS: Readonly<Record<Tool, URL>> = {
  piper: new URL('../models/robot-piper.glb', import.meta.url),
  metal: new URL('../models/robot-metal.glb', import.meta.url),
  yam: new URL('../models/robot-yam.glb', import.meta.url),
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
type File = Awaited<ReturnType<GLTFLoader['loadAsync']>>
const files = new Map<string, Promise<File>>()
/** every file is loaded once, also when two pictures show it */
const load = ({ href }: URL): Promise<File> => {
  const old = files.get(href)
  if (old) return old
  const file = loader.loadAsync(href)
  files.set(href, file)
  file.catch(() => files.delete(href))
  return file
}

export const loadTool = (tool: Tool): Promise<File> => load(URLS[tool])
export const loadRobot = (tool: Tool): Promise<File> => load(ROBOTS[tool])

/** all materials of a piece, and how to change them together */
export const makeLook = (
  group: Group,
  page: Page
): {
  readonly look: Look
  readonly keep: <M extends MeshStandardMaterial | LineBasicMaterial>(
    material: M
  ) => M
} => {
  const own: Own = { pale: { value: 0 }, mark: { value: 0 } }
  const materials: Material[] = []
  return {
    keep: (material) => {
      materials.push(material)
      return paint(material, page, own)
    },
    look: {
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
    },
  }
}

export const pointsOf = (group: Group): number[] => {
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
  const group = new Group()
  const { look, keep } = makeLook(group, page)
  const copy = node.clone(true)
  copy.traverse((item) => {
    if (item instanceof LineSegments)
      item.material = keep(new LineBasicMaterial({ vertexColors: true }))
    else if (item instanceof Mesh) {
      const given = item.material as MeshStandardMaterial
      item.material = keep(
        new MeshStandardMaterial({
          roughness: given.roughness,
          metalness: given.metalness,
          vertexColors: true,
          polygonOffset: true,
          polygonOffsetFactor: 1,
          polygonOffsetUnits: 1,
        })
      )
      item.castShadow = item.receiveShadow = true
    }
  })
  group.add(copy)
  group.matrixAutoUpdate = false
  const points = pointsOf(group)
  return {
    name: node.userData.name ?? node.name,
    group,
    points,
    middle: new Box3().setFromArray(points).getCenter(new Vector3()),
    look,
  }
}

/** the parts of a tool, ready to be moved. Shapes are shared between kits, colours are not */
export const buildKit = (file: File, page = makePage()): Kit => {
  const root = new Group()
  const bodies = new Map(
    file.scene.children.map((node) => {
      const body = makeBody(node, page)
      root.add(body.group)
      return [body.name, body] as const
    })
  )
  return {
    root,
    bodies,
    facts: file.scene.userData as unknown as Facts,
    page,
    night: (on) => setNight(page, on),
  }
}

/** the tool, and with it the robot's own gripper */
export const together = (tool: Kit, robot: File): Kit => {
  const { root, bodies } = buildKit(robot, tool.page)
  tool.root.add(root)
  return { ...tool, bodies: new Map([...tool.bodies, ...bodies]) }
}

/** frees what the kit holds on the graphics card */
export const dropKit = ({ root }: Kit): void => {
  root.removeFromParent()
  root.traverse((item) => {
    if (!(item instanceof Mesh || item instanceof LineSegments)) return
    ;(item.material as Material).dispose()
    item.geometry.dispose()
  })
}

/** some points of a piece where a matrix puts them */
export const placed = (points: readonly number[], by: Matrix4): number[] => {
  const point = new Vector3()
  const out: number[] = []
  for (let i = 0; i < points.length; i += 3)
    point.fromArray(points, i).applyMatrix4(by).toArray(out, i)
  return out
}
