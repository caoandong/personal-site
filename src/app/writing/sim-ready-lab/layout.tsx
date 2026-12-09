import type { Metadata } from 'next'
import { Stagger } from '@/components/AnimateIn'
import { prose } from '@/lib/typography'

export const metadata: Metadata = {
  title: 'Building a realistic wet lab simulation with agents - Antonio Cao',
  description:
    'Using agent swarms to build a realistic biology wet lab simulation with 101 articulated instruments, working electronics and touchscreens, biophysical models fitted to real data, and procedural lab rooms.',
  openGraph: {
    title: 'Building a realistic wet lab simulation with agents - Antonio Cao',
    description:
      'Using agent swarms to build a realistic biology wet lab simulation with 101 articulated instruments, working electronics and touchscreens, biophysical models fitted to real data, and procedural lab rooms.',
    type: 'article',
  },
}

export default function SimReadyLabLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <Stagger as="article" className={prose()}>
      {children}
    </Stagger>
  )
}
