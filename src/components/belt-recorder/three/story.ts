import { smooth, span } from '../../fisheye-head-recorder/three/ease'
import {
  between,
  type Stage,
  type View,
} from '../../fisheye-head-recorder/three/stage'
import { place, playing } from '../../fisheye-head-recorder/three/story'
import { blend, type Device } from './device'
import { type Look, lookAt, momentOf, type Scene } from './scenes'

/** A story is a row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2 */
export interface Story {
  readonly show: (q: number) => void
  /** works out from where every scene is seen, one after another. Each takes a moment */
  readonly views: Iterable<View>
}

/** Draws the scene at q. The end of one scene turns into the beginning of the next one, or the one picture goes before the other comes */
export const tell = (
  device: Device,
  stage: Stage,
  scenes: readonly Scene[]
): Story => {
  const known = new Map<Look, View>()
  const viewOf = (scene: Scene, look: Look): View => {
    const old = known.get(look)
    if (old) return old
    const made = lookAt(device, scene, look)
    known.set(look, made)
    return made
  }
  const viewAt = (scene: Scene, p: number): View => {
    const [first, ...later] = scene.looks
    if (!first) throw new Error('a scene has to be seen from somewhere')
    return later.reduce(
      (view, look) => {
        const [from, to] = look.when ?? [0, 1]
        const s = smooth(span(p, from, to))
        if (s === 0) return view
        return s === 1
          ? viewOf(scene, look)
          : between(view, viewOf(scene, look), s)
      },
      viewOf(scene, first)
    )
  }

  return {
    show: (q) => {
      const { scene, next, pass } = place(q, scenes.length)
      const [here, there] = [scenes[scene]!, scenes[next]!]
      const p = playing(q, scene)
      const [now, then] = [momentOf(here, p), momentOf(there, 0)]
      if (pass > 0 && there.cut) {
        const first = pass < 0.5
        const view = first ? viewAt(here, 1) : viewAt(there, 0)
        device.set(first ? now : then)
        stage.look(view)
        stage.fade(smooth(Math.abs(2 * pass - 1)))
        return
      }
      const s = smooth(pass)
      const from = viewAt(here, p)
      const to = s ? viewAt(there, 0) : from
      // while everything turns, nothing new comes
      const late = from.turn.angleTo(to.turn) > 1 ? 0.6 : 0.3
      device.set(s ? blend(now, then, s, late) : now)
      stage.look(s ? between(from, to, s) : from)
      stage.fade(1)
    },
    views: {
      *[Symbol.iterator]() {
        for (const scene of scenes)
          for (const look of scene.looks) yield viewOf(scene, look)
      },
    },
  }
}
