import { Stagger } from '@/components/AnimateIn'
import { Chapters } from '@/components/device-guide/Chapters'
import { Contents } from '@/components/device-guide/Contents'
import { download } from '@/components/device-guide/download'
import { byTitle, divide } from '@/components/device-guide/guide'
import { Note, Page } from '@/components/device-guide/Page'
import { Beat, Stage, Steps } from '@/components/device-guide/Stage'
import { chapterOf } from '@/components/software-guide/guide'
import {
  ChapterView,
  SoftwareOpening,
  SoftwareStart,
} from '@/components/software-guide/SoftwareGuide'
import { Bar } from './Bar'
import { TOUR } from './copy'
import { guide } from './guide'
import { Model } from './Model'
import { STEPS } from './steps'
import night from './still-dark.webp'
import day from './still.webp'

const { before, assembly, after } = divide(guide)
const [first, ...prepare] = before
/** what somebody needs every day, and after it what to look up */
const daily = after.findIndex(({ id }) => id === 'data') + 1

/** chapters of small steps with a picture each, for the contents */
const drawn = (letters: string) =>
  [...letters].map(chapterOf).map(({ id, letter, title }) => ({
    id,
    title: `${letter} ${title}`,
  }))

if (byTitle(guide, STEPS).some((motion, i) => motion !== i))
  throw new Error(`${guide.title}: the steps have changed their order`)

export function HeadRecorder() {
  return (
    <Page licenses="/writing/fisheye-head-recorder/licenses.txt" bar={<Bar />}>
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
            <SoftwareOpening />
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
        chapters={[
          first,
          { id: 'software', title: '先装软件' },
          ...drawn('ABCDE'),
          ...prepare,
          ...assembly,
          ...drawn('F'),
          ...after.slice(0, daily),
          ...drawn('G'),
          ...after.slice(daily),
          ...drawn('H'),
        ]}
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
      <Chapters chapters={[first]} />

      <SoftwareStart />
      {[...'ABCDE'].map((letter) => (
        <ChapterView key={letter} letter={letter} />
      ))}

      <Chapters chapters={prepare} />

      <Stage name="assembly" label="组装动画，可以拖动旋转">
        <Beat>
          <h2>组装，一共 {guide.steps.length} 步</h2>
          <p>先焊电子件，再装前盒和后盒，最后穿头带。</p>
        </Beat>
        <Steps chapters={assembly} steps={guide.steps} />
        <Beat>
          <h2>装好了</h2>
          <p>接着验收：开机，看画面，录一分钟。</p>
          <Note>它不防水。从 1.2 m 高摔到硬地上，前盒很可能会坏。</Note>
        </Beat>
      </Stage>

      <ChapterView letter="F" />
      <Chapters chapters={after.slice(0, daily)} />
      <ChapterView letter="G" />
      <Chapters chapters={after.slice(daily)} />
      <ChapterView letter="H" />
      <Model />
    </Page>
  )
}
