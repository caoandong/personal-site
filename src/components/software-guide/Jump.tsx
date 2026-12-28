'use client'

import type { MouseEvent, ReactNode } from 'react'

/** Goes to a place on this page, softly if it is near. It leaves no entry in the history, so that 返回 still leaves the page. */
export function goTo(id: string) {
  const place = document.getElementById(id)
  if (!place) return
  history.replaceState(null, '', `#${id}`)
  const near =
    Math.abs(place.getBoundingClientRect().top) < 2.5 * innerHeight &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  place.scrollIntoView({ behavior: near ? 'smooth' : 'instant' })
}

/** A link to a place on this page. The one of Next.js does nothing if the address names that place already. */
export const Jump = ({
  to,
  className,
  before,
  children,
}: {
  readonly to: string
  readonly className?: string
  /** what else happens then */
  readonly before?: () => void
  readonly children: ReactNode
}) => (
  <a
    href={`#${to}`}
    className={className}
    onClick={(event: MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return
      event.preventDefault()
      before?.()
      goTo(to)
    }}
  >
    {children}
  </a>
)
