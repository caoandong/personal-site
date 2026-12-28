import { play, type Open, type Player } from '@/components/device-guide/play'
import { assembly } from './assembly'
import { buildKit, dropKit, loadFile, type Kit } from './kit'
import { buildLab } from './lab'
import { makeStage, type Stage } from './stage'
import type { Story } from './story'
import { tour, type Extras } from './tour'

/** a picture of the device that tells one of the two stories */
const opens =
  (
    device: ReturnType<typeof loadFile>,
    tell: (kit: Kit, stage: Stage) => Story,
    extras: Extras = {}
  ): Open =>
  async (place, wake) => {
    const { scene } = await device
    const stage = makeStage(place, wake)
    const kit = buildKit(scene.children)
    const story = tell(kit, stage)
    stage.holder.add(kit.root)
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
        for (const part of [kit, extras.straps, extras.lab, stage])
          part?.night(on)
      },
      stop: () => {
        dropKit(kit)
        if (extras.straps) dropKit(extras.straps)
        extras.lab?.stop()
        stage.stop()
      },
    }
  }

/** Starts the two pictures of the page: the tour and the assembly */
export const start = (page: HTMLElement): Player => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const device = loadFile('device')
  const extras: Extras = {}
  let dark = false
  let over = false

  /** The person at the bench and the straps for other heads are large files. They come when both pictures stand */
  const more = async (stage: Stage, wake: () => void): Promise<void> => {
    const [lab, strap] = await Promise.all([loadFile('lab'), loadFile('strap')])
    if (over) return
    extras.straps = buildKit(strap.scene.children)
    extras.lab = buildLab(lab, stage.renderer)
    extras.straps.night(dark)
    extras.lab.night(dark)
    stage.holder.add(extras.straps.root, extras.lab.outside)
    wake()
  }

  let first: (() => Promise<void>) | undefined
  const player = play(page, {
    tour: (place, wake) =>
      opens(
        device,
        (kit, stage) => {
          first = () => more(stage, wake)
          return tour(kit, stage, extras, calm)
        },
        extras
      )(place, wake),
    assembly: async (place, wake) => {
      const show = await opens(device, assembly)(place, wake)
      first?.().catch(console.error)
      return show
    },
  })
  return {
    night: (on) => {
      dark = on
      player.night(on)
    },
    stop: () => {
      over = true
      player.stop()
    },
  }
}
