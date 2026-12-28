import type { Metadata } from 'next'
import { HeadRecorder } from '@/components/fisheye-head-recorder/HeadRecorder'

// Outside src/app/writing on purpose: that folder's layout holds its posts to a narrow column.
// Not in src/lib/posts.ts yet, so nothing links here.

const path = '/writing/fisheye-head-recorder'
const title = '四鱼眼头戴记录仪'
const description =
  '戴在头上，用四个鱼眼镜头录下双手干活的画面。没有写过程序、没有焊过东西的人也能做：装软件一步一张图，每一步都能复制给智能体，组装有会动的图。'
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
  return <HeadRecorder />
}
