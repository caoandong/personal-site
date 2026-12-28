import type { ReactNode } from 'react'
import { BackButton } from '@/components/BackButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import css from './page.module.css'

/** The frame of a page about one device: bar with back and light or dark, sizes of the type, foot */
export function Page({
  licenses,
  bar,
  children,
}: {
  /** address of the texts of the licences */
  licenses: string
  /** what else stands in the bar */
  bar?: ReactNode
  children: ReactNode
}) {
  return (
    <article className={css.page} lang="zh-CN">
      <header className={css.bar}>
        <BackButton fallback="/">
          <span>←</span>
          <span>返回</span>
        </BackButton>
        {bar}
        <ThemeToggle />
      </header>
      {children}
      <footer className={css.foot}>
        <a href={licenses}>开源许可</a>
      </footer>
    </article>
  )
}

/** a quiet line below a text, for example what is still open */
export function Note({ children }: { children: ReactNode }) {
  return <p className={css.note}>{children}</p>
}
