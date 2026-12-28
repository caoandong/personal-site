/** the tour after the title. The figures are those of the guide */
export const TOUR: readonly {
  readonly title: string
  readonly text: string
  readonly note?: string
}[] = [
  {
    title: '两个盒子，一根短线',
    text: '大盒子里是一块小电脑和一个充电宝，和头戴记录仪的后盒完全一样。小盒子里是一块买来的 USB 集线小板。',
  },
  {
    title: '左手插“左”，右手插“右”',
    text: '每只手一根 1.5\u00a0m 的 USB 线，接夹爪或者手套，也可以只接一只手。线都用扎带顶在盒子里，走路时扯到了，插头也不受力。',
  },
  {
    title: '推入充电宝就开机',
    text: '等约 40\u00a0秒就能用。手机用蓝牙开始和停止，再用记录仪自己的 Wi-Fi 看画面、拿录像。',
    note: '接一个设备约能录 3\u00a0小时，接两个约 2\u00a0小时。算出来的，没有实测。',
  },
  {
    title: '一根 25\u00a0mm 宽的腰带',
    text: '两个盒子在腰后，插扣在肚子前面。算出来约 375\u00a0g，含充电宝。',
  },
]
