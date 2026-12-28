import type { Tool } from './tools'

/** What stands beside the words of a step: the 3D model, or a drawing or picture that says more */
type Shown = 'model' | 'drawing'

const BEFORE: Readonly<Record<string, Shown>> = {
  剪开大板: 'drawing',
  '看一遍，量一遍': 'drawing',
  剪相机线: 'drawing',
  做下载线: 'drawing',
  写程序: 'drawing',
  剪导电膜: 'drawing',
  在电脑上测: 'drawing',
  '剪 USB 延长线': 'drawing',
  剪盒内线: 'drawing',
  给夹指线套上网管: 'drawing',
  焊到集线小板: 'drawing',
  在桌上全部试一遍: 'drawing',
  装白点: 'model',
  装触摸板: 'model',
  盖上导电膜和软帽: 'model',
  测一次: 'drawing',
  装拨杆: 'model',
  把线扎进尾塞: 'model',
  把线放进手柄: 'model',
  合上手柄: 'model',
  装上相机盒: 'model',
  放进集线小板: 'model',
  放进小转接板: 'model',
  扎住两条线: 'model',
  准备曲柄: 'model',
  插夹指线: 'model',
  装相机: 'model',
  扣上后盖: 'model',
  贴定位码: 'model',
}

/** The steps of each guide by their titles. When a title changes in a guide, it has to change here too: the build stops if they do not match */
export const SHOWN: Readonly<Record<Tool, Readonly<Record<string, Shown>>>> = {
  piper: {
    ...BEFORE,
    装横梁: 'model',
    装曲柄和导轨: 'model',
    给夹指装上连杆: 'model',
    装夹指: 'model',
    接上曲柄: 'model',
  },
  metal: {
    ...BEFORE,
    装横梁: 'model',
    装曲柄和导轨: 'model',
    给转接板装上连杆: 'model',
    装转接板: 'model',
    接上曲柄: 'model',
    '装夹指，扎线': 'model',
  },
  yam: {
    ...BEFORE,
    装壳体: 'model',
    装曲柄和连杆: 'model',
    装底座: 'model',
    装相机横杆: 'model',
    装导轨: 'model',
    给滑座装上夹指: 'model',
    装滑座: 'model',
    接上滑座: 'model',
  },
}
