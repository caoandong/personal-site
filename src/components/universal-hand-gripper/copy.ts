import type { StepView } from './three/assembly'
import type { Tool } from './tools'

export interface Step extends StepView {
  readonly title: string
  readonly text: string
}

export interface Scene {
  readonly title: string
  readonly text: (arm: string) => string
}

/** the tour after the title */
export const TOUR: readonly Scene[] = [
  {
    title: '爪头和原厂夹爪一样',
    text: (arm) =>
      `照${arm} 原厂夹爪的三维模型制作。夹指工作面的 95% 与原厂相差不到 0.07\u00a0mm。`,
  },
  {
    title: '两根手指控制开合',
    text: () => '食指和中指向后拉，夹爪合上；向前推，夹爪张开。中间没有弹簧。',
  },
  {
    title: '一个相机记录全部数据',
    text: () =>
      '鱼眼相机拍下画面，同时测出夹爪的位置、开合和夹持力。每根夹指上有五个白点，受力时会移动，夹持力由此读出。',
  },
  {
    title: 'AI 眼镜能找到它',
    text: () =>
      '相机外壳和手柄背面贴有五个定位码。仿真中，眼镜在 0.7\u00a0m 外测得的位置误差约为 1.6\u00a0mm。',
  },
]

/** whose gripper the front copies */
export const ARMS: Readonly<Record<Tool, string>> = {
  piper: '松灵 PiPER',
  metal: ' MakerMods Metal',
  yam: ' I2RT YAM',
}

const SIDE = { from: [0.16, 1, 0.22], up: [1, 0, 0] } as const
const OPEN = { from: [0.5, 0.62, 0.72], up: [1, 0, 0] } as const
const UPRIGHT = { from: [0.86, 0.42, 0.42], up: [0, 0, 1] } as const
const BELOW = { from: [0.8, 0.4, -0.5], up: [0, 0, 1] } as const
const FRONT = { from: [0.62, 0.36, 0.78], up: [0, 0, 1] } as const

const lever = (build: number): Step => ({
  build: [build],
  ...SIDE,
  title: '装拨杆',
  text: '左半手柄平放。插入三根圆柱销：前端 5×20，中间 5×30，尾部 5×16。拨杆套在中间的长销上，要能自由摆动。',
})
const cable = (build: number): Step => ({
  build: [build],
  ...SIDE,
  title: '放相机线',
  text: '把线压进槽里。前端留出约 10 cm，USB 插头从手柄尾部伸出。',
})
const close = (build: number): Step => ({
  build: [build],
  ...OPEN,
  title: '合上手柄',
  text: '盖上右半，拧三颗 M3×20 螺丝，配三颗螺母。再从两侧各塞入两颗螺母，下一步要用。',
})
const crank = (build: number): Step => ({
  build: [build],
  ...BELOW,
  title: '准备曲柄',
  text: '从背面压入轴承和 5×16 圆柱销，套上滚轮，点一滴硅脂。',
})
const crankAndRail = (build: number): Step => ({
  build: [build],
  ...FRONT,
  title: '装曲柄和导轨',
  text: '轴承套在手柄前端的圆柱销上，滚轮卡进拨杆的叉口。再用六颗 M2×6 螺丝固定导轨，挡住螺丝的滑块先推开，但不要推出导轨，否则滚珠会掉。',
})
const joinCrank = (build: number): Step => ({
  build: [build],
  from: [0.34, 0.14, 0.93],
  up: [1, 0, 0],
  focus: ['bar', 'finger_a', 'finger_b'],
  test: true,
  title: '接上曲柄',
  text: '两根连杆各用一颗 M3×8 沉头螺丝接到曲柄上，仍要能转动。拉一下拨杆，两侧应在正中合拢。',
})
const camera = (build: number): Step => ({
  build: [build, build + 1],
  from: [0.72, 0.5, 0.62],
  up: [0.3, 0, 1],
  focus: ['bracket', 'camera', 'cover', 'finger_a'],
  room: 1.2,
  title: '装相机',
  text: '先插线，再拧四颗 M2×6 螺丝，最后扣上外壳。多余的线从手柄尾部拉回。',
})
const tags = (build: number): Step => ({
  build: [build],
  from: [0.42, 0.52, -0.8],
  up: [1, 0, 0],
  focus: ['bracket', 'cover', 'left', 'right', 'finger_a', 'finger_b', 'cable'],
  room: 1,
  title: '贴定位码',
  text: '按原尺寸打印在哑面不干胶纸上。0\u00a0贴外壳背面，1\u00a0贴左侧，2\u00a0贴右侧，3\u00a0贴顶部，4\u00a0贴手柄背面。',
})
const DOTS =
  '每根夹指有五个小孔。手拿 1.8 mm 钻头清孔，滴一点快干胶，插入白色 1.75 mm 耗材，干后剪平、磨光。'

export const STEPS: Readonly<Record<Tool, readonly Step[]>> = {
  piper: [
    {
      build: [0, 1],
      from: [0.8, 0.5, 0.42],
      up: [0, 0, 1],
      title: '准备夹指',
      text: `${DOTS}软垫直接按到夹指内侧，不用胶。`,
    },
    lever(2),
    cable(3),
    close(4),
    {
      build: [5],
      ...UPRIGHT,
      title: '装横梁',
      text: '伸出的相机座朝向握把的反方向。从前方拧四颗 M3×12 沉头螺丝。',
    },
    crank(6),
    crankAndRail(7),
    {
      build: [8],
      ...BELOW,
      title: '装连杆',
      text: '每根夹指底部用一颗 M3×12 沉头螺丝装上连杆。拧到没有松动，但仍能转动。',
    },
    {
      build: [9],
      ...FRONT,
      focus: ['bar', 'finger_a', 'finger_b'],
      room: 1,
      title: '装夹指',
      text: '白点朝相机一侧。每根夹指用四颗 M2×8 螺丝固定在滑块上，轻轻拧紧。',
    },
    joinCrank(10),
    {
      build: [11],
      from: [0.8, 0.5, 0.35],
      up: [0, 0, 1],
      room: 1.2,
      title: '装相机支架',
      text: '相机线穿过支架下方的开口。支架贴紧横梁边缘，拧两颗 M3×16 沉头螺丝。',
    },
    camera(12),
    tags(14),
  ],
  metal: [
    {
      build: [0],
      from: [0.8, 0.5, 0.42],
      up: [0, 0, 1],
      title: '准备夹指',
      text: DOTS,
    },
    lever(1),
    cable(2),
    close(3),
    {
      build: [4],
      ...UPRIGHT,
      title: '装横梁',
      text: '伸出的相机座朝向握把的反方向。从前方拧四颗 M3×12 螺丝。',
    },
    crank(5),
    crankAndRail(6),
    {
      build: [7],
      ...BELOW,
      title: '装连杆',
      text: '每块转接板底部用一颗 M3×10 沉头螺丝装上连杆。拧到没有松动，但仍能转动。',
    },
    {
      build: [8],
      ...FRONT,
      focus: ['bar', 'plate_0', 'plate_1'],
      title: '装转接板',
      text: '每块转接板用四颗 M2×4 螺丝固定在滑块上，轻轻拧紧。',
    },
    joinCrank(9),
    {
      build: [10],
      ...FRONT,
      focus: ['bar', 'finger_a', 'finger_b'],
      room: 1,
      title: '装夹指',
      text: '白点朝相机一侧。每根夹指用四颗 M3×12 螺丝固定。',
    },
    {
      build: [11],
      from: [0.8, 0.5, 0.35],
      up: [0, 0, 1],
      room: 1.2,
      title: '装相机支架',
      text: '相机线穿过支架下方的开口。支架上沿搭住横梁，从相机一侧拧两颗 M3×8 沉头螺丝。',
    },
    camera(12),
    tags(14),
  ],
  yam: [
    {
      build: [0],
      from: [0.8, 0.5, 0.42],
      up: [0, 0, 1],
      title: '准备夹指',
      text: DOTS,
    },
    lever(1),
    cable(2),
    close(3),
    {
      build: [4],
      ...UPRIGHT,
      title: '装壳体',
      text: '四个角孔位于握把的左右两侧。从前方拧四颗 M3×12 螺丝。',
    },
    crank(5),
    {
      build: [6],
      ...FRONT,
      focus: ['case', 'link_0', 'link_1'],
      title: '装曲柄和连杆',
      text: '轴承套在手柄前端的圆柱销上，滚轮卡进拨杆的叉口。两根连杆各用一颗 M3×8 沉头螺丝接到曲柄上，仍要能转动。',
    },
    {
      build: [7],
      ...UPRIGHT,
      title: '装底座',
      text: '连杆末端穿过底座的缺口，从背面拧四颗 M3×10 螺丝。',
    },
    {
      build: [8],
      ...FRONT,
      title: '装导轨',
      text: '每根导轨用四颗 M3×8 螺丝固定。挡住螺丝的滑块先推开，但不要推出导轨，否则滚珠会掉。',
    },
    {
      build: [9],
      ...FRONT,
      open: 44,
      title: '装滑座',
      text: '每个滑座用四颗 M3×8 沉头螺丝固定在滑块上。',
    },
    {
      build: [10],
      ...FRONT,
      open: 44,
      title: '装夹指',
      text: '白点朝相机一侧。每根夹指用两颗 M3×12 螺丝固定。',
    },
    {
      build: [11],
      from: [0.5, 0.62, -0.6],
      up: [1, 0, 0],
      focus: ['case', 'block', 'jaw_0', 'jaw_1', 'finger_a', 'finger_b'],
      room: 1,
      open: 44,
      test: true,
      title: '接上滑座',
      text: '把夹爪完全张开，从背面用 M3×20 沉头螺丝把连杆接到滑座上，每根一颗。拉一下拨杆，两侧应在正中合拢。',
    },
    {
      build: [12],
      from: [0.8, 0.5, 0.35],
      up: [0, 0, 1],
      focus: ['camera_bar', 'bracket', 'finger_a', 'finger_b'],
      room: 1,
      title: '装相机横杆和支架',
      text: '横杆绕过底座两端，用四颗 M3×8 螺丝固定。相机线穿过支架下方的开口，支架用两颗 M3×16 沉头螺丝固定。',
    },
    camera(13),
    tags(15),
  ],
}
