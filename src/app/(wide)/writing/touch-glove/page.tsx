import type { Metadata } from 'next'
import { TouchGlove } from '@/components/touch-glove/TouchGlove'

// Outside src/app/writing on purpose: that folder's layout holds its posts to a narrow column.
// Not in src/lib/posts.ts yet, so nothing links here.

const path = '/writing/touch-glove'
const title = '触觉手套'
const description =
  '戴在手上，记录手碰到了哪里，压得多重。零件清单、焊接、装配步骤、测试和日常使用。'
const images = [
  { url: `${path}/preview.jpg`, width: 1200, height: 630, alt: title },
]

export const metadata: Metadata = {
  metadataBase: new URL('https://www.antoniocao.com'),
  title: `${title} - Antonio Cao`,
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    type: 'article',
    locale: 'zh_CN',
    url: path,
    images,
  },
  twitter: { card: 'summary_large_image', title, description, images },
}

export default function Page() {
  return (
    <>
      <link rel="license" href={`${path}/licenses.txt`} />
      <TouchGlove />
    </>
  )
}
