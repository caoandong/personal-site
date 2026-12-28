// All of the page besides the software, as text for the file that an agent reads. Line drawings and the animation stay on the page.
import {
  divide,
  type Block,
  type Chapter,
} from '@/components/device-guide/guide'
import { PAGE } from '@/components/software-guide/pack'
import { guide } from './guide'

const CODES: Readonly<Record<string, string>> = {
  '&nbsp;': ' ',
  '\u00a0': ' ',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&#39;': "'",
  '&amp;': '&',
}
/** no marks that tell a browser where a line may end, and no codes */
const decode = (text: string) =>
  text
    .replace(/[\u200b\u2060]/g, '')
    .replace(/&(?:nbsp|lt|gt|quot|#39|amp);|\u00a0/g, (code) => CODES[code])

const inline = (html: string): string =>
  html
    .replace(/<svg[^]*?<\/svg>/g, '')
    // a word that stays on one line is still one word
    .replace(/<span style="white-space:nowrap">([^<]*)<\/span>/g, '$1')
    .replace(
      /<img[^>]*?src="([^"]*)"[^>]*?alt="([^"]*)"[^>]*>/g,
      (_, src: string, alt: string) => `![${alt}](${new URL(src, PAGE)}) `
    )
    .replace(
      /<a [^>]*?href="([^"]*)"[^>]*>([^]*?)<\/a>/g,
      (_, href: string, text: string) => `[${text}](${new URL(href, PAGE)})`
    )
    .replace(/<b>([^]*?)<\/b>/g, (_, text: string) =>
      text.trim() ? `**${text.trim()}** ` : ''
    )
    .replace(/<br[^>]*>|<\/?span[^>]*>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/[ \u00a0]+/g, ' ')
    .replace(/\*\* (?=[，。、；：）”？！|])/g, '**')
    .trim()

const table = (html: string): string => {
  const [head, ...rows] = [...html.matchAll(/<tr[^>]*>([^]*?)<\/tr>/g)].map(
    ([, row]) =>
      [...row.matchAll(/<t[hd][^>]*>([^]*?)<\/t[hd]>/g)].map(([, cell]) =>
        inline(cell)
          .replace(/\s*\n\s*/g, ' ')
          .replaceAll('|', '\\|')
      )
  )
  return [head, head.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.join(' | ')} |`)
    .join('\n')
}

/** every paragraph, table and picture of a text as one piece */
const pieces = (html: string): readonly string[] =>
  [
    ...html
      .replace(/<svg[^]*?<\/svg>/g, '')
      .matchAll(
        /<table[^]*?<\/table>|<h3[^]*?<\/h3>|<p[ >][^]*?<\/p>|<figure[^]*?<\/figure>/g
      ),
  ]
    .map(([part]) =>
      part.startsWith('<table')
        ? table(part)
        : part.startsWith('<h3')
          ? `### ${inline(part)}`
          : part.startsWith('<figure')
            ? `- ${inline(part)}`
            : inline(part)
    )
    .filter((part) => part.length > 2)

const block = ({ title, number, html, pictures = [] }: Block) => [
  ...(title ? [`### ${number ? `${number} ` : ''}${inline(title)}`] : []),
  ...pieces(html),
  ...pieces(pictures.map((one) => `<figure>${one}</figure>`).join('')),
]

const chapter = ({ title, blocks }: Chapter) => [
  `## ${title}`,
  ...blocks.flatMap(block),
]

const { before, assembly, after } = divide(guide)
const text = (parts: readonly string[]) =>
  parts
    .map(decode)
    .join('\n\n')
    .replace(/(^- .*)\n\n(?=- )/gm, '$1\n')

/** what comes after the software: parts, tools, soldering, and the assembly */
export const build = (): string =>
  text([
    ...before.flatMap(chapter),
    `## 组装，一共 ${guide.steps.length} 步`,
    `每一步都有三维动画，在网页上看，例如 <${PAGE}#step-5>。左右以戴着的人为准。做以前先确认 A 到 E 章已经做完，写好的存储卡在单板电脑里。`,
    ...guide.steps.flatMap((step) => {
      const starts = assembly.find(({ steps }) => steps?.[0] === step.number)
      return [
        ...(starts
          ? [`**从这里开始做${starts.title}**`, ...starts.blocks.flatMap(block)]
          : []),
        `### 组装第 ${step.number} 步 ${inline(step.title)}`,
        ...pieces(step.html),
        ...(step.more ?? []).flatMap(block),
      ]
    }),
  ])

/** what comes after the acceptance test. The table of that test is made from the same list as the page's */
export const daily = (): string =>
  text(after.filter(({ id }) => id !== 'record').flatMap(chapter))
