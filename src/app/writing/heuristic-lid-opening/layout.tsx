import type { Metadata } from 'next'
import { Stagger } from '@/components/AnimateIn'
import { prose } from '@/lib/typography'

const description =
  'GPT Astra opened the lid once in 17 tries. Then we had it write a Python policy. The interesting part was watching the robot lose its grip and try again.'

export const metadata: Metadata = {
  title: 'Opening a pipette tip box with pure code - Antonio Cao',
  description,
  openGraph: {
    title: 'Opening a pipette tip box with pure code - Antonio Cao',
    description,
    type: 'article',
  },
}

export default function HeuristicLidOpeningLayout({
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
