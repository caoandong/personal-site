// What the software part of the page consists of. The page, the texts to copy for an agent and the file to download are all made of this.
import { computer } from './chapters/computer'
import { card } from './chapters/card'
import { firstStart } from './chapters/first-start'
import { install } from './chapters/install'
import { phone } from './chapters/phone'
import { check } from './chapters/check'
import { later } from './chapters/later'
import { develop } from './chapters/develop'

export type Os = 'win' | 'mac'
export type Tool = 'trae' | 'claude' | 'codex' | 'other'
export type Setup = { os: Os; tool: Tool }

export type PerOs<T> = Record<Os, T>
export type PerTool<T> = Record<Tool, T>
/** The same for everybody, or different for every computer or every agent. */
export type By<T> = T | PerOs<T> | PerTool<T>

/** A button in a step. */
export type Link = {
  label: string
  note?: string
  href: By<string>
  /** the name under which it is saved, if it lies on this site */
  file?: string
  only?: Os
}

/** What an agent has to know about a step. */
export type Help = {
  /** what is true afterwards */
  goal: string
  /** what it does by itself, and what it leaves to the person */
  does: string
  run?: Partial<PerOs<string>>
  /** how it finds out that the step has worked */
  check: string
  checkRun?: Partial<PerOs<string>>
  /** what somebody may see, and what helps */
  faults?: [see: string, cure: string][]
}

export type Step = {
  /** its name in the address and for its picture. It never changes */
  key: string
  title: By<string>
  /** `agent`: it can do this step alone */
  who: 'you' | 'agent'
  /** paragraphs, one per line. `*…*` is what matters most */
  text: By<string>
  ok: By<string>
  care?: By<string>
  /** the other computer goes past this step */
  only?: Os
  links?: Link[]
  /** a clock for so many minutes */
  minutes?: number
  /** a choice that is made here */
  choose?: 'os' | 'tool'
  /** something else than the step's own words to copy here */
  copy?: 'first-words' | 'report'
  /** what can be seen in the picture, for those who cannot see it */
  picture: By<string>
  help: Help
}

export type Chapter = {
  letter: string
  /** its place in the address */
  id: string
  title: string
  time: string
  text: string
  /** what has to lie on the table */
  needs?: string
  /** how an agent goes about the whole chapter */
  agent: string
  /** the same as commands, if it can do most of it alone */
  run?: PerOs<string>
  steps: Step[]
}

export const CHAPTERS: Chapter[] = [
  computer,
  card,
  firstStart,
  install,
  phone,
  check,
  later,
  develop,
]

export const isPerOs = <T>(value: By<T>): value is PerOs<T> =>
  typeof value === 'object' && value !== null && 'win' in value

const isPerTool = <T>(value: By<T>): value is PerTool<T> =>
  typeof value === 'object' && value !== null && 'trae' in value

export function pick<T>(value: By<T>, { os, tool }: Setup): T {
  if (isPerOs(value)) return value[os]
  if (isPerTool(value)) return value[tool]
  return value as T
}

/** Its number on the page, like B7. */
export const numberOf = (chapter: Chapter, i: number) =>
  `${chapter.letter}${i + 1}`

export const chapterOf = (letter: string) => {
  const found = CHAPTERS.find((chapter) => chapter.letter === letter)
  if (!found) throw new Error(`no chapter ${letter}`)
  return found
}

export const OS_NAMES: PerOs<string> = { win: 'Windows', mac: 'Mac' }
export const TOOL_NAMES: PerTool<string> = {
  trae: 'TRAE',
  claude: 'Claude',
  codex: 'Codex',
  other: '别的',
}
