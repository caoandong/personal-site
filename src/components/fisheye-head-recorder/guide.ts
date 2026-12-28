import data from '@/components/device-guide/data/recorder.json'
import type { Guide } from '@/components/device-guide/guide'

/** These chapters stand on the page as small steps with a picture each: A to E of software-guide */
const DRAWN: readonly string[] = ['system', 'phone']

/** The guide is written for the PDF, where they are chapters of text. On the page they have letters, and they come first */
const NAMES: readonly (readonly [pdf: RegExp, page: string])[] = [
  [
    /(<tr><td[^>]*>)一 先试，先量(.*?<\/tr>)(<tr><td[^>]*>)二 写系统(.*?<\/tr>)/g,
    '$3一 装软件，<a href="#software">A 到 E 章</a>$4$1二 <a href="#check">先试，先量</a>$2',
  ],
  [
    /先看后面的“准备软件包”和“检查页”，再回来做。/g,
    '先看后面的<a href="#check-page">“检查页”</a>，再回来做。',
  ],
  [
    /先做“写入系统”那一章。/g,
    '先做 <a href="#firmware">B</a> 到 <a href="#install">D 章</a>。',
  ],
  [
    /先做完前面的“写入系统”，/g,
    '先装好软件，就是 <a href="#software">A 到 E 章</a>，',
  ],
  [
    /照“写入系统”写好新卡，做到“写到存储卡”为止/g,
    '照 <a href="#firmware">B 章</a>写好新卡',
  ],
  [/再从“打开安装工具”往下做一遍/g, '再从 <a href="#d1">D1</a> 往下做一遍'],
]

const told: Guide = data
const words = <Part extends { readonly html: string }>(part: Part): Part => ({
  ...part,
  html: NAMES.reduce((text, [pdf, page]) => text.replace(pdf, page), part.html),
})

/** the guide without those chapters */
export const guide: Guide = {
  ...told,
  chapters: told.chapters
    .filter(({ id }) => !DRAWN.includes(id))
    .map((chapter) => ({ ...chapter, blocks: chapter.blocks.map(words) })),
  steps: told.steps.map((step) => ({
    ...words(step),
    more: step.more?.map(words),
  })),
}

// a text that names a chapter which is not there, or a name that is not in the text any more: the build stops here
const texts = ({ chapters, steps }: Guide): readonly string[] => [
  ...chapters.flatMap(({ blocks }) => blocks.map(({ html }) => html)),
  ...steps.flatMap(({ html, more = [] }) => [html, ...more.map((m) => m.html)]),
]
const before = texts(told)
const problems = [
  ...NAMES.filter(([pdf]) => before.every((text) => text.search(pdf) < 0)).map(
    ([pdf]) => `the guide does not say ${pdf.source} any more`
  ),
  ...told.chapters
    .filter(({ id }) => DRAWN.includes(id))
    .filter(({ title }) => texts(guide).some((t) => t.includes(`“${title}”`)))
    .map(({ title }) => `the guide still names the chapter “${title}”`),
]
if (problems.length) throw new Error(`${guide.title}: ${problems.join(', ')}`)
