import type { Metadata } from 'next'
import { HeadRecorder } from '@/components/fisheye-head-recorder/HeadRecorder'

// Outside src/app/writing on purpose: that folder's layout holds its posts to a narrow column.
// Not in src/lib/posts.ts yet, so nothing links here.

const path = '/writing/fisheye-head-recorder'
const title = '四鱼眼头戴记录仪'
const description =
  'DS52M56 完整版零基础指南：三维装配动画、物料清单、接线图、单板电脑固件一键安装、Android / iPhone App 配置与蓝牙 Wi-Fi 端到端验收。'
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
