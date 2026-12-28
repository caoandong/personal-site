import { BackSide, Group, InstancedMesh, Matrix4, Mesh, Vector3 } from 'three'
import {
  type Coat,
  knitCoat,
  LOOKS,
  makePiece,
  nearestOnly,
  type Piece,
  plain,
} from './coats'
import { type Line, makeBundle, makeCord, makeSeam, type Way } from './line'
import { data, frameOf, type Model, wayOf } from './model'
import { PADS, solid, type Who } from './pad'
import { makeStrap } from './strap'
import { makeStrip, type Strip, worn } from './strip'

export const WHO = [
  'thumb',
  'index',
  'middle',
  'ring',
  'little',
  'palm-upper',
  'palm-heel',
] as const satisfies readonly Who[]

/** wires of the cables from the pads to the box, by the contacts of their plug: ground, D+, D−, 5 V */
export const SMALL = [
  'wire-black',
  'wire-red',
  'wire-blue',
  'wire-yellow',
] as const

/** Everything that is seen. A piece has a name of up to three parts: what it is, whose, and which one, for example cap_index_0 */
export interface Kit {
  readonly root: Group
  readonly pieces: ReadonlyMap<string, Piece>
  readonly strips: ReadonlyMap<Who, Strip>
  readonly lines: ReadonlyMap<string, Line>
  /** how the lines run on the finished glove */
  readonly ways: ReadonlyMap<string, Way>
  readonly box: Matrix4
  readonly add: (name: string, piece: Piece) => void
  readonly addLine: (name: string, line: Line, way?: Way) => void
  readonly night: (on: boolean) => void
}

/** all parts of a shape, each in its own look */
export const dressed = (
  { shapes }: Model,
  name: string
): readonly { readonly coat: Coat; readonly mesh: Mesh }[] => {
  const looks = shapes.get(name)
  if (!looks) throw new Error(`${name} is missing`)
  return [...looks].map(([look, shape]) => {
    const coat = plain(LOOKS[look as keyof typeof LOOKS])
    // some shapes know how much light reaches their inside
    coat.material.vertexColors = shape.hasAttribute('color')
    return { coat, mesh: solid(new Mesh(shape, coat.material)) }
  })
}
export const pieceOf = (model: Model, name: string, at?: Matrix4): Piece => {
  const parts = dressed(model, name)
  const inner = new Group().add(...parts.map(({ mesh }) => mesh))
  if (at) inner.applyMatrix4(at)
  return makePiece(
    new Group().add(inner),
    parts.map(({ coat }) => coat)
  )
}

/** side of the plug of a cable, on the finished glove */
export const sideOf = (who: Who): Vector3 => {
  const pad = PADS.find((one) => one.who === who && one.k === 0)
  return new Vector3().setFromMatrixColumn(frameOf(pad?.frame ?? []), 0)
}
/** the plug in its socket, measured from the chip */
export const PLUGGED = new Vector3(
  0,
  (data.plug[0] ?? 0) - 1.7,
  data.film + 0.45
)

const glove = (model: Model): Piece => {
  const looks = model.shapes.get('knit')
  const [knit, hem] = [looks?.get('knit'), looks?.get('hem')]
  if (!knit || !hem) throw new Error('the glove is missing')
  const [cloth, lining, edge] = [
    knitCoat(0x94979c, 0x85888d),
    knitCoat(0x7f8287, 0x6f7276),
    plain(LOOKS.hem),
  ]
  lining.material.side = BackSide
  const inside = new Mesh(knit, lining.material)
  inside.receiveShadow = true
  return nearestOnly(
    makePiece(
      new Group().add(
        solid(new Mesh(knit, cloth.material)),
        inside,
        solid(new Mesh(hem, edge.material))
      ),
      [cloth, lining, edge]
    )
  )
}

export const buildKit = (model: Model): Kit => {
  const pieces = new Map<string, Piece>()
  const strips = new Map<Who, Strip>()
  const lines = new Map<string, Line>()
  const ways = new Map<string, Way>()
  const root = new Group()
  const box = frameOf(data.box)
  const add = (name: string, piece: Piece): void => {
    pieces.set(name, piece)
    root.add(piece.group)
  }
  const addLine = (name: string, line: Line, way?: Way): void => {
    add(name, line)
    lines.set(name, line)
    if (way) ways.set(name, way)
  }

  add('glove', glove(model))
  for (const who of WHO) {
    const strip = makeStrip(model, who)
    strips.set(who, strip)
    strip.set(worn(strip))
    root.add(strip.root)
    for (const [name, piece] of strip.pieces) pieces.set(name, piece)
    for (const pad of strip.pads) {
      const seams: readonly string[] =
        data.threads[pad.name as keyof typeof data.threads]
      addLine(
        `thread_${pad.name}`,
        makeSeam(seams.map(wayOf), plain(LOOKS.thread))
      )
    }
    const way = wayOf(data.cables[who])
    addLine(`cable_${who}`, makeBundle(way, sideOf(who), SMALL), way)
    add(
      `plug_${who}`,
      pieceOf(
        model,
        'plug',
        (strip.pads[0]?.home ?? new Matrix4())
          .clone()
          .multiply(new Matrix4().makeTranslation(PLUGGED))
      )
    )
  }

  add('shield', pieceOf(model, 'shield'))
  addLine(
    'thread_shield',
    makeSeam(data.threads.shield.map(wayOf), plain(LOOKS.thread))
  )
  for (const name of ['sleeve', 'front']) add(name, pieceOf(model, name, box))
  const usb = wayOf(data.usb)
  addLine('usb', makeCord(usb, 1.75, plain(LOOKS.black), 16), usb)
  addLine('strap', makeStrap(plain(LOOKS.strap)))

  return {
    root,
    pieces,
    strips,
    lines,
    ways,
    box,
    add,
    addLine,
    night: (on) => {
      for (const piece of pieces.values()) piece.night(on)
    },
  }
}

/** frees what the kit holds on the graphics card. Shared shapes are sent there again when another kit needs them */
export const dropKit = (kit: Kit): void => {
  kit.root.removeFromParent()
  kit.root.traverse((item) => {
    if (!(item instanceof Mesh)) return
    const { material } = item
    for (const one of Array.isArray(material) ? material : [material])
      one.dispose()
    item.geometry.dispose()
    if (item instanceof InstancedMesh) item.dispose()
  })
}
