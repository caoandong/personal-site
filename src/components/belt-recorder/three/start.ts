import type { Object3D } from 'three'
import {
  idle,
  play,
  type Open,
  type Player,
} from '@/components/device-guide/play'
import { makeStage } from '../../fisheye-head-recorder/three/stage'
import type { Motion } from '../steps'
import { buildBelt, type Device, loadBelt } from './device'
import { makeScenes, type Scene } from './scenes'
import { type Story, tell } from './story'
import { makeEnds, makeTour } from './tour'

/** While nothing else is going on, every view is worked out, so that nothing stutters when it comes. The next picture puts the parts right again */
const prepare = async (
  { views }: Story,
  { signal }: AbortController
): Promise<void> => {
  await idle()
  for (const view of views) {
    if (signal.aborted || !view) return
    await idle()
  }
}

const open =
  (
    parts: Promise<readonly Object3D[]>,
    scenes: (device: Device) => readonly Scene[]
  ): Open =>
  async (place, wake) => {
    const device = buildBelt(await parts)
    const stage = makeStage(place, wake)
    stage.holder.add(device.kit.root)
    const story = tell(device, stage, scenes(device))
    const over = new AbortController()
    prepare(story, over).catch(console.error)
    let last = 0
    return {
      draw: (q) => {
        stage.relax(Math.min(1, Math.abs(q - last) * 3))
        last = q
        story.show(q)
        stage.draw()
        return false
      },
      fit: (area) => {
        stage.frame(area)
        stage.resize()
      },
      night: (on) => {
        device.kit.night(on)
        stage.night(on)
      },
      stop: () => {
        over.abort()
        device.drop()
        stage.stop()
      },
    }
  }

/** Starts the two pictures of the page. motions: what the model does in every step of the guide */
export const start = (
  page: HTMLElement,
  motions: readonly Motion[]
): Player => {
  const parts = loadBelt()
  return play(page, {
    tour: open(parts, makeTour),
    assembly: open(parts, (device) => {
      const scenes = makeScenes(device)
      const { first, last } = makeEnds(device)
      return [first, ...motions.map((motion) => scenes[motion]), last]
    }),
  })
}
