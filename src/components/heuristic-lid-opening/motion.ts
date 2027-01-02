import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from 'react'
import { wantsStill } from './player'

/**
 * Follows the first time a figure scrolls into view, for the few that build themselves up once.
 *
 * It starts and ends at `rest`, the finished picture, so readers without JavaScript, readers who
 * ask for less motion and readers who land in the middle of the page all see the whole figure.
 */
export function useEntrance(ref: RefObject<HTMLElement | null>) {
  const [phase, setPhase] = useState<'rest' | 'waiting' | 'playing'>('rest')
  useEffect(() => {
    if (wantsStill()) return
    const observer = new IntersectionObserver(
      ([{ isIntersecting }]) =>
        setPhase((phase) => {
          if (!isIntersecting) return phase === 'rest' ? 'waiting' : phase
          observer.disconnect()
          return phase === 'waiting' ? 'playing' : phase
        }),
      { threshold: 0.6 }
    )
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [ref])
  return phase
}

/** Moves a number along `stops` and returns a function that stops it early. */
export function glide(
  stops: number[],
  seconds: number,
  tell: (value: number) => void
) {
  const start = performance.now()
  let frame = requestAnimationFrame(function step(now) {
    const part = Math.min(1, Math.max(0, (now - start) / 1000 / seconds))
    const place = part * (stops.length - 1)
    const i = Math.min(stops.length - 2, Math.floor(place))
    const along = place - i
    const eased = along * along * (3 - 2 * along)
    tell(stops[i] + (stops[i + 1] - stops[i]) * eased)
    if (part < 1) frame = requestAnimationFrame(step)
  })
  return () => cancelAnimationFrame(frame)
}

/**
 * Turns a sideways drag anywhere on an element into a number from 0 to 1. The element needs
 * `touch-action: pan-y`, so that a vertical swipe still scrolls the page.
 */
export function useDrag(
  onDrag: (along: number) => void,
  onHold?: (held: boolean) => void
) {
  const held = useRef(false)
  const from = useRef({ x: 0, y: 0 })

  /** A finger that moves up or down is scrolling the page past the element. */
  function scrolls({ pointerType, clientX, clientY }: PointerEvent) {
    if (held.current || pointerType !== 'touch') return false
    const across = Math.abs(clientX - from.current.x)
    return across < 4 || across < Math.abs(clientY - from.current.y)
  }

  function move(event: PointerEvent<HTMLElement>) {
    if (!held.current) {
      held.current = true
      onHold?.(true)
    }
    const { left, width } = event.currentTarget.getBoundingClientRect()
    onDrag(Math.min(1, Math.max(0, (event.clientX - left) / width)))
  }

  function release() {
    if (!held.current) return
    held.current = false
    onHold?.(false)
  }

  return {
    onPointerDown(event: PointerEvent<HTMLElement>) {
      if (event.button !== 0) return
      event.currentTarget.setPointerCapture(event.pointerId)
      from.current = { x: event.clientX, y: event.clientY }
      // A finger may only be starting to scroll. It counts once it moves sideways or lifts.
      if (event.pointerType !== 'touch') move(event)
    },
    onPointerMove(event: PointerEvent<HTMLElement>) {
      if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
      if (!scrolls(event)) move(event)
    },
    onPointerUp(event: PointerEvent<HTMLElement>) {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event)
      release()
    },
    onPointerCancel: release,
  }
}
