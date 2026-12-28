import type { Metadata } from 'next'
import { HandGripper } from '@/components/universal-hand-gripper/HandGripper'

// Outside src/app/writing on purpose: that folder's layout holds its posts to a narrow column.
// Not in src/lib/posts.ts yet, so nothing links here.

const path = '/writing/universal-hand-gripper'
const title = '通用手持夹爪'
const description =
  '拿在手里做动作，录下来，机械臂照着学。PiPER、Metal、YAM 三种前端，有零件清单、焊接、装配步骤、测试、标定和日常使用。'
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
      <HandGripper />
    </>
  )
}
