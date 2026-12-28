import type { Chapter } from './guide'
import css from './guide.module.css'

/** a file of public/ and its size in bytes, if it is there already (download.ts) */
export interface Download {
  readonly href: string
  readonly size?: number
}

/** the label of a link with the size of its file. `from`: smaller files (bytes) go without */
const sized = (label: string, { size = 0 }: Download, from = 1): string =>
  size < from
    ? label
    : `${label}，${Math.max(1, Math.round(size / 1e6))}\u00a0MB`

/** 目录: a link to every chapter of the page, one to the same guide as a PDF, and one to each other file */
export function Contents({
  chapters,
  pdf,
  more = [],
  of,
}: {
  chapters: readonly Pick<Chapter, 'id' | 'title'>[]
  pdf: Download
  /** other files, such as the parts list as a table */
  more?: readonly { readonly label: string; readonly file: Download }[]
  /** only for this device, if the page shows several */
  of?: string
}) {
  const id = of ? `contents-${of}` : 'contents'
  return (
    <nav
      id={id}
      className={css.chapter}
      aria-labelledby={`${id}-title`}
      data-of={of}
    >
      <h2 id={`${id}-title`}>目录</h2>
      <div className={`${css.body} ${css.contents}`}>
        <ul>
          {chapters.map(({ id, title }) => (
            <li key={id}>
              <a href={of ? `#${id}-${of}` : `#${id}`}>{title}</a>
            </li>
          ))}
        </ul>
        <p>
          <a href={pdf.href}>{sized('下载 PDF', pdf)}</a>
        </p>
        {more.map(({ label, file }) => (
          <p key={file.href}>
            <a href={file.href}>{sized(label, file, 1e6)}</a>
          </p>
        ))}
      </div>
    </nav>
  )
}
