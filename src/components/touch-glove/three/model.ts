import {
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  Mesh,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import data from '../data/model.json'

/** what is on disk: every shape by its name and its look, and the pictures that lie on them. Shared by both pictures of the page */
export interface Model {
  readonly shapes: ReadonlyMap<string, ReadonlyMap<string, BufferGeometry>>
  readonly pictures: Readonly<Record<Picture, Texture>>
}

const MODELS = [
  new URL('../models/hand.glb', import.meta.url),
  new URL('../models/sheet.glb', import.meta.url),
  new URL('../models/box.glb', import.meta.url),
  new URL('../models/tools.glb', import.meta.url),
] as const
const PICTURES = {
  top: new URL('../models/sheet-top.webp', import.meta.url),
  bottom: new URL('../models/sheet-bottom.webp', import.meta.url),
  paper: new URL('../models/paper.webp', import.meta.url),
} as const
type Picture = keyof typeof PICTURES

/** the shape in millimetres, as drawn. On disk it is stored in whole numbers and scaled */
const unpack = (mesh: Mesh): BufferGeometry => {
  const shape = new BufferGeometry()
  const read = (name: string): Float32Array => {
    const from = mesh.geometry.getAttribute(name)
    const list = new Float32Array(3 * from.count)
    for (let i = 0; i < from.count; i++)
      list.set([from.getX(i), from.getY(i), from.getZ(i)], 3 * i)
    return list
  }
  for (const name of ['position', 'normal', 'color'])
    if (mesh.geometry.hasAttribute(name))
      shape.setAttribute(name, new BufferAttribute(read(name), 3))
  shape.setIndex(mesh.geometry.index)
  return shape.applyMatrix4(mesh.matrixWorld)
}

const loadShapes = async (url: URL) => {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const { scene } = await loader.loadAsync(url.href)
  scene.updateMatrixWorld(true)
  return scene.children.map((node) => {
    const looks = new Map<string, BufferGeometry>()
    node.traverse((item) => {
      if (!(item instanceof Mesh)) return
      const { material } = item
      const { name } = Array.isArray(material) ? material[0] : material
      looks.set(name, unpack(item))
    })
    return [node.name, looks] as const
  })
}

const loadPicture = async (name: Picture): Promise<Texture> => {
  const picture = await new TextureLoader().loadAsync(PICTURES[name].href)
  picture.colorSpace = SRGBColorSpace
  picture.anisotropy = 8
  return picture
}

let model: Promise<Model> | undefined

export const loadModel = (): Promise<Model> => {
  if (model) return model
  const next = Promise.all([
    Promise.all(MODELS.map(loadShapes)),
    loadPicture('top'),
    loadPicture('bottom'),
    loadPicture('paper'),
  ]).then(
    ([shapes, top, bottom, paper]): Model => ({
      shapes: new Map(shapes.flat()),
      pictures: { top, bottom, paper },
    })
  )
  next.catch(() => {
    model = undefined
  })
  model = next
  return next
}

/** one shape. look: only the part of it that looks like this */
export const shapeOf = (
  { shapes }: Model,
  name: string,
  look?: string
): BufferGeometry => {
  const looks = shapes.get(name)
  const found = look ? looks?.get(look) : looks?.values().next().value
  if (!found) throw new Error(`${name} ${look ?? ''} is missing`)
  return found
}

/** a row of whole numbers of 16 bits, written as text */
export const numbers = (text: string, unit: number): Float32Array => {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  return Float32Array.from(new Int16Array(bytes.buffer), (v) => v * unit)
}

export const pointsOf = (list: ArrayLike<number>): Vector3[] =>
  Array.from(
    { length: list.length / 3 },
    (_, i) =>
      new Vector3(list[3 * i] ?? 0, list[3 * i + 1] ?? 0, list[3 * i + 2] ?? 0)
  )

/** a line on the glove: cable, thread */
export const wayOf = (text: string): Vector3[] =>
  pointsOf(numbers(text, data.unit.way))

/** columns of a frame: x, y, z and its place */
export const frameOf = (list: readonly number[]): Matrix4 => {
  const [x, y, z, at] = pointsOf(list)
  if (!x || !y || !z || !at) throw new Error('a frame has twelve numbers')
  return new Matrix4().makeBasis(x, y, z).setPosition(at)
}

export { data }
