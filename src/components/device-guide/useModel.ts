import { useTheme } from 'next-themes'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from 'react'
import type { Player } from './play'

/** Brings the pictures of a page to life, for a client component that shows nothing itself: `return <span ref={useModel(start)} hidden />` as the last thing in Page.
 *  `start` loads the 3D program, so that the text is there first */
export const useModel = (
  start: (page: HTMLElement) => Promise<Player>
): RefObject<HTMLSpanElement | null> => {
  const { resolvedTheme } = useTheme()
  const here = useRef<HTMLSpanElement>(null)
  const first = useRef(start)
  const [player, setPlayer] = useState<Player>()

  useEffect(() => {
    const page = here.current?.parentElement
    let gone = false
    let made: Player | undefined
    if (page)
      first
        .current(page)
        .then((next) => {
          made = next
          if (gone) next.stop()
          else setPlayer(next)
        })
        .catch(console.error)
    return () => {
      gone = true
      made?.stop()
    }
  }, [])
  useLayoutEffect(
    () => player?.night(resolvedTheme === 'dark'),
    [player, resolvedTheme]
  )
  return here
}
