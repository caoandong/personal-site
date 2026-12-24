import type { Metadata } from 'next'
import { HandGripper } from '@/components/universal-hand-gripper/HandGripper'

// Outside src/app/writing on purpose: that folder's layout holds its posts to a narrow column.
// Not in src/lib/posts.ts yet, so nothing links here.

const path = '/writing/universal-hand-gripper'
const title = '通用手持夹爪'
const description = '用手采集机器人的训练数据。三维模型、物料清单和装配步骤。'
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
  return <HandGripper />
}
