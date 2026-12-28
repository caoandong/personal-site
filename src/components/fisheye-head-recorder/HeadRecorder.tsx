import { Stagger } from '@/components/AnimateIn'
import { Chapters } from '@/components/device-guide/Chapters'
import { Contents } from '@/components/device-guide/Contents'
import data from '@/components/device-guide/data/recorder.json'
import { download } from '@/components/device-guide/download'
import { byTitle, divide, type Guide } from '@/components/device-guide/guide'
import { Note, Page } from '@/components/device-guide/Page'
import { Beat, Stage, Steps } from '@/components/device-guide/Stage'
import { TOUR } from './copy'
import { Model } from './Model'
import { STEPS } from './steps'
import night from './still-dark.webp'
import day from './still.webp'

const guide: Guide = data
const { before, assembly, after } = divide(guide)
if (byTitle(guide, STEPS).some((motion, i) => motion !== i))
  throw new Error(`${guide.title}: the steps have changed their order`)

export function HeadRecorder() {
  return (
    <Page licenses="/writing/fisheye-head-recorder/licenses.txt">
      <Stage
        name="tour"
        label="头戴记录仪的三维模型，可以拖动旋转"
        still={{ day, night }}
      >
        <Beat>
          <Stagger>
            <h1>
              四鱼眼
              <wbr />
              头戴记录仪
            </h1>
            <p>戴在头上，用四个鱼眼镜头录下双手干活的画面。</p>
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
        pdf={download('/writing/fisheye-head-recorder/guide.pdf')}
        more={[
          {
            label: '零件清单（表格）',
            file: download(
              '/writing/fisheye-head-recorder/files/shopping-list.csv'
            ),
          },
          {
            label: '图纸',
            file: download('/writing/fisheye-head-recorder/files/drawings.zip'),
          },
        ]}
      />
      <Chapters chapters={before} />

      <Stage name="assembly" label="组装动画，可以拖动旋转">
        <Beat>
          <h2>组装，一共 {guide.steps.length} 步</h2>
          <p>先焊电子件，再装前盒和后盒，最后穿头带。</p>
        </Beat>
        <Steps chapters={assembly} steps={guide.steps} />
        <Beat>
          <h2>装好了</h2>
          <p>接着连手机，录一分钟试试。</p>
          <Note>它不防水。从 1.2 m 高摔到硬地上，前盒很可能会坏。</Note>
        </Beat>
      </Stage>

      <Chapters chapters={after} />
      <Model />
    </Page>
  )
}
