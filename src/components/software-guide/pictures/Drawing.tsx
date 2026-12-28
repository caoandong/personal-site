'use client'

import type { SceneProps } from './kit'
import css from './picture.module.css'
import { SCENES } from './scenes'

export default function Drawing({
  name,
  ...props
}: SceneProps & { readonly name: string }) {
  return (
    <svg viewBox="0 0 800 600" className={css.scene} aria-hidden>
      {SCENES[name]?.(props)}
    </svg>
  )
}
