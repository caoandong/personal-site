/** A guide as docs/assembly-guides/src/web.mjs writes it. The PDF is made from the same text. */
export interface Block {
  readonly kind: string
  readonly html: string
  readonly number?: number
  readonly title?: string
  readonly pictures?: readonly string[]
}

export interface Chapter {
  readonly id: string
  readonly title: string
  readonly blocks: readonly Block[]
  /** first and last step, if the steps of this chapter stand beside the 3D model */
  readonly steps?: readonly number[]
}

export interface Step {
  readonly number: number
  readonly chapter: string
  readonly title: string
  readonly html: string
  /** line drawings that say what the 3D model cannot show, as SVG */
  readonly drawing?: string
  /** a finished picture for a step that has no 3D model, as an <img> */
  readonly picture?: string
  /** what the guide says between this step and the next one */
  readonly more?: readonly Block[]
}

export interface Guide {
  readonly title: string
  readonly version: string
  readonly state: readonly string[]
  readonly chapters: readonly Chapter[]
  readonly steps: readonly Step[]
}

/** these chapters of a guide, in this order. A missing one is a mistake in the guide */
export const pick = (guide: Guide, ids: readonly string[]): Chapter[] =>
  ids.map((id) => {
    const found = guide.chapters.find((chapter) => chapter.id === id)
    if (!found) throw new Error(`${guide.title} has no chapter ${id}`)
    return found
  })

/** the chapters whose steps stand beside the 3D model, and what comes before and after them */
export const divide = (
  guide: Guide
): Readonly<Record<'before' | 'assembly' | 'after', readonly Chapter[]>> => {
  const { chapters } = guide
  const first = chapters.findIndex(({ steps }) => steps)
  const last = chapters.findLastIndex(({ steps }) => steps)
  if (first < 0) throw new Error(`${guide.title} has no assembly`)
  return {
    before: chapters.slice(0, first),
    assembly: chapters.slice(first, last + 1),
    after: chapters.slice(last + 1),
  }
}

/** What belongs to every step, found by its title: steps may come, go and change places. If the text and the table do not match, the build stops here */
export const byTitle = <T>(
  guide: Guide,
  table: Readonly<Record<string, T>>
): readonly T[] => {
  const titles = guide.steps.map(({ title }) => title)
  const problems = [
    ...titles
      .filter((title) => !(title in table))
      .map((title) => `no motion for the step “${title}”`),
    ...Object.keys(table)
      .filter((title) => !titles.includes(title))
      .map((title) => `no step “${title}” for its motion`),
  ]
  if (problems.length)
    throw new Error(
      `${guide.title}: the steps of the guide and the motions of the 3D model do not match.\n${problems.join('\n')}`
    )
  return titles.flatMap((title) => table[title] ?? [])
}
