'use client'

import { useModel } from '@/components/device-guide/useModel'
import type { Titles } from './three/start'

/** The 3D pictures of the page. titles: the steps that the model shows */
export function Model({ titles }: { titles: Titles }) {
  const here = useModel(async (page) => {
    const { start } = await import('./three/start')
    return start(page, titles)
  })
  return <span ref={here} hidden />
}
