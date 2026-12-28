import {
  type BufferGeometry,
  InstancedMesh,
  LatheGeometry,
  type Material,
  Matrix4,
  Vector2,
  Vector3,
} from 'three'
import { type Film, isPalm, type Where } from './film'
import { data } from './model'

/** middle x, y, width and length on the flat pad */
export type Nub = readonly [x: number, y: number, wide: number, long: number]

/** the 64 nubs of a pad, or those that are left after some rows of touch points were cut off */
export const nubsOf = (where: Where, cut = 0): readonly Nub[] => {
  const { nubs, body, py } = data.field[isPalm(where) ? 'palm' : 'finger']
  const line = (body[1] ?? 0) + py * cut
  return Array.from({ length: nubs.length / 4 }, (_, i): Nub => {
    const [x = 0, y = 0, wide = 0, long = 0] = nubs.slice(4 * i, 4 * i + 4)
    return [x, y, wide, long]
  }).filter(([, y, , long]) => y - long / 2 > line)
}

const PROFILE = [
  [0.5, 0],
  [0.5, 0.12],
  [0.49, 0.4],
  [0.472, 0.64],
  [0.42, 0.86],
  [0.33, 0.97],
  [0.2, 1],
  [0, 1],
] as const

/** a square with round corners, 1 wide, 1 long and 1 high, and round at the top */
export const nubShape = (): BufferGeometry => {
  const shape = new LatheGeometry(
    PROFILE.map(([r, h]) => new Vector2(r, h)),
    20
  )
  shape.rotateX(Math.PI / 2).deleteAttribute('uv')
  const at = shape.getAttribute('position')
  for (let i = 0; i < at.count; i++) {
    const [x, y] = [at.getX(i), at.getY(i)]
    const r = Math.hypot(x, y)
    // a circle pushed out towards the corners of a square
    const out = r ? r / (x ** 4 + y ** 4) ** 0.25 : 1
    at.setXY(i, x * out, y * out)
  }
  shape.computeVertexNormals()
  // the seam where the turned shape begins and ends must not show
  const normal = shape.getAttribute('normal')
  for (let k = 0; k < PROFILE.length; k++) {
    const last = normal.count - PROFILE.length + k
    const mean = new Vector3()
      .fromBufferAttribute(normal, k)
      .add(new Vector3().fromBufferAttribute(normal, last))
      .normalize()
    for (const i of [k, last]) normal.setXYZ(i, mean.x, mean.y, mean.z)
  }
  return shape
}

const NUB = nubShape()

export interface Nubs {
  readonly mesh: InstancedMesh
  readonly follow: (film: Pick<Film, 'place'>) => void
}

/** the nubs of a pad, standing on its surface `off` mm above the middle of the board */
export const makeNubs = (
  list: readonly Nub[],
  off: number,
  material: Material
): Nubs => {
  const mesh = new InstancedMesh(NUB, material, list.length)
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  const [at, up, right, ahead] = [
    new Vector3(),
    new Vector3(),
    new Vector3(),
    new Vector3(),
  ]
  const matrix = new Matrix4()
  return {
    mesh,
    follow: (film) => {
      list.forEach(([x, y, wide, long], i) => {
        film.place(x + wide / 2, y, off, right, up)
        film.place(x - wide / 2, y, off, at, up)
        right.sub(at)
        film.place(x, y, off, at, up)
        ahead.crossVectors(up, right).normalize()
        right.crossVectors(ahead, up)
        matrix
          .makeBasis(
            right.multiplyScalar(wide),
            ahead.multiplyScalar(long),
            up.multiplyScalar(data.nub)
          )
          .setPosition(at)
        mesh.setMatrixAt(i, matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
