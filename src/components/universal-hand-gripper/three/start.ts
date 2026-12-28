import {
  idle,
  play,
  type Open,
  type Player,
  type Show,
} from '@/components/device-guide/play'
import { TOOLS, type Tool } from '../tools'
import { assembly } from './assembly'
import {
  buildKit,
  dropKit,
  type Kit,
  loadRobot,
  loadTool,
  together,
} from './parts'
import { makeRig, type Rig } from './rig'
import { makeStage, type Area, type Stage } from './stage'
import { type Scene, type Story, tell } from './story'
import { tour } from './tour'

/** the titles of the steps of a guide, null where a drawing stands in the place of the model */
export type Titles = Readonly<Record<Tool, readonly (string | null)[]>>

/** While nothing else is going on, every view is worked out and every part is made ready, solid and half faded, so that nothing stutters when it comes. The next picture puts the parts right again */
const prepare = async (
  rig: Rig,
  { views }: Story,
  stage: Stage,
  { signal }: AbortController
): Promise<void> => {
  await idle()
  // one view a time
  const all = views[Symbol.iterator]()
  while (!all.next().done) {
    if (signal.aborted) return
    await idle()
  }
  let count = 0
  for (const name of rig.names) {
    if (count++ % 6 === 0) await idle()
    if (signal.aborted) return
    const look = rig.look(name)
    const { group } = rig.kit.bodies.get(name) ??
      rig.cables.ropes.get(name) ?? { group: undefined }
    if (!look || !group) continue
    for (const alpha of [0.5, 1]) {
      look.fade(alpha)
      stage.prepare(group)
    }
  }
}

/** a tool on its stage */
interface Play {
  readonly tool: Tool
  readonly kit: Kit
  readonly story: Story
  readonly over: AbortController
}

/** A picture that is made when it is wanted, and shows another tool when the page does.
 *  wanted: the tool it has to show now, undefined: none, it gives its place back */
const picture = (
  place: HTMLElement,
  wake: () => void,
  wanted: () => Tool | undefined,
  make: (tool: Tool) => Promise<Kit>,
  scenes: (rig: Rig) => readonly Scene[]
): Show & { readonly look: () => Promise<void> } => {
  let stage: Stage | undefined
  let now: Play | undefined
  let coming: Tool | undefined
  let area: Area | undefined
  let dark = false
  let last = 0
  let begin = 0

  const drop = (): void => {
    now?.over.abort()
    if (now) dropKit(now.kit)
    now = undefined
  }
  const shade = (hidden: boolean): void => {
    const canvas = place.querySelector('canvas')
    if (canvas) canvas.style.opacity = hidden ? '0' : ''
  }
  const look = async (): Promise<void> => {
    const tool = wanted()
    if (!tool) {
      coming = undefined
      drop()
      stage?.stop()
      stage = undefined
      return
    }
    if (tool === now?.tool || tool === coming) return
    coming = tool
    // the old one fades while the new one is loaded
    const faded = now ? new Promise((done) => setTimeout(done, 420)) : undefined
    shade(true)
    const kit = await make(tool)
    await faded
    if (coming !== tool) return dropKit(kit)
    coming = undefined
    drop()
    stage ??= makeStage(place, wake)
    shade(true)
    if (area) stage.frame(area)
    stage.night(dark)
    kit.night(dark)
    stage.holder.add(kit.root)
    const rig = makeRig(tool, kit)
    const story = tell(rig, stage, scenes(rig))
    now = { tool, kit, story, over: new AbortController() }
    begin = 0
    stage.resize()
    wake()
    prepare(rig, story, stage, now.over).catch(console.error)
  }

  return {
    look,
    draw: (q, seconds) => {
      if (wanted() !== now?.tool) look().catch(console.error)
      if (!now || !stage) return false
      begin ||= seconds
      stage.relax(Math.min(1, Math.abs(q - last) * 3))
      last = q
      const live = now.story.show(q, seconds - begin)
      stage.draw()
      if (now.tool === wanted()) shade(false)
      return live
    },
    fit: (next) => {
      area = next
      stage?.frame(next)
      stage?.resize()
    },
    night: (on) => {
      dark = on
      stage?.night(on)
      now?.kit.night(on)
    },
    stop: () => {
      coming = undefined
      drop()
      stage?.stop()
      stage = undefined
    },
  }
}

/** page: carries the chosen tool as data-arm */
export const start = (page: HTMLElement, titles: Titles): Player => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const chosen = (): Tool =>
    TOOLS.find((tool) => tool === page.dataset.arm) ?? TOOLS[0]
  const changes: (() => void)[] = []
  const follow = new MutationObserver(() => changes.forEach((tell) => tell()))
  follow.observe(page, { attributes: true, attributeFilter: ['data-arm'] })

  const show =
    (
      wanted: () => Tool | undefined,
      make: (tool: Tool) => Promise<Kit>,
      scenes: (rig: Rig) => readonly Scene[]
    ): Open =>
    async (place, wake) => {
      const made = picture(place, wake, wanted, make, scenes)
      changes.push(() => made.look().catch(console.error))
      if (wanted()) await made.look()
      return made
    }

  const player = play(page, {
    tour: show(
      chosen,
      async (tool) => {
        const [own, robot] = await Promise.all([
          loadTool(tool),
          loadRobot(tool),
        ])
        return together(buildKit(own), robot)
      },
      (rig) => tour(rig, calm)
    ),
    ...Object.fromEntries(
      TOOLS.map((tool) => [
        `assembly-${tool}`,
        show(
          () => (chosen() === tool ? tool : undefined),
          async () => buildKit(await loadTool(tool)),
          (rig) => assembly(rig, titles[tool], calm)
        ),
      ])
    ),
  })
  return {
    ...player,
    stop: () => {
      follow.disconnect()
      player.stop()
    },
  }
}
