import {
  type BufferGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import data from '../data/strips.json'
import { LOOKS, makePiece, nubCoat, plain } from './coats'
import type { Kit } from './kit'
import { isPalm, STRIPS, type StripName } from './sheet'
import { NUB, nubShape, nubsOf } from './strip'

/** The printed mould with its pits, and the seven silicone covers that are cast in it, nubs down. Everything in the
 *  frame of the mould: x to the right, y up, z out of the plate. */

const [WIDE = 0, HIGH = 0, SLAB = 0] = data.plate
/** depth of a tray, thickness of a cover */
const DEEP = 0.2

/** from places on a strip (x, y, outwards) to the mould */
const layOut = (name: StripName): Matrix4 => {
  const [x = 0, y = 0, w = 0] = data.trays[name]
  const floor = SLAB - DEEP
  // prettier-ignore
  return isPalm(name)
    ? new Matrix4().set(
        0, 1, 0, x - 8.7,
        1, 0, 0, y,
        0, 0, -1, floor,
        0, 0, 0, 1
      )
    : new Matrix4().set(
        -1, 0, 0, x + w,
        0, 1, 0, y - 6.85,
        0, 0, -1, floor,
        0, 0, 0, 1
      )
}

/** a nub turned inside out: a pit */
const pitShape = (): BufferGeometry => {
  const shape = nubShape()
  const flip = (name: string, by: readonly [number, number, number]): void => {
    const from = shape.getAttribute(name)
    for (let i = 0; i < from.count; i++)
      from.setXYZ(
        i,
        from.getX(i) * by[0],
        from.getY(i) * by[1],
        from.getZ(i) * by[2]
      )
  }
  flip('position', [1, 1, -1])
  flip('normal', [-1, -1, 1])
  return shape
}

/** where the mould stands: middle of the plate at the place of the hand, plate upright towards +z */
const STAND = new Vector3(-WIDE / 2, 90 - HIGH / 2, 0)

/** corners of the plate, for the camera */
export const mouldPoints = (above: number): readonly number[] =>
  [0, WIDE].flatMap((x) =>
    [0, HIGH].flatMap((y) =>
      [0, above].flatMap((z) => [x + STAND.x, y + STAND.y, z + STAND.z])
    )
  )

export interface Casting {
  /** middle of a cover, from which it grows when the silicone is poured, and about which it turns when it is taken out */
  readonly middle: ReadonlyMap<StripName, Vector3>
  readonly at: Vector3
}

export const makeCasting = (kit: Kit): Casting => {
  const middle = new Map<StripName, Vector3>()
  const holes = plain(LOOKS.pit)
  // the pits lie below the floor of the tray, and are drawn on top of it
  holes.material.polygonOffset = true
  holes.material.polygonOffsetUnits = -9000
  const pits = STRIPS.flatMap((name) => {
    const to = layOut(name)
    return nubsOf(name).map(([x, y, across, along]) => {
      const at = new Vector3(x, y, 0).applyMatrix4(to)
      const [w, h] = isPalm(name) ? [along, across] : [across, along]
      return new Matrix4().makeScale(w, h, NUB).setPosition(at)
    })
  })
  const pitMesh = new InstancedMesh(pitShape(), holes.material, pits.length)
  pits.forEach((matrix, i) => pitMesh.setMatrixAt(i, matrix))
  pitMesh.frustumCulled = false
  pitMesh.receiveShadow = true
  kit.add('pits', makePiece(new Group().add(pitMesh), [holes]))

  for (const name of STRIPS) {
    const [x = 0, y = 0, w = 0, h = 0] = data.trays[name]
    const centre = new Vector3(x + w / 2, y + h / 2, SLAB - DEEP / 2)
    middle.set(name, centre)
    const [thin, thick] = [
      plain({ ...LOOKS.silicone, color: 0xdde4e7, opacity: 0.7 }),
      nubCoat(1.3),
    ]
    const plate = new Mesh(
      new RoundedBoxGeometry(w - 0.1, h - 0.1, DEEP, 2, DEEP / 2),
      thin.material
    )
    plate.renderOrder = 2
    const to = layOut(name)
    const list = nubsOf(name)
    const nubs = new InstancedMesh(nubShape(), thick.material, list.length)
    list.forEach(([u, v, across, along], i) => {
      const at = new Vector3(u, v, 0).applyMatrix4(to).sub(centre)
      const [a, b] = isPalm(name) ? [along, across] : [across, along]
      nubs.setMatrixAt(
        i,
        new Matrix4()
          .makeRotationX(Math.PI)
          .multiply(new Matrix4().makeScale(a, b, NUB))
          .setPosition(at)
      )
    })
    nubs.renderOrder = 1
    nubs.frustumCulled = false
    kit.add(
      `cast_${name}`,
      makePiece(new Group().add(plate, nubs), [thin, thick])
    )
  }

  // a straight edge that takes off what is too much
  const steel = plain(LOOKS.steel)
  const ruler = new Mesh(
    new RoundedBoxGeometry(WIDE + 16, 1, 17, 2, 0.4),
    steel.material
  )
  ruler.castShadow = ruler.receiveShadow = true
  kit.add('ruler', makePiece(new Group().add(ruler), [steel]))
  return { middle, at: STAND }
}

export const RULER = {
  /** place of the ruler when its lower edge slides over the plate at height y */
  at: (y: number, lift = 0): Vector3 =>
    new Vector3(WIDE / 2, y, SLAB + 8.6 + lift),
  top: HIGH,
} as const
