import type { Block, Chapter } from './guide'
import css from './guide.module.css'
import { html } from './html'

function Part({ block }: { block: Block }) {
  if (block.kind !== 'step')
    return <div className={css[block.kind]} {...html(block.html)} />
  return (
    <div className={css.step}>
      <h3>
        {block.number && <span className={css.number}>{block.number}</span>}
        <span {...html(block.title ?? '')} />
      </h3>
      {block.pictures && block.pictures.length > 0 && (
        <div className={css.pictures} {...html(block.pictures.join(''))} />
      )}
      <div className={css.words} {...html(block.html)} />
    </div>
  )
}

/** the text of a chapter without its title */
export function Blocks({ blocks }: { blocks: readonly Block[] }) {
  return blocks.map((block, i) => <Part key={i} block={block} />)
}

/** the same with the spaces and tables of a chapter, for a text that stands somewhere else */
export function Text({ blocks }: { blocks: readonly Block[] }) {
  return (
    <div className={`${css.body} ${css.text}`}>
      <Blocks blocks={blocks} />
    </div>
  )
}

/** Chapters of a guide: the title stays on the left while its text passes on the right */
export function Chapters({
  chapters,
  of,
}: {
  chapters: readonly Chapter[]
  /** only for this device, if the page shows several */
  of?: string
}) {
  return chapters.map(({ id, title, blocks }) => (
    <section
      key={id}
      id={of ? `${id}-${of}` : id}
      className={css.chapter}
      data-of={of}
    >
      <h2>{title}</h2>
      <Text blocks={blocks} />
    </section>
  ))
}
