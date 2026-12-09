import type { ElementType, ReactNode } from 'react'

interface StaggerProps {
  children: ReactNode
  className?: string
  as?: ElementType
}

/**
 * Reveals each direct child in turn when the page loads.
 *
 * The reveal is pure CSS (the entrance reveal rules in globals.css). This component ships no
 * client code, so hydration cannot re-time a reveal that is already playing, and children stay
 * fully visible whether or not the animation runs. Never nest a Stagger inside another one.
 */
export function Stagger({ children, className, as: Component = 'div' }: StaggerProps) {
  return (
    <Component data-animate-stagger="" className={className}>
      {children}
    </Component>
  )
}
