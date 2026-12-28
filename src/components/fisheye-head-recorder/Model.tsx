'use client'

import { useModel } from '@/components/device-guide/useModel'

/** The 3D pictures of the page */
export function Model() {
  const here = useModel(async (page) => {
    const { start } = await import('./three/start')
    return start(page)
  })
  return <span ref={here} hidden />
}
