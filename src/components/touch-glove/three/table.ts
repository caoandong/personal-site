import {
  type BufferGeometry,
  Group,
  LatheGeometry,
  Matrix4,
  Mesh,
  Quaternion,
  Vector2,
  Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {
  type Coat,
  flexCoat,
  LOOKS,
  makePiece,
  type Piece,
  plain,
} from './coats'
import { makeSheet, onSheet, paintSheet, type Where } from './film'
import { dressed, type Kit, SMALL } from './kit'
import { curve, makeBundle, makeCord, type Way } from './line'
import { data, frameOf, type Model, shapeOf } from './model'
import { BRIDGE, solid } from './pad'
import { TABLE } from './strip'

/** What lies on the table while the sheet is soldered, tested and cut. Everything is measured on the sheet: x and y from its lower left corner, z up */

const FLAT = {
  place: (x: number, y: number, off: number, at: Vector3, up: Vector3) => {
    at.set(x, y, off)
    up.set(0, 0, 1)
  },
}

/** something flat on the table, from the height `low` to `high` */
export const slab = (
  flat: BufferGeometry,
  low: number,
  high: number
): BufferGeometry => {
  const sheet = makeSheet(flat, high, { wall: low })
  sheet.follow(FLAT)
  return sheet.shape
}

/** puts meshes on the table as one piece */
export const lay = (
  kit: Kit,
  name: string,
  coats: readonly Coat[],
  meshes: readonly Mesh[],
  at?: Matrix4
): Piece => {
  const inner = new Group().add(...meshes)
  inner.applyMatrix4(at ? TABLE.clone().multiply(at) : TABLE)
  const piece = makePiece(new Group().add(inner), coats)
  kit.add(name, piece)
  return piece
}

/** the whole sheet, or what is left of it when the pieces are out */
const layBoard = (kit: Kit, model: Model, name: string): void => {
  const flat = shapeOf(model, name)
  const sides = [
    { down: false, picture: model.pictures.top },
    { down: true, picture: model.pictures.bottom },
  ].map(({ down, picture }) => {
    const sheet = makeSheet(flat, down ? 0 : data.film, { down })
    sheet.follow(FLAT)
    paintSheet(sheet.shape, flat, new Matrix4())
    const coat = flexCoat(picture)
    return { coat, mesh: solid(new Mesh(sheet.shape, coat.material)) }
  })
  lay(
    kit,
    name,
    sides.map(({ coat }) => coat),
    sides.map(({ mesh }) => mesh)
  )
}

/** where + and ground of a pad are joined, on the sheet */
export const bridgeOn = (where: Where): Vector3 =>
  new Vector3(...BRIDGE, 0).applyMatrix4(onSheet(where)).setZ(data.film)

/** a turned shape that stands on its tip and leans in the direction `lean` */
const leaning = (
  profile: readonly (readonly [r: number, h: number])[],
  lean: Vector3
): BufferGeometry =>
  new LatheGeometry(
    profile.map(([r, h]) => new Vector2(r, h)),
    28
  ).applyQuaternion(
    new Quaternion().setFromUnitVectors(
      new Vector3(0, 1, 0),
      lean.clone().normalize()
    )
  )

/** soldering iron and solder wire, each with its tip at 0, 0, 0 */
export const IRON = new Vector3(0.62, -0.5, 0.72).normalize()
export const WIRE = new Vector3(-0.55, -0.42, 0.72).normalize()

const layIron = (kit: Kit): void => {
  const [tin, steel, grip] = [
    plain({ ...LOOKS.tin, roughness: 0.4 }),
    plain(LOOKS.steel),
    plain(LOOKS.black),
  ]
  const part = (
    profile: readonly (readonly [number, number])[],
    coat: Coat
  ): Mesh => solid(new Mesh(leaning(profile, IRON), coat.material))
  lay(
    kit,
    'iron',
    [tin, steel, grip],
    [
      // the wetted tip, its cone, the sleeve around the heater, the grip
      part(
        [
          [0, 0],
          [0.12, 0.02],
          [0.2, 0.1],
          [0.36, 1.6],
        ],
        tin
      ),
      part(
        [
          [0.36, 1.6],
          [1.5, 11],
          [1.8, 12.5],
          [1.8, 19],
          [2.9, 19],
          [2.9, 46],
        ],
        steel
      ),
      part(
        [
          [2.9, 46],
          [5.4, 46.4],
          [6.2, 49],
          [6.2, 120],
          [0, 120],
        ],
        grip
      ),
    ]
  )
  const solder = plain({ ...LOOKS.tin, metalness: 0.45, roughness: 0.4 })
  const way: Way = Array.from({ length: 40 }, (_, i) => {
    const s = i * 1.5
    return WIRE.clone()
      .multiplyScalar(s)
      .add(new Vector3(-0.004 * s * s, 0.002 * s * s, 0.0035 * s * s))
  })
  const cord = makeCord(way, 0.3, solder, 14)
  cord.group.applyMatrix4(TABLE)
  kit.add('solder', makePiece(new Group().add(cord.group), [solder]))
}

/** middle of the area with the touch points of a pad, on the sheet */
export const middleOf = (where: Where): Vector3 => {
  const { x, y } = data.field[where === 'palm' ? 'palm' : 'finger']
  return new Vector3(
    ((x[0] ?? 0) + (x[15] ?? 0)) / 2,
    ((y[0] ?? 0) + (y[15] ?? 0)) / 2,
    0
  ).applyMatrix4(onSheet(where))
}

/** how far a pin of the loading cable has to move for the next chip */
export const nextChip = (from: Where, to: Where): Vector3 =>
  new Vector3()
    .setFromMatrixPosition(onSheet(to))
    .sub(new Vector3().setFromMatrixPosition(onSheet(from)))
/** the way in which its pins come down */
export const PINS = new Vector3().setFromMatrixColumn(frameOf(data.load), 2)

export const layTable = (kit: Kit, model: Model): void => {
  layBoard(kit, model, 'sheet')
  layBoard(kit, model, 'waste')

  const orange = plain({
    ...LOOKS.mark,
    emissive: LOOKS.mark.color,
    emissiveIntensity: 0.35,
  })
  lay(
    kit,
    'marks',
    [orange],
    [
      new Mesh(
        slab(shapeOf(model, 'marks'), data.film, data.film + 0.2),
        orange.material
      ),
    ]
  )

  // the loading cable: pins on springs, their holder, and the wires from it
  const parts = (names: readonly string[]) =>
    names.flatMap((name) => dressed(model, name))
  for (const [name, all] of [
    ['pins', parts([0, 1, 2, 3].map((k) => `load_pin_${k}`))],
    ['head', parts(['load_block', 'load_wires', 'load_jacket'])],
  ] as const)
    lay(
      kit,
      name,
      all.map(({ coat }) => coat),
      all.map(({ mesh }) => mesh)
    )

  layIron(kit)

  // the small plug of the loading cable, in the socket of LOWER
  const [x, y] = [
    data.sheet.finger[0] ?? 0,
    (data.sheet.finger[1] ?? 0) + (data.plug[0] ?? 0) - 1.7,
  ]
  const plug = dressed(model, 'plug')
  lay(
    kit,
    'testplug',
    plug.map(({ coat }) => coat),
    plug.map(({ mesh }) => mesh),
    new Matrix4().setPosition(x, y, 1.5 * data.film + 0.45)
  )
  const z = 1.5 * data.film + 1.35
  const line: Way = curve(
    [
      [x + 34, y - 62, z],
      [x + 20, y - 46, z],
      [x + 5, y - 28, z],
      [x, y - 13, z],
      [x, y - 3.9, z],
    ].map(([a = 0, b = 0, c = 0]) => new Vector3(a, b, c)),
    72
  )
  const cable = makeBundle(line, new Vector3(1, 0, 0), SMALL)
  cable.group.applyMatrix4(TABLE)
  kit.add('testcable', {
    ...cable,
    group: new Group().add(cable.group),
  })

  // an eraser: soft and white, it presses the film down
  const rubber = plain({ color: 0xf1f0ec, roughness: 0.85, night: 0xdedcd6 })
  const sleeve = plain({ color: 0x3f6db4, roughness: 0.7 })
  const [body, band] = [
    new RoundedBoxGeometry(18, 44, 11, 5, 2.2),
    new RoundedBoxGeometry(18.7, 25, 11.7, 4, 1.6),
  ]
  // it stands on its short edge and leans back
  const stand = new Matrix4()
    .makeRotationX(-0.98)
    .multiply(new Matrix4().makeTranslation(0, 22, 0))
  for (const shape of [body, band.translate(0, 8, 0)]) shape.applyMatrix4(stand)
  body.computeBoundingBox()
  const low = body.boundingBox?.min.z ?? 0
  for (const shape of [body, band]) shape.translate(0, 0, -low)
  lay(
    kit,
    'eraser',
    [rubber, sleeve],
    [
      solid(new Mesh(body, rubber.material)),
      solid(new Mesh(band, sleeve.material)),
    ]
  )
}
