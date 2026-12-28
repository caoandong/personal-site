import {
  type BufferGeometry,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  Mesh,
  type Vector3,
} from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { lift, LOOKS, nubCoat, plain } from './coats'
import { clamp, mix } from './ease'
import { type Film, makeSheet, type Where } from './film'
import { dressed, type Kit } from './kit'
import { data, type Model, shapeOf } from './model'
import { makeNubs, nubShape, nubsOf } from './nub'
import { solid } from './pad'
import { lay } from './table'

/** The printed mould for the 18 covers. x and y from its lower left corner, z up. The nubs of a cover point down in it */

const { size, skin, trays } = data.mould
const [WIDE = 0, LONG = 0, HIGH = 0] = size
const FLOOR = HIGH - skin
const AT = new Matrix4().makeTranslation(50 - WIDE / 2, 50 - LONG / 2, 0)

const bodyOf = (where: Where) => {
  const [x0 = 0, y0 = 0, x1 = 0, y1 = 0] =
    data.field[where === 'palm' ? 'palm' : 'finger'].body
  return { x0, y0, x1, y1 }
}

/** trays by what is cast in them. x, y: from a place on the pad to the mould */
const TRAYS = trays.map(([kind, x, y]) => {
  const where: Where = kind === 'palm' ? 'palm' : 'lower'
  const { x0, y0 } = bodyOf(where)
  return { where, x: Number(x) - x0, y: Number(y) - y0 }
})

/** a nub turned inside out: a pit */
const pitShape = (): BufferGeometry => {
  const shape = nubShape()
  const at = shape.getAttribute('position')
  const normal = shape.getAttribute('normal')
  for (let i = 0; i < at.count; i++) {
    at.setZ(i, -at.getZ(i))
    normal.setXYZ(i, -normal.getX(i), -normal.getY(i), normal.getZ(i))
  }
  return shape
}

/** bend of a cover that is pulled out: its radius in mm, and how far it turns */
const BEND = { round: 7, turn: 2.3 }

/** A cover that is being pulled out of its tray, from its lower edge upwards. `back` leads to its smooth side, `front` to its nubs */
const peeling = (where: Where) => {
  const { y0, y1 } = bodyOf(where)
  let line = 0
  const side = (sign: 1 | -1): Pick<Film, 'place'> => ({
    place: (x, y, off, at: Vector3, up: Vector3) => {
      // how far this place lies behind the line up to which the cover is loose
      const loose = Math.max(0, line - (y - y0))
      const angle = Math.min(loose / BEND.round, BEND.turn)
      const straight = Math.max(0, loose - BEND.turn * BEND.round)
      const [c, s] = [Math.cos(angle), Math.sin(angle)]
      at.set(
        x,
        Math.max(y, y0 + line) - BEND.round * s - straight * c,
        BEND.round * (1 - c) + straight * s
      )
      up.set(0, -sign * s, sign * c)
      at.addScaledVector(up, off)
    },
  })
  return {
    back: side(1),
    front: side(-1),
    peel: (amount: number): void => {
      line = clamp(amount) * (y1 - y0) * 1.02
    },
  }
}

export const layMould = (kit: Kit, model: Model) => {
  const plate = dressed(model, 'mould')
  const holes = plain(LOOKS.pit)
  // the pits lie below the floor of their tray, and are drawn on top of it
  lift(holes, 0.6)
  const all = TRAYS.flatMap(({ where, x, y }) =>
    nubsOf(where).map(([cx, cy, wide, long]) =>
      new Matrix4()
        .makeScale(wide, long, data.nub)
        .setPosition(cx + x, cy + y, FLOOR)
    )
  )
  const pits = new InstancedMesh(pitShape(), holes.material, all.length)
  all.forEach((matrix, i) => pits.setMatrixAt(i, matrix))
  pits.frustumCulled = false
  pits.receiveShadow = true
  lay(
    kit,
    'mould',
    [...plate.map(({ coat }) => coat), holes],
    [...plate.map(({ mesh }) => mesh), pits],
    AT
  )

  // liquid silicone in every tray
  const fills = TRAYS.map(({ where, x, y }, i) => {
    const { x0, y0, x1, y1 } = bodyOf(where)
    const milk = plain({
      color: 0xe3e8ea,
      night: 0xccd3d6,
      roughness: 0.16,
      transparent: true,
      opacity: 0.62,
    })
    lift(milk, 0.75)
    const mesh = new Mesh(
      new RoundedBoxGeometry(x1 - x0 - 0.1, y1 - y0 - 0.1, 1, 3, 0.45),
      milk.material
    )
    mesh.receiveShadow = true
    mesh.renderOrder = 2
    lay(
      kit,
      `cast_${i}`,
      [milk],
      [mesh],
      AT.clone().multiply(
        new Matrix4().makeTranslation(
          x + (x0 + x1) / 2,
          y + (y0 + y1) / 2,
          FLOOR
        )
      )
    )
    return (level: number): void => {
      const high = mix(0.02, skin - 0.01, clamp(level))
      mesh.scale.z = high
      mesh.position.z = high / 2
    }
  })

  // the last cover, the spare one, is pulled out in front of our eyes
  const { where, x, y } = TRAYS.at(-1) ?? { where: 'lower', x: 0, y: 0 }
  const [thin, thick] = [
    plain({
      ...LOOKS.silicone,
      color: 0xe3e8ea,
      opacity: 0.62,
      side: DoubleSide,
    }),
    nubCoat(1.25),
  ]
  const { back, front, peel } = peeling(where)
  const cover = makeSheet(shapeOf(model, `cover_${where}_0`), skin, { wall: 0 })
  const nubs = makeNubs(nubsOf(where), 0, thick.material)
  const skinMesh = new Mesh(cover.shape, thin.material)
  skinMesh.frustumCulled = false
  skinMesh.castShadow = true
  skinMesh.renderOrder = 2
  lay(
    kit,
    'spare',
    [thin, thick],
    [skinMesh, nubs.mesh],
    AT.clone().multiply(new Matrix4().makeTranslation(x, y, FLOOR))
  )

  // a straight edge that takes off what is too much
  const steel = plain(LOOKS.steel)
  const edge = new RoundedBoxGeometry(WIDE + 16, 1, 17, 2, 0.4)
  edge.translate(WIDE / 2, 0, 8.5)
  lay(
    kit,
    'ruler',
    [steel],
    [solid(new Mesh(edge, steel.material))],
    AT.clone().multiply(new Matrix4().makeTranslation(0, 0, HIGH))
  )

  let peeled = -1
  return {
    trays: TRAYS.length,
    long: LONG,
    /** level of the silicone in tray i, 0 to 1 */
    fill: (i: number, level: number): void => fills[i]?.(level),
    /** 0: the spare cover lies in its tray, 1: it is loose up to its other edge */
    peel: (amount: number): void => {
      if (amount === peeled) return
      peeled = amount
      peel(amount)
      cover.follow(back)
      nubs.follow(front)
    },
  }
}
