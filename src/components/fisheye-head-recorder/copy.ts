import words from './data/words.json'

/** one step of the build. A key size in the text stands between stars */
export interface Work {
  readonly title: string
  readonly do: readonly string[]
  readonly care?: string
  readonly note?: string
  readonly need?: string
  readonly table?: {
    readonly head: readonly string[]
    readonly rows: readonly (readonly string[])[]
  }
}

export const STEPS: readonly Work[] = words.steps
export const BEFORE: readonly Work[] = words.before
export const DONE: Work = {
  ...words.done,
  note: '它不防水。从 1.2\u00a0m 高摔到硬地上，前盒很可能会坏。',
}
export const TOOLS: readonly string[] = words.tools
/** the four things that are built one after the other, and the step each begins with */
export const GROUPS: readonly {
  readonly title: string
  readonly first: number
}[] = words.groups

export const TOUR: readonly {
  readonly title: string
  readonly text: string
  readonly note?: string
}[] = [
  {
    title: '四个镜头都对着双手',
    text: '镜头朝斜下方，左右合起来约 180°。',
  },
  {
    title: '四个镜头拍到的画面',
    text: '每个镜头左右约 86°，上下约 152°。',
    note: '按厂家给的镜头参数算出来的，不是实拍。',
  },
  {
    title: '推入充电宝就开机',
    text: '一块充电宝大约录 2.5\u00a0小时，录像存在设备里。用手机\u00a0App 开始、停止和查看。',
    note: '录像程序和 App 只在电脑上模拟过，还没有放出来。',
  },
  {
    title: '一个尺寸，拉紧就能戴',
    text: '适合 52 到 64\u00a0cm 的头围。整机算出来约 448\u00a0g。',
  },
  {
    title: '只打印四个零件',
    text: '两个盒子，各有一个底和一个盖。其余都能直接买到。',
  },
]
