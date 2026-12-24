import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Group,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import shape from '../data/shape.json'
import type { Tool } from '../tools'

interface Look {
  readonly color: number
  readonly roughness: number
  readonly metalness: number
  readonly edge: number
  /** colours on the dark page, where black parts must be lighter than what is behind them */
  readonly night?: { readonly color: number; readonly edge: number }
}

const LOOKS = {
  black: {
    color: 0x2c2c2e,
    roughness: 0.6,
    metalness: 0,
    edge: 0x7e8084,
    night: { color: 0x606163, edge: 0xa8aaad },
  },
  shell: { color: 0xd9dadc, roughness: 0.62, metalness: 0, edge: 0x8d9096 },
  lever: { color: 0xff5a1f, roughness: 0.5, metalness: 0, edge: 0xa83206 },
  steel: { color: 0xbcbdc0, roughness: 0.32, metalness: 0.85, edge: 0x6d6f72 },
  screw: { color: 0x919295, roughness: 0.38, metalness: 0.85, edge: 0x46474a },
  motor: {
    color: 0x4f5053,
    roughness: 0.45,
    metalness: 0.5,
    edge: 0x8e9094,
    night: { color: 0x727376, edge: 0xa4a6a9 },
  },
  white: { color: 0xffffff, roughness: 0.6, metalness: 0, edge: 0xb9bcc0 },
  cable: {
    color: 0x18181a,
    roughness: 0.7,
    metalness: 0,
    edge: 0x18181a,
    night: { color: 0x737477, edge: 0x737477 },
  },
  pad: {
    color: 0x3e3f41,
    roughness: 0.85,
    metalness: 0,
    edge: 0x8a8c8f,
    night: { color: 0x747578, edge: 0xb0b2b5 },
  },
  glass: { color: 0x1d2c4a, roughness: 0.04, metalness: 0.35, edge: 0x7b8088 },
  socket: { color: 0xe3dfd2, roughness: 0.5, metalness: 0, edge: 0x9a968a },
  gold: { color: 0xc9a24a, roughness: 0.3, metalness: 0.9, edge: 0x7d6428 },
} as const satisfies Record<string, Look>

const RULES: readonly (readonly [RegExp, keyof typeof LOOKS])[] = [
  [/^(left|right)$/, 'shell'],
  [/^lever$/, 'lever'],
  [/^pin_\d$/, 'white'],
  [/screw/, 'screw'],
  [
    /^(rail|carriage|joint_nut|handle_nut|axle|key|lever_pin|crank_pin|bearing)/,
    'steel',
  ],
  [/^motor$/, 'motor'],
  [/^cable$/, 'cable'],
  [/^pad_\d$/, 'pad'],
]

const lookOf = (name: string): Look =>
  LOOKS[RULES.find(([pattern]) => pattern.test(name))?.[1] ?? 'black']

/** one piece of the tool. `group` carries the motion, everything inside stays as drawn */
export interface Part {
  readonly name: string
  readonly group: Group
  /** points of its surface, x, y, z, x, ... */
  readonly points: readonly number[]
  readonly fade: (alpha: number) => void
  /** 0: own colour, 1: paler, for parts that were put on earlier */
  readonly pale: (amount: number) => void
  readonly night: (on: boolean) => void
}

export interface Kit {
  readonly tool: Tool
  readonly root: Group
  readonly parts: ReadonlyMap<string, Part>
  /** 0: camera end of the cable loose, 1: plugged in */
  readonly plug: (amount: number) => void
  /** colours for the dark page */
  readonly night: (on: boolean) => void
}

/** what is on disk for one tool. The meshes are shared by all views of it */
export interface Model {
  readonly tool: Tool
  readonly nodes: readonly Object3D[]
}

const URLS: Readonly<Record<Tool, URL>> = {
  piper: new URL('../models/piper.glb', import.meta.url),
  metal: new URL('../models/metal.glb', import.meta.url),
  yam: new URL('../models/yam.glb', import.meta.url),
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const models = new Map<Tool, Promise<Model>>()

export const loadModel = (tool: Tool): Promise<Model> => {
  const known = models.get(tool)
  if (known) return known
  const model = loader
    .loadAsync(URLS[tool].href)
    .then((file): Model => ({ tool, nodes: [...file.scene.children] }))
  model.catch(() => models.delete(tool))
  models.set(tool, model)
  return model
}

const tagPicture = (bits: string): CanvasTexture => {
  const cell = 32
  const canvas = Object.assign(document.createElement('canvas'), {
    width: 10 * cell,
    height: 10 * cell,
  })
  const pen = canvas.getContext('2d')
  if (pen) {
    pen.fillStyle = '#fff'
    pen.fillRect(0, 0, canvas.width, canvas.height)
    pen.fillStyle = '#111'
    for (let i = 0; i < 100; i++)
      if (bits[i] === '1')
        pen.fillRect((i % 10) * cell, Math.floor(i / 10) * cell, cell, cell)
  }
  const picture = new CanvasTexture(canvas)
  picture.colorSpace = SRGBColorSpace
  picture.magFilter = NearestFilter
  picture.anisotropy = 8
  return picture
}

const TAG = new PlaneGeometry(37.5, 37.5).translate(0, 0, 0.12)

const tube = (points: readonly number[]): BufferGeometry => {
  const line = Array.from(
    { length: points.length / 3 },
    (_, i) => new Vector3(points[3 * i], points[3 * i + 1], points[3 * i + 2])
  )
  return new TubeGeometry(new CatmullRomCurve3(line), 220, 1.75, 12)
}

const outline = (group: Group): number[] => {
  const points: number[] = []
  const point = new Vector3()
  group.updateMatrixWorld(true)
  group.traverse((item) => {
    if (!(item instanceof Mesh)) return
    const at = item.geometry.getAttribute('position')
    for (let i = 0; i < at.count; i += at.count > 1500 ? 4 : 1)
      point
        .fromBufferAttribute(at, i)
        .applyMatrix4(item.matrixWorld)
        .toArray(points, points.length)
  })
  return points
}

type Surface = MeshStandardMaterial | LineBasicMaterial

/** a material and its colours on the light and on the dark page */
interface Coat {
  readonly material: Surface
  readonly day: Color
  readonly night: Color
}

const coat = (material: Surface, day: number, night = day): Coat => ({
  material,
  day: new Color(day),
  night: new Color(night),
})

/** the page behind the tool, and how far earlier parts fade towards it */
const DAY = { page: new Color(0xfafafa), pale: 0.17, bright: 0 } as const
const NIGHT = { page: new Color(0x0a0a0a), pale: 0.42, bright: 0.45 } as const
/** parts that are nearly white */
const BRIGHT = /^(left|right|tag_\w+)$/

const tint = (
  name: string,
  coats: readonly Coat[]
): Pick<Part, 'pale' | 'night'> => {
  const share = BRIGHT.test(name) ? 'bright' : 'pale'
  let pale = 0
  let night = false
  const paint = (): void => {
    const time = night ? NIGHT : DAY
    for (const { material, ...own } of coats)
      material.color
        .copy(night ? own.night : own.day)
        .lerp(time.page, time[share] * pale)
  }
  return {
    pale: (amount) => {
      if (amount === pale) return
      pale = amount
      paint()
    },
    night: (on) => {
      if (on === night) return
      night = on
      paint()
    },
  }
}

const finish = (name: string, group: Group, coats: readonly Coat[]): Part => ({
  name,
  ...tint(name, coats),
  group,
  points: outline(group),
  fade: (alpha) => {
    group.visible = alpha > 0.004
    for (const { material } of coats) {
      const solid = alpha > 0.996
      if (material.transparent === solid) {
        material.transparent = !solid
        material.needsUpdate = true
      }
      material.opacity = solid ? 1 : alpha
    }
  },
})

/** the parts of one tool, ready to be moved. Meshes are shared, materials are not */
export const buildKit = (model: Model): Kit => {
  const root = new Group()
  const parts = new Map<string, Part>()
  const add = (part: Part): void => {
    part.group.matrixAutoUpdate = false
    root.add(part.group)
    parts.set(part.name, part)
  }

  const surface = (look: Look): Coat =>
    coat(
      new MeshStandardMaterial({
        color: look.color,
        roughness: look.roughness,
        metalness: look.metalness,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
      look.color,
      look.night?.color
    )
  const edges = (look: Look): Coat =>
    coat(
      new LineBasicMaterial({ color: look.edge }),
      look.edge,
      look.night?.edge
    )

  for (const node of model.nodes) {
    const look = lookOf(node.name)
    const [face, line] = [surface(look), edges(look)]
    const coats = [face, line]
    const copy = node.clone(true)
    copy.traverse((item) => {
      if (item instanceof LineSegments) item.material = line.material
      else if (item instanceof Mesh) {
        const own = (item.material as Material).name
        const special =
          own === 'glass' || own === 'socket' || own === 'gold'
            ? surface(LOOKS[own])
            : undefined
        if (special) coats.push(special)
        item.material = (special ?? face).material
        item.castShadow = item.receiveShadow = true
      }
    })
    add(finish(node.name, new Group().add(copy), coats))
  }

  for (const tag of shape.tags[model.tool]) {
    const fill = new MeshStandardMaterial({
      map: tagPicture(shape.bits[tag.n] ?? ''),
      roughness: 0.85,
    })
    const sheet = new Mesh(TAG, fill)
    sheet.receiveShadow = true
    sheet.applyMatrix4(new Matrix4().fromArray(tag.m))
    add(
      finish(tag.name, new Group().add(sheet), [coat(fill, 0xffffff, 0xe4e5e7)])
    )
  }

  const line = shape.cable[model.tool]
  const mix = (amount: number): number[] =>
    line.plugged.map((v, i) => (line.loose[i] ?? v) * (1 - amount) + v * amount)
  const black = new MeshStandardMaterial({
    color: LOOKS.cable.color,
    roughness: LOOKS.cable.roughness,
  })
  const cable = new Mesh(tube(line.plugged), black)
  cable.castShadow = cable.receiveShadow = true
  add(
    finish('cable', new Group().add(cable), [
      coat(black, LOOKS.cable.color, LOOKS.cable.night.color),
    ])
  )
  let plugged = 1

  return {
    tool: model.tool,
    root,
    parts,
    plug: (amount) => {
      if (Math.abs(amount - plugged) < 0.002) return
      plugged = amount
      cable.geometry.dispose()
      cable.geometry = tube(mix(amount))
    },
    night: (on) => {
      for (const part of parts.values()) part.night(on)
    },
  }
}

/** frees what the kit holds on the graphics card. Shared shapes are sent there again when another kit needs them */
export const dropKit = (kit: Kit): void => {
  kit.root.removeFromParent()
  kit.root.traverse((item) => {
    if (item instanceof Mesh || item instanceof LineSegments) {
      const material = item.material as MeshStandardMaterial
      material.map?.dispose()
      material.dispose()
      item.geometry.dispose()
    }
  })
}
