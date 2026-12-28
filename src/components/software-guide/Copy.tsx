'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import css from './software-guide.module.css'

/** Browsers inside other apps, like the one of WeChat, often refuse the first way. */
async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.readOnly = true
    area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;font-size:16px'
    document.body.append(area)
    area.select()
    area.setSelectionRange(0, text.length)
    try {
      return document.execCommand('copy')
    } catch {
      return false
    } finally {
      area.remove()
    }
  }
}

/** Words for the agent: a button that copies them, and a way to see them. */
export function Copy({
  text,
  children,
  main,
  then = '已复制。去智能体那里粘贴，按回车',
}: {
  readonly text: string
  /** what the button says */
  readonly children: ReactNode
  readonly main?: boolean
  /** what to do with it now */
  readonly then?: string
}) {
  const [state, setState] = useState<'copied' | 'refused'>()
  const words = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    if (state !== 'copied') return
    const timer = setTimeout(() => setState(undefined), 6000)
    return () => clearTimeout(timer)
  }, [state])

  return (
    <div className={css.copy}>
      <button
        type="button"
        className={main ? css.main : css.other}
        onClick={async () => {
          const done = await copy(text)
          setState(done ? 'copied' : 'refused')
          if (!done && words.current) words.current.open = true
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden>
          {state === 'copied' ? (
            <path d="M5 13l4.500 4.500L19 7" />
          ) : (
            <path d="M9 9h10v11H9zM15 9V4H5v11h4" />
          )}
        </svg>
        {children}
      </button>
      <p className={css.told} aria-live="polite">
        {state === 'copied' && then}
        {state === 'refused' &&
          '这个浏览器不让复制。按住下面的字，全选，再点“复制”。'}
      </p>
      <details ref={words}>
        <summary>看看复制了什么</summary>
        <pre>{text}</pre>
      </details>
    </div>
  )
}
