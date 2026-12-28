import { build, daily } from '@/components/fisheye-head-recorder/markdown'
import { markdown } from '@/components/software-guide/agent'
import { GUIDE } from '@/components/software-guide/pack'

// The whole page as one file for an agent, made together with the page from the same texts.
export const dynamic = 'force-static'

export const GET = () =>
  new Response(markdown(build(), daily()), {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'Content-Disposition': `inline; filename="guide.md"; filename*=UTF-8''${encodeURIComponent(GUIDE.name)}`,
    },
  })
