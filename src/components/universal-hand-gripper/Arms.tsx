'use client'

import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { knotsOf } from '@/components/device-guide/beats'
import css from './arms.module.css'
import { NAMES, TOOLS, type Tool } from './tools'

/** The chosen arm lives in the address (?arm=yam), so that a link or a reload shows the same guide */
const listeners = new Set<() => void>()
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    removeEventListener('popstate', listener)
  }
}
const known = (name: string | null | undefined): Tool | undefined =>
  TOOLS.find((tool) => tool === name)
/** a link to a chapter names its arm too: #spec-yam */
const chosen = (): Tool =>
  known(new URLSearchParams(location.search).get('arm')) ??
  known(location.hash.split('-').at(-1)) ??
  TOOLS[0]
const choose = (tool: Tool): void => {
  const { pathname } = location
  history.replaceState(
    null,
    '',
    tool === TOOLS[0] ? pathname : `${pathname}?arm=${tool}`
  )
  for (const listener of listeners) listener()
}

/** every text that has a place of its own: chapters, steps, texts beside the model */
const textsIn = (page: HTMLElement): readonly HTMLElement[] =>
  [
    ...page.querySelectorAll<HTMLElement>(
      ':is(section, nav, li, [data-beat])[id]'
    ),
  ].filter((text) => text.offsetHeight > 0)
const titleOf = (text: Element): string | undefined =>
  text.querySelector('h3')?.lastElementChild?.textContent ?? undefined

/** the text of the other guide that belongs to this one: the same chapter or the same step. Steps that only one of the arms has: the one that is as far from the end */
const twin = (
  text: HTMLElement,
  texts: readonly HTMLElement[],
  before: readonly HTMLElement[],
  tool: Tool
): HTMLElement | undefined => {
  const same = texts.find(({ id }) => id === text.id)
  if (same) return same
  if (text.tagName !== 'LI')
    return texts.find(
      ({ id }) => id === text.id.replace(/-[a-z]+$/, `-${tool}`)
    )
  const steps = texts.filter(({ tagName }) => tagName === 'LI')
  const were = before.filter(({ tagName }) => tagName === 'LI')
  return (
    steps.find((step) => titleOf(step) === titleOf(text)) ??
    steps[Math.max(0, steps.length - were.length + were.indexOf(text))]
  )
}

/** The room below a text depends on how tall it is (stage.module.css). A guide that was hidden until now has to know that before anything is measured in it */
const settle = (page: HTMLElement): void =>
  page
    .querySelectorAll<HTMLElement>('[data-stage]')
    .forEach((stage) => stage.offsetHeight > 0 && knotsOf(stage))

/** Shows one of the guides, chosen by the arm. Parts of the page that belong to only one of them carry its name as data-of.
 *  When the choice changes, the reader stays at the same chapter or step */
export function Arms({ children }: { children: ReactNode }) {
  const tool = useSyncExternalStore(subscribe, chosen, (): Tool => TOOLS[0])
  const page = useRef<HTMLDivElement>(null)
  const opened = useRef(false)

  // When the page opens, the address may name a chapter of a guide that was hidden until now: the server sends the first one
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1))
    if (opened.current || tool !== chosen() || !page.current) return
    opened.current = true
    if (!id) return
    const goal =
      document.getElementById(id) ?? document.getElementById(`${id}-${tool}`)
    if (tool === TOOLS[0] && goal?.id === id) return
    settle(page.current)
    goal?.scrollIntoView({ behavior: 'instant' })
  }, [tool])

  const change = (next: Tool): void => {
    const root = page.current
    if (!root) return choose(next)
    const before = textsIn(root)
    const line = innerHeight * 0.45
    const here = before.findLast(
      (text) => text.getBoundingClientRect().top <= line
    )
    const top = here?.getBoundingClientRect().top ?? 0
    // the browser must not correct the place too
    root.style.overflowAnchor = 'none'
    flushSync(() => choose(next))
    settle(root)
    const there = here && twin(here, textsIn(root), before, next)
    if (there)
      scrollBy({
        top: there.getBoundingClientRect().top - top,
        behavior: 'instant',
      })
    root.style.overflowAnchor = ''
  }

  return (
    <div ref={page} className={css.page} data-arm={tool}>
      <fieldset className={css.arms}>
        <legend>机械臂型号</legend>
        {TOOLS.map((id) => (
          <label key={id}>
            <input
              type="radio"
              name="arm"
              value={id}
              checked={id === tool}
              onChange={() => change(id)}
            />
            <span>{NAMES[id]}</span>
          </label>
        ))}
      </fieldset>
      {children}
    </div>
  )
}
