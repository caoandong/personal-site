import type { Metadata } from 'next'
import { Stagger } from '@/components/AnimateIn'
import { prose } from '@/lib/typography'

export const metadata: Metadata = {
  title: 'Opening a pipette tip box with pure code - Antonio Cao',
  description:
    'GPT Astra failed 16 out of 17 times trying to open a lab pipette tip box online. Moving the same model offline with Heuristic Learning distilled a 1,108-line zero-NN policy that flips the lid 180° flat and recovers from its own mistakes.',
  openGraph: {
    title: 'Opening a pipette tip box with pure code - Antonio Cao',
    description:
      'GPT Astra failed 16 out of 17 times trying to open a lab pipette tip box online. Moving the same model offline with Heuristic Learning distilled a 1,108-line zero-NN policy that flips the lid 180° flat and recovers from its own mistakes.',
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
