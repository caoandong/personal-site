import type { Metadata } from 'next'
import { Stagger } from '@/components/AnimateIn'
import { prose } from '@/lib/typography'

export const metadata: Metadata = {
  title: 'Building a Simulation-Ready Wet Lab - Antonio Cao',
  description:
    'Interactive articulated 3D lab instruments built from OpenCASCADE B-Rep CAD, compiled Rust firmware, routed building utilities, and biophysical models fitted to real data.',
  openGraph: {
    title: 'Building a Simulation-Ready Wet Lab - Antonio Cao',
    description:
      'Interactive articulated 3D lab instruments built from OpenCASCADE B-Rep CAD, compiled Rust firmware, routed building utilities, and biophysical models fitted to real data.',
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
