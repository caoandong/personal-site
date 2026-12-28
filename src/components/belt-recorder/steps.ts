/** what the 3D model does in a step */
export type Motion =
  | 'felt'
  | 'power'
  | 'card'
  | 'board'
  | 'plug'
  | 'align'
  | 'antenna'
  | 'nuts'
  | 'outlet'
  | 'shut'
  | 'test'
  | 'open'
  | 'hub'
  | 'lid'
  | 'strap'
  | 'stops'
  | 'ties'
  | 'hands'

/** The steps of the guide by their titles. When a title changes in the guide, it has to change here too: the build stops if they do not match */
export const MOTION_OF: Readonly<Record<string, Motion>> = {
  贴毛毡和天线: 'felt',
  焊两根供电线: 'power',
  '插卡，插线': 'card',
  装单板电脑: 'board',
  装转接板: 'plug',
  用充电宝对准插头: 'align',
  扣上天线: 'antenna',
  给上盖装两个螺母: 'nuts',
  在出线口扎两条扎带: 'outlet',
  合上盒子: 'shut',
  先在桌上试四个口: 'test',
  剪开线口: 'open',
  放进集线小板: 'hub',
  盖上盖子: 'lid',
  穿腰带: 'strap',
  定好两个盒子的位置: 'stops',
  给手上的线绑扎带: 'ties',
  插上左手和右手: 'hands',
}
