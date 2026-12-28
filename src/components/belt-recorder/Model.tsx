'use client'

import { useModel } from '@/components/device-guide/useModel'
import type { Motion } from './steps'

/** The 3D pictures of the page. motions: what they do in every step of the guide */
export function Model({ motions }: { motions: readonly Motion[] }) {
  const here = useModel(async (page) => {
    const { start } = await import('./three/start')
    return start(page, motions)
  })
  return <span ref={here} hidden />
}
