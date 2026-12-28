import { Stagger } from '@/components/AnimateIn'
import { Chapters, Text } from '@/components/device-guide/Chapters'
import { Contents } from '@/components/device-guide/Contents'
import data from '@/components/device-guide/data/glove.json'
import { download } from '@/components/device-guide/download'
import { byTitle, divide, type Guide } from '@/components/device-guide/guide'
import { Note, Page } from '@/components/device-guide/Page'
import { Beat, Stage, Steps } from '@/components/device-guide/Stage'
import { TOUR } from './copy'
import { Model } from './Model'
import { MOTION_OF } from './steps'
import night from './still-dark.webp'
import day from './still.webp'

const guide: Guide = data
const { before, assembly, after } = divide(guide)
const motions = byTitle(guide, MOTION_OF)
/** how the loading cable is wired is clearer in a drawing than in a model */
const drawn = guide.steps
  .filter((_, i) => motions[i] === 'cable')
  .map(({ number }) => number)

export function TouchGlove() {
  return (
    <Page licenses="/writing/touch-glove/licenses.txt">
      <Stage
        name="tour"
        label="手套的三维模型，可以拖动旋转"
        still={{ day, night }}
      >
        <Beat>
          <Stagger>
            <h1>{guide.title}</h1>
            <p>戴在手上，记录手碰到了哪里，压得多重。</p>
            <Note>{guide.state.join('')}</Note>
          </Stagger>
        </Beat>
        {TOUR.map(({ title, text }) => (
          <Beat key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </Beat>
        ))}
      </Stage>

      <Contents
        chapters={guide.chapters}
        pdf={download('/writing/touch-glove/guide.pdf')}
        more={[
          {
            label: '零件清单（表格）',
            file: download('/writing/touch-glove/parts.csv'),
          },
        ]}
      />
      <Chapters chapters={before} />

      <Stage name="assembly" label="组装动画，可以拖动旋转">
        {assembly.map(({ id, title, blocks }) => (
          <Beat key={id} id={id}>
            <h2>{title}</h2>
            <Text blocks={blocks} />
          </Beat>
        ))}
        <Steps chapters={assembly} steps={guide.steps} drawn={drawn} />
      </Stage>

      <Chapters chapters={after} />
      <Model motions={motions} />
    </Page>
  )
}
