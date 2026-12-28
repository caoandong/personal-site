'use client'

import dynamic from 'next/dynamic'
import { useTheme } from 'next-themes'
import { useEffect, useRef, useState } from 'react'
import css from './pictures/picture.module.css'
import type { Setup } from './guide'

const Drawing = dynamic(() => import('./pictures/Drawing'), { ssr: false })

/** The picture of a step. It is made when the page comes near to it, and its parts appear once it is on the screen. */
export function Picture({
  name,
  label,
  setup: { os, tool },
}: {
  /** the key of the step */
  readonly name: string
  /** what can be seen in it */
  readonly label: string
  readonly setup: Setup
}) {
  const figure = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [seen, setSeen] = useState(false)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    if (!figure.current) return
    const coming = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return
        setNear(true)
        coming.disconnect()
      },
      { rootMargin: '1200px 0px' }
    )
    const here = new IntersectionObserver(
      ([{ isIntersecting }]) => {
        if (!isIntersecting) return
        setSeen(true)
        here.disconnect()
      },
      { threshold: 0.45 }
    )
    coming.observe(figure.current)
    here.observe(figure.current)
    return () => {
      coming.disconnect()
      here.disconnect()
    }
  }, [])

  return (
    <div
      ref={figure}
      className={css.figure}
      role="img"
      aria-label={label}
      data-play={seen ? 'go' : 'wait'}
    >
      {near && (
        <Drawing
          name={name}
          os={os}
          tool={tool}
          dark={resolvedTheme === 'dark'}
        />
      )}
    </div>
  )
}
