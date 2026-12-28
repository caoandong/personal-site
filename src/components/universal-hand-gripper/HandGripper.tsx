import { Stagger } from '@/components/AnimateIn'
import { Chapters } from '@/components/device-guide/Chapters'
import { Contents } from '@/components/device-guide/Contents'
import metal from '@/components/device-guide/data/gripper-metal.json'
import piper from '@/components/device-guide/data/gripper-piper.json'
import yam from '@/components/device-guide/data/gripper-yam.json'
import { download } from '@/components/device-guide/download'
import {
  byTitle,
  divide,
  type Chapter,
  type Guide,
} from '@/components/device-guide/guide'
import { Note, Page } from '@/components/device-guide/Page'
import { Beat, Stage, Steps } from '@/components/device-guide/Stage'
import { Arms } from './Arms'
import css from './arms.module.css'
import { TOUR } from './copy'
import { Model } from './Model'
import { SHOWN } from './steps'
import night from './still-dark.webp'
import day from './still.webp'
import { TOOLS, type Tool } from './tools'

const FILES = '/writing/universal-hand-gripper'
const GUIDES: Readonly<Record<Tool, Guide>> = { piper, metal, yam }

/** something for every guide */
const each = <T,>(make: (tool: Tool) => T): Readonly<Record<Tool, T>> => ({
  piper: make('piper'),
  metal: make('metal'),
  yam: make('yam'),
})
const parts = each((tool) => divide(GUIDES[tool]))
const shown = each((tool) => byTitle(GUIDES[tool], SHOWN[tool]))
const titles = each((tool) =>
  GUIDES[tool].steps.map(({ title }, i) =>
    shown[tool][i] === 'model' ? title : null
  )
)

/** The same chapters of the three guides. One that is the same in all of them stands there once, with the addresses that it has in each */
function Shared({ of }: { of: 'before' | 'after' }) {
  const first = parts[TOOLS[0]][of]
  return first.map((chapter, i) => {
    const all = TOOLS.map((tool): readonly [Tool, Chapter] => {
      const same = parts[tool][of][i]
      if (same?.id !== chapter.id)
        throw new Error(`${tool} has another chapter than ${chapter.id}`)
      return [tool, same]
    })
    const text = JSON.stringify(chapter)
    return all.every(([, same]) => JSON.stringify(same) === text) ? (
      <Alone key={chapter.id} chapter={chapter} />
    ) : (
      all.map(([tool, own]) => (
        <Chapters key={`${own.id}-${tool}`} chapters={[own]} of={tool} />
      ))
    )
  })
}

function Alone({ chapter }: { chapter: Chapter }) {
  return (
    <>
      {TOOLS.map((tool) => (
        <div key={tool} id={`${chapter.id}-${tool}`} className={css.address} />
      ))}
      <Chapters chapters={[chapter]} />
    </>
  )
}

export function HandGripper() {
  return (
    <Page licenses={`${FILES}/licenses.txt`}>
      <Arms>
        <Stage
          name="tour"
          label="夹爪的三维模型，可以拖动旋转"
          still={{ day, night }}
        >
          <Beat>
            <Stagger>
              <h1>{piper.title}</h1>
              <p>拿在手里做动作，录下来，机械臂照着学。</p>
              <Note>
                {TOOLS.map((tool) => (
                  <span key={tool} data-of={tool}>
                    {GUIDES[tool].state.join('')}
                  </span>
                ))}
              </Note>
            </Stagger>
          </Beat>
          {TOUR.map(({ title, text }) => (
            <Beat key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </Beat>
          ))}
        </Stage>

        {TOOLS.map((tool) => (
          <Contents
            key={tool}
            of={tool}
            chapters={GUIDES[tool].chapters}
            pdf={download(`${FILES}/${tool}.pdf` as const)}
            more={[
              {
                label: '零件清单（表格）',
                file: download(`${FILES}/${tool}-parts.csv` as const),
              },
            ]}
          />
        ))}
        <Shared of="before" />

        {TOOLS.map((tool) => (
          <div key={tool} className={css.assembly} data-of={tool}>
            <Stage name={`assembly-${tool}`} label="组装动画，可以拖动旋转">
              <Beat id={`assembly-${tool}`}>
                <h2>组装，一共 {GUIDES[tool].steps.length} 步</h2>
                <p>先做触摸板和电子件，再装夹指和手柄，最后装爪头和相机。</p>
              </Beat>
              <Steps
                chapters={parts[tool].assembly}
                steps={GUIDES[tool].steps}
                of={tool}
                drawn={GUIDES[tool].steps
                  .filter((_, i) => shown[tool][i] === 'drawing')
                  .map(({ number }) => number)}
              />
              <Beat id={`done-${tool}`}>
                <h2>装好了</h2>
                <p>慢慢开合几次，要顺滑，没有响声。接着测试和标定。</p>
              </Beat>
            </Stage>
          </div>
        ))}

        <Shared of="after" />
        <Model titles={titles} />
      </Arms>
    </Page>
  )
}
