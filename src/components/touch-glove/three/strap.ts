import { BufferAttribute, BufferGeometry, Mesh, Vector3 } from 'three'
import { Group } from 'three'
import { type Coat, makePiece } from './coats'
import { clamp } from './ease'
import type { Line } from './line'
import { data, numbers } from './model'

/** The hook-and-loop strap round the wrist. It is wound on: what is not yet on the wrist stands off straight, as a hand would hold it */

const THICK = 1.35
const [ROWS = 0, TURNS = 0] = data.strap.size
/** it begins here (degrees round the wrist, 90: back of the hand), goes round once and ends on itself */
const [START, OVERLAP] = [205, 58]
const COLUMNS = Math.round((360 + OVERLAP) / 3) + 1
const AXIS = -4

export const makeStrap = (coat: Coat): Line => {
  const inner = numbers(data.strap.way, data.unit.way)
  const heights = data.strap.y
  // the way of every row round the wrist
  const rows = heights.map((y, row) =>
    Array.from({ length: COLUMNS }, (_, i) => {
      const degrees = START + 3 * i
      const place = (degrees / 3) % TURNS
      const [k, s] = [Math.floor(place), place - Math.floor(place)]
      const at = (n: number): number => inner[row * TURNS + (n % TURNS)] ?? 0
      // where it lies on itself it is one layer further out
      const on = clamp((3 * i - 352) / 8)
      const r = at(k) * (1 - s) + at(k + 1) * s + 0.15 + on * (THICK + 0.05)
      const angle = (degrees * Math.PI) / 180
      return new Vector3(r * Math.cos(angle), y, AXIS + r * Math.sin(angle))
    })
  )
  const count = 2 * ROWS * COLUMNS
  const shape = new BufferGeometry()
  for (const name of ['position', 'normal'])
    shape.setAttribute(
      name,
      new BufferAttribute(new Float32Array(3 * count), 3)
    )
  const faces: number[] = []
  const quad = (a: number, b: number, c: number, d: number): void => {
    faces.push(a, b, c, a, c, d)
  }
  const id = (side: number, row: number, i: number): number =>
    (side * ROWS + row) * COLUMNS + i
  for (let i = 0; i < COLUMNS - 1; i++) {
    for (let row = 0; row < ROWS - 1; row++) {
      quad(
        id(0, row, i),
        id(0, row, i + 1),
        id(0, row + 1, i + 1),
        id(0, row + 1, i)
      )
      quad(
        id(1, row, i),
        id(1, row + 1, i),
        id(1, row + 1, i + 1),
        id(1, row, i + 1)
      )
    }
    quad(id(0, 0, i), id(1, 0, i), id(1, 0, i + 1), id(0, 0, i + 1))
    quad(
      id(0, ROWS - 1, i),
      id(0, ROWS - 1, i + 1),
      id(1, ROWS - 1, i + 1),
      id(1, ROWS - 1, i)
    )
  }
  for (let row = 0; row < ROWS - 1; row++) {
    quad(id(0, row, 0), id(0, row + 1, 0), id(1, row + 1, 0), id(1, row, 0))
    quad(
      id(0, row, COLUMNS - 1),
      id(1, row, COLUMNS - 1),
      id(1, row + 1, COLUMNS - 1),
      id(0, row + 1, COLUMNS - 1)
    )
  }
  shape.setIndex(faces)
  const [ahead, out, axis] = [
    new Vector3(),
    new Vector3(),
    new Vector3(0, 1, 0),
  ]
  let last = -1
  const draw = (amount: number): void => {
    if (amount === last) return
    last = amount
    const on = clamp(amount) * (COLUMNS - 1)
    const at = shape.getAttribute('position')
    rows.forEach((row, n) => {
      const k = Math.min(COLUMNS - 2, Math.floor(on))
      const [a, b] = [row[k]!, row[k + 1]!]
      const free = a.clone().lerp(b, on - k)
      ahead.subVectors(b, a).setY(0).normalize()
      let far = 0
      row.forEach((worn, i) => {
        const inside = free.clone()
        if (i <= on) inside.copy(worn)
        else {
          far += worn.distanceTo(i - 1 > on ? row[i - 1]! : free)
          inside.addScaledVector(ahead, far)
        }
        const [before, next] = [row[i - 1] ?? worn, row[i + 1] ?? worn]
        if (i <= on) out.subVectors(next, before).setY(0).normalize()
        else out.copy(ahead)
        out.cross(axis).negate()
        at.setXYZ(id(0, n, i), inside.x, inside.y, inside.z)
        inside.addScaledVector(out, THICK - (n % (ROWS - 1) ? 0 : 0.5))
        at.setXYZ(id(1, n, i), inside.x, inside.y, inside.z)
      })
    })
    at.needsUpdate = true
    shape.computeVertexNormals()
  }
  draw(1)
  const mesh = new Mesh(shape, coat.material)
  mesh.castShadow = mesh.receiveShadow = true
  mesh.frustumCulled = false
  return {
    ...makePiece(new Group().add(mesh), [coat]),
    draw,
    follow: () => undefined,
  }
}
