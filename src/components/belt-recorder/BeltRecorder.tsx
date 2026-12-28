import { Stagger } from '@/components/AnimateIn'
import { Chapters } from '@/components/device-guide/Chapters'
import { Contents } from '@/components/device-guide/Contents'
import data from '@/components/device-guide/data/belt.json'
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

export function BeltRecorder() {
  return (
    <Page licenses="/writing/belt-recorder/licenses.txt">
      <Stage
        name="tour"
        label="腰带记录仪的三维模型，可以拖动旋转"
        still={{ day, night }}
      >
        <Beat>
          <Stagger>
            <h1>{guide.title}</h1>
            <p>系在腰上，录下夹爪和手套的数据。</p>
            <Note>{guide.state.join('')}</Note>
          </Stagger>
        </Beat>
        {TOUR.map(({ title, text, note }) => (
          <Beat key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
            {note && <Note>{note}</Note>}
          </Beat>
        ))}
      </Stage>

      <Contents
        chapters={guide.chapters}
        pdf={download('/writing/belt-recorder/guide.pdf')}
        more={[
          {
            label: '零件清单（表格）',
            file: download('/writing/belt-recorder/parts.csv'),
          },
        ]}
      />
      <Chapters chapters={before} />

      <Stage name="assembly" label="组装动画，可以拖动旋转">
        <Beat>
          <h2>组装，一共 {guide.steps.length}&nbsp;步</h2>
          <p>先装腰带盒，再装集线盒，最后穿腰带。</p>
        </Beat>
        <Steps chapters={assembly} steps={guide.steps} />
        <Beat>
          <h2>装好了</h2>
          <p>接着连手机，录一分钟试试。</p>
        </Beat>
      </Stage>

      <Chapters chapters={after} />
      <Model motions={motions} />
    </Page>
  )
}
