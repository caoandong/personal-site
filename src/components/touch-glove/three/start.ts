import {
  idle,
  play,
  type Open,
  type Player,
} from '@/components/device-guide/play'
import type { Motion } from '../steps'
import { assembly } from './assembly'
import { buildKit, dropKit, type Kit } from './kit'
import { loadModel, type Model } from './model'
import { makeStage, type Stage } from './stage'
import { type Scene, type Story, tell } from './story'
import { tour } from './tour'

/** While nothing else is going on, every view is worked out and every piece is made ready, solid and half faded, so that nothing stutters when it comes. The next picture puts the pieces right again */
const prepare = async (
  { pieces }: Kit,
  { views }: Story,
  stage: Stage,
  { signal }: AbortController
): Promise<void> => {
  await idle()
  for (const view of views) {
    if (signal.aborted || !view) return
    await idle()
  }
  let count = 0
  for (const { fade, group } of pieces.values()) {
    if (count++ % 4 === 0) await idle()
    if (signal.aborted) return
    for (const alpha of [0.5, 1]) {
      fade(alpha)
      stage.prepare(group)
    }
  }
}

const open =
  (scenes: (kit: Kit, model: Model, calm: boolean) => readonly Scene[]): Open =>
  async (place, wake) => {
    const model = await loadModel()
    const stage = makeStage(place, wake)
    const kit = buildKit(model)
    stage.holder.add(kit.root)
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    const story = tell(kit, stage, scenes(kit, model, calm))
    const over = new AbortController()
    prepare(kit, story, stage, over).catch(console.error)
    let last = 0
    return {
      draw: (q, seconds) => {
        stage.relax(Math.min(1, Math.abs(q - last) * 3))
        last = q
        const live = story.show(q, seconds)
        stage.draw()
        return live
      },
      fit: (area) => {
        stage.frame(area)
        stage.resize()
      },
      night: (on) => {
        kit.night(on)
        stage.night(on)
      },
      stop: () => {
        over.abort()
        dropKit(kit)
        stage.stop()
      },
    }
  }

/** motions: what the picture does in every step of the guide */
export const start = (page: HTMLElement, motions: readonly Motion[]): Player =>
  play(page, {
    tour: open(tour),
    assembly: open((kit, model) => {
      const scenes = assembly(kit, model)
      return [scenes.start, ...motions.map((motion) => scenes[motion])]
    }),
  })
