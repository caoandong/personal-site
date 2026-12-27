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
    text: '四颗迪视安 DS52M56 摄像头配 180° 鱼眼镜头，朝斜下方覆盖双手。',
  },
  {
    title: '四个镜头拍到的画面',
    text: '每个镜头左右约 86°，上下约 152°。',
    note: '按厂家给的镜头参数算出来的，不是实拍。',
  },
  {
    title: '推入充电宝就开机',
    text: '推入电池约 40\u00a0秒开机，用 Android 或 iPhone\u00a0App 通过蓝牙控制录停、通过 5\u00a0GHz Wi-\u2060Fi 实时看画面和传录像。',
    note: '128\u00a0GB 卡按 MJPEG 约录 1 到 2.5\u00a0小时。固件与 App 已在仿真和虚拟 Linux 中跑通，待真机首测。',
  },
  {
    title: '一个尺寸，拉紧就能戴',
    text: '适合 52 到 64\u00a0cm 的头围。整机算出来约 448\u00a0g。',
  },
  {
    title: '只打印四个零件',
    text: '两个盒子，各有一个底和一个盖，直接配套 DS52M56 摄像头。其余零件都能直接买到。',
  },
]
