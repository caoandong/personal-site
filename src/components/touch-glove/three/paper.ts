import { BufferAttribute, Group, Mesh } from 'three'
import { LOOKS, makePiece, paperCoat, plain } from './coats'
import { makeFilm, makeSheet } from './film'
import type { Kit } from './kit'
import { data, frameOf, type Model, shapeOf } from './model'
import { PADS } from './pad'

/** The paper pattern: the same 17 pieces, printed on a sheet of paper, cut to length and laid round the hand */
export interface Paper {
  readonly who: string
  readonly k: number
  /** closed when its end hangs straight down */
  readonly hang: number
  readonly bend: (closed: number) => void
}

const [WIDE = 1, LONG = 1] = data.paper.size

export const layPaper = (kit: Kit, model: Model): readonly Paper[] =>
  PADS.map(({ who, k, where, cut, net, frame, name }) => {
    const film = makeFilm(where, net)
    const flat = shapeOf(model, `pad_${where}_${cut}`)
    const from = flat.getAttribute('position')
    const [x = 0, y = 0] = data.paper.at[name as keyof typeof data.paper.at]
    const uv = new Float32Array(2 * from.count)
    for (let i = 0; i < from.count; i++)
      uv.set([(x + from.getX(i)) / WIDE, (y + from.getY(i)) / LONG], 2 * i)
    const [printed, blank] = [
      paperCoat(model.pictures.paper),
      plain(LOOKS.white),
    ]
    const front = makeSheet(flat, 0.06)
    front.shape.setAttribute('uv', new BufferAttribute(uv, 2))
    const back = makeSheet(flat, -0.06, { down: true })
    const inner = new Group().add(
      ...(
        [
          [front, printed],
          [back, blank],
        ] as const
      ).map(([{ shape }, { material }]) => {
        const mesh = new Mesh(shape, material)
        mesh.castShadow = mesh.receiveShadow = true
        mesh.frustumCulled = false
        return mesh
      })
    )
    inner.applyMatrix4(frameOf(frame))
    kit.add(
      `paper_${name}`,
      makePiece(new Group().add(inner), [printed, blank])
    )
    let last = -1
    return {
      who,
      k,
      hang: film.hang,
      bend: (closed) => {
        if (closed === last) return
        last = closed
        film.bend(closed)
        front.follow(film)
        back.follow(film)
      },
    }
  })
