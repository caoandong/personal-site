import type { Metadata } from 'next'
import { Stagger } from '@/components/AnimateIn'
import { prose } from '@/lib/typography'

const description =
  'GPT Astra opened a pipette tip box once in 17 tries. So we tried having Astra write the controller in Python and tested it in MuJoCo and on the real arms.'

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
