import type { ReactNode } from 'react'
import css from './head-recorder.module.css'

/** Line drawings for the work before the first step, with the sizes of the design. An orange line is a length to measure. */

type Point = readonly [x: number, y: number]

const Figure = ({
  size: [wide, high],
  label,
  children,
}: {
  readonly size: Point
  readonly label: string
  readonly children: ReactNode
}) => (
  <svg
    className={css.draw}
    viewBox={`0 0 ${wide} ${high}`}
    role="img"
    aria-label={label}
  >
    {children}
  </svg>
)

/** a length to measure, with a short stroke across each end */
const Length = ({
  from: [x0, y0],
  to: [x1, y1],
}: {
  readonly from: Point
  readonly to: Point
}) => {
  const end = (x: number, y: number): string =>
    y0 === y1 ? `M${x} ${y - 5}v10` : `M${x - 5} ${y}h10`
  return (
    <path
      className={css.length}
      d={`M${x0} ${y0}L${x1} ${y1}${end(x0, y0)}${end(x1, y1)}`}
    />
  )
}

const Middle = ({
  at: [x, y],
  children,
}: {
  readonly at: Point
  readonly children: ReactNode
}) => (
  <text x={x} y={y} textAnchor="middle">
    {children}
  </text>
)

/** the camera from the front and from the side, 5 to a millimetre */
export const Camera = () => (
  <Figure
    size={[480, 258]}
    label="摄像头的正面和侧面：板子 32 mm，孔距 28 mm，镜头前端 14 mm，板子背面到玻璃顶端 24.3 mm"
  >
    <rect x="12" y="46" width="160" height="160" rx="5" />
    {[22, 162].flatMap((x) =>
      [56, 196].map((y) => <circle key={`${x} ${y}`} cx={x} cy={y} r="5.5" />)
    )}
    <rect x="49.5" y="83.5" width="85" height="85" rx="2" />
    <circle className={css.solid} cx="92" cy="126" r="35" />
    <path d="M22 50.5V34M162 50.5V34M12 206v18M172 206v18" />
    <Length from={[22, 30]} to={[162, 30]} />
    <Middle at={[92, 19]}>28 mm</Middle>
    <Length from={[57, 135]} to={[127, 135]} />
    <Middle at={[92, 125]}>14 mm</Middle>
    <Length from={[12, 228]} to={[172, 228]} />
    <Middle at={[92, 253]}>32 mm</Middle>

    <rect x="216" y="200" width="160" height="6" />
    <rect x="253.5" y="177" width="85" height="23" />
    <rect x="260" y="140" width="72" height="37" />
    <path d="M266 140V113H326V140M266 119H326M266 126H326M266 133H326" />
    <rect className={css.solid} x="261" y="95.5" width="70" height="17.5" />
    <path className={css.solid} d="M264 95.5A51.3 51.3 0 0 1 328 95.5z" />
    <path d="M300 84.5H394M380 206H394" />
    <Length from={[398, 84.5]} to={[398, 206]} />
    <text x="410" y="151">
      24.3 mm
    </text>
  </Figure>
)

/** the plug board from the side, 9 to a millimetre */
export const PlugBoard = () => (
  <Figure size={[480, 176]} label="转接板的侧面：转接板正面到插头尖端 11.94 mm">
    <path className={css.solid} d="M124.9 121V22q0-4 4-4h66.2q4 0 4 4v99z" />
    <rect x="119.7" y="121" width="84.6" height="29.5" rx="3" />
    <rect x="90" y="150.5" width="144" height="14.4" />
    <path d="M203 18H266M238 150.5H266" />
    <Length from={[270, 18]} to={[270, 150.5]} />
    <text x="284" y="90">
      11.94 mm
    </text>
  </Figure>
)

/** the plug of the camera's own cable, seen into its opening, 24 to a millimetre */
export const Plug = () => (
  <Figure
    size={[480, 160]}
    label="正对 USB 插头的口，塑料在下：四个触点从左到右是 GND、D+、D-、5V"
  >
    <rect x="96" y="10" width="288" height="108" rx="9" />
    <rect x="103" y="17" width="274" height="94" rx="4" />
    <path className={css.solid} d="M103 66H377v41q0 4-4 4H107q-4 0-4-4z" />
    {(
      [
        [156, 'GND'],
        [216, 'D+'],
        [264, 'D-'],
        [324, '5V'],
      ] as const
    ).map(([x, name]) => (
      <g key={name}>
        <rect className={css.metal} x={x - 14} y="59" width="28" height="7" />
        <Middle at={[x, 145]}>{name}</Middle>
      </g>
    ))}
  </Figure>
)

/** the ports of the computer, 5 to a millimetre */
export const Ports = () => (
  <Figure
    size={[480, 246]}
    label="单板电脑的接口：中间的 USB-C 口接摄像头的数据线，靠边的 USB-C 口接充电宝"
  >
    <rect x="77.5" y="8" width="325" height="150" rx="16" />
    {[
      [95, 25.5],
      [385, 25.5],
      [95, 140.5],
      [385, 140.5],
    ].map(([x, y]) => (
      <circle key={`${x} ${y}`} cx={x} cy={y} r="6.75" />
    ))}
    <rect x="112.5" y="13" width="255" height="25" />
    <path
      className={css.pins}
      d="M119.4 19.2H362M119.4 31.9H362"
      strokeDasharray="0 12.7"
    />
    <rect x="180.5" y="59" width="76" height="76" />
    <rect x="266.8" y="45.5" width="50.5" height="75.5" />
    <rect x="111.3" y="50.5" width="53.5" height="58" />
    <rect x="123.5" y="126" width="32.5" height="37.5" />
    <rect className={css.solid} x="262.7" y="126.3" width="44.6" height="38" />
    <rect className={css.solid} x="325.2" y="126.3" width="44.6" height="38" />
    <path
      className={css.wire}
      d="M285 164.3V214M347.5 164.3V190q0 6 6 6H372q6 0 6 6v12"
    />
    <text x="295" y="238" textAnchor="end">
      摄像头的数据线
    </text>
    <Middle at={[378, 238]}>充电宝</Middle>
  </Figure>
)

const RED = '#d0342c'
const BLUE = '#2f7fe0'

/** every wire between the parts */
export const Wiring = () => (
  <Figure
    size={[480, 742]}
    label="接线图：四个摄像头和指示灯接到集线器小板，数据线从集线器接到单板电脑中间的 USB-C 口，充电宝经转接板给单板电脑供电"
  >
    <rect x="300" y="8" width="172" height="310" rx="6" />
    <Middle at={[408, 170]}>集线器小板</Middle>
    {(
      [
        ['左侧摄像头', 40, '75 mm', 'USB4'],
        ['左前摄像头', 96, '42 mm', 'USB1'],
        ['右前摄像头', 230, '67 mm', 'USB2'],
        ['右侧摄像头', 286, '100 mm', 'USB3'],
      ] as const
    ).map(([name, y, length, port]) => (
      <g key={port}>
        <text x="8" y={y + 6}>
          {name}
        </text>
        <path className={css.wire} d={`M110 ${y}H300`} />
        <Middle at={[205, y - 9]}>{length}</Middle>
        <text x="311" y={y + 6}>
          {port}
        </text>
      </g>
    ))}
    <text x="8" y="169">
      指示灯
    </text>
    <path className={css.wire} d="M74 157H274V108H300" />
    <Middle at={[170, 148]}>黑线，GND</Middle>
    <path className={css.wire} stroke={RED} d="M74 169H274V218H300" />
    <Middle at={[170, 191]}>红线，5V</Middle>

    <Middle at={[408, 306]}>USB_IN</Middle>
    <path className={css.cable} d="M408 318V476" />
    <path className={css.wire} stroke={BLUE} d="M408 392H346V374M346 340V318" />
    <rect x="339" y="340" width="14" height="34" />
    <text x="326" y="354" textAnchor="end">
      5.1 kΩ 直插电阻
    </text>
    <text x="326" y="380" textAnchor="end">
      蓝线（CC）到 GND
    </text>
    <text x="394" y="440" textAnchor="end">
      数据线 505 mm，走头带左侧
    </text>

    <rect x="240" y="476" width="232" height="176" rx="6" />
    <text x="460" y="502" textAnchor="end">
      中间的 USB-C 口
    </text>
    <text x="460" y="584" textAnchor="end">
      单板电脑
    </text>
    <text x="252" y="556">
      第 2、4 脚
    </text>
    <text x="252" y="616">
      第 6 脚
    </text>
    <rect x="8" y="476" width="130" height="176" rx="6" />
    <text x="20" y="502">
      转接板
    </text>
    <text x="126" y="556" textAnchor="end">
      V+
    </text>
    <text x="126" y="616" textAnchor="end">
      V-
    </text>
    <path className={css.wire} stroke={RED} d="M138 550H240" />
    <Middle at={[189, 541]}>红</Middle>
    <path className={css.wire} d="M138 610H240" />
    <Middle at={[189, 601]}>黑</Middle>
    <path className={css.cable} d="M36 652V712" />
    <text x="52" y="688">
      CC 旁焊 5.1 kΩ 贴片电阻
    </text>
    <text x="8" y="736">
      充电宝
    </text>
    <path className={css.wire} d="M430 652V712" />
    <Middle at={[430, 736]}>WiFi 天线</Middle>
  </Figure>
)

/** whole-system architecture: cameras -> hub -> Cubie A7Z -> Bluetooth + 5 GHz Wi-Fi -> phone app */
export const SystemFlow = () => (
  <svg
    className={css.wideDraw}
    viewBox="0 0 780 250"
    role="img"
    aria-label="整机系统框图：四个 DS52M56 摄像头接集线器小板，经 505 mm 数据线连到单板电脑，充电宝供电，蓝牙控制、Wi-Fi 传画面到手机 App"
  >
    <rect className={css.solid} x="8" y="14" width="176" height="162" rx="8" />
    <text x="96" y="42" textAnchor="middle" className={css.drawBold}>
      前盒（额头）
    </text>
    <rect className={css.card} x="20" y="54" width="152" height="34" rx="4" />
    <Middle at={[96, 77]}>4 × DS52M56</Middle>
    <rect className={css.card} x="20" y="96" width="152" height="32" rx="4" />
    <Middle at={[96, 118]}>FE1.1s 集线器</Middle>
    <rect className={css.card} x="20" y="136" width="152" height="28" rx="4" />
    <Middle at={[96, 156]}>5 V 白色 LED</Middle>

    <path className={css.cable} d="M184 96H276" />
    <Middle at={[230, 82]}>505 mm</Middle>
    <Middle at={[230, 120]}>USB-C 线</Middle>

    <rect className={css.solid} x="276" y="14" width="212" height="222" rx="8" />
    <text x="382" y="42" textAnchor="middle" className={css.drawBold}>
      后盒（后脑）
    </text>
    <rect className={css.card} x="296" y="54" width="178" height="48" rx="4" />
    <Middle at={[385, 76]}>瑞莎 Cubie A7Z</Middle>
    <text x="385" y="96" textAnchor="middle" className={css.drawMuted}>
      Linux + recorder
    </text>
    <rect className={css.card} x="296" y="112" width="178" height="36" rx="4" />
    <Middle at={[385, 136]}>128 GB microSD 卡</Middle>
    <rect className={css.card} x="296" y="166" width="178" height="56" rx="4" />
    <Middle at={[385, 190]}>奈特科尔 NB Air</Middle>
    <text x="385" y="212" textAnchor="middle" className={css.drawMuted}>
      4900 mAh 供电
    </text>
    <path className={css.wire} stroke={RED} d="M296 194H284V78H296" />

    <path
      className={css.wire}
      stroke={BLUE}
      strokeDasharray="6 4"
      d="M488 76H600"
    />
    <Middle at={[544, 62]}>蓝牙 BLE</Middle>
    <Middle at={[544, 98]}>配对 · 启停</Middle>

    <path className={css.wire} stroke="#ff5a1f" d="M488 152H600" />
    <Middle at={[544, 138]}>5 GHz Wi-Fi</Middle>
    <Middle at={[544, 174]}>预览 · 传视频</Middle>

    <rect
      className={css.solid}
      x="600"
      y="34"
      width="172"
      height="170"
      rx="14"
    />
    <rect className={css.card} x="612" y="48" width="148" height="142" rx="6" />
    <text x="686" y="84" textAnchor="middle" className={css.drawBold}>
      手机 App
    </text>
    <Middle at={[686, 114]}>Android 10+</Middle>
    <Middle at={[686, 142]}>iPhone iOS 18+</Middle>
    <text x="686" y="172" textAnchor="middle" className={css.drawMuted}>
      四路预览与回放
    </text>
  </svg>
)

/** four-step firmware flashing & turnkey setup flow before step 17 */
export const FirmwareFlow = () => (
  <svg
    className={css.wideDraw}
    viewBox="0 0 780 194"
    role="img"
    aria-label="四步写卡与安装固件流程：写 Debian 系统卡、拷入安装包、运行一键脚本并扫描 4 路摄像头、安全关机回到第 17 步"
  >
    {(
      [
        [
          8,
          '第 A 步 · 写系统卡',
          '读卡器插电脑',
          'BalenaEtcher',
          '写入瑞莎 Debian',
          '128 GB microSD',
        ],
        [
          206,
          '第 B 步 · 拷安装包',
          '插卡开机联网',
          '拷入 recorder',
          'head-ds52m56',
          '与一键安装脚本',
        ],
        [
          404,
          '第 C 步 · 一键安装',
          'setup-recorder',
          '自动配热点蓝牙',
          'recorder look',
          '填入 4 路 USB 口',
        ],
        [
          602,
          '第 D 步 · 确认封盒',
          '重启服务并验机',
          'sudo poweroff',
          '再回到第 17 步',
          '装入后盒封盖',
        ],
      ] as const
    ).map(([x, head, l1, l2, l3, l4], idx) => (
      <g key={head}>
        <rect
          className={css.solid}
          x={x}
          y="14"
          width={idx === 3 ? 170 : 172}
          height="166"
          rx="8"
        />
        <text
          x={x + (idx === 3 ? 85 : 86)}
          y="42"
          textAnchor="middle"
          className={css.drawBold}
        >
          {head}
        </text>
        <Middle at={[x + (idx === 3 ? 85 : 86), 76]}>{l1}</Middle>
        <Middle at={[x + (idx === 3 ? 85 : 86), 104]}>{l2}</Middle>
        <Middle at={[x + (idx === 3 ? 85 : 86), 132]}>{l3}</Middle>
        <text
          x={x + (idx === 3 ? 85 : 86)}
          y="160"
          textAnchor="middle"
          className={css.drawMuted}
        >
          {l4}
        </text>
        {idx < 3 && (
          <path
            className={css.length}
            d={`M${x + 172} 97H${x + 196}M${x + 190} 91L${x + 196} 97L${x + 190} 103`}
          />
        )}
      </g>
    ))}
  </svg>
)

/** two ways to add a second phone */
export const PairingFlow = () => (
  <svg
    className={css.wideDraw}
    viewBox="0 0 780 184"
    role="img"
    aria-label="换新手机或连接第二台手机的两种方法：原手机点再连一台手机，或原手机不在身边时连续拔插充电宝两次"
  >
    <rect className={css.solid} x="8" y="14" width="370" height="156" rx="8" />
    <text x="193" y="44" textAnchor="middle" className={css.drawBold}>
      方法一 · 原手机在身边（推荐）
    </text>
    <Middle at={[193, 80]}>1. 打开已配对手机的 App</Middle>
    <Middle at={[193, 110]}>2. 点底部“设备”→ 点记录仪</Middle>
    <Middle at={[193, 140]}>3. 点“再连一台手机”→ 新手机连接</Middle>

    <rect className={css.solid} x="402" y="14" width="370" height="156" rx="8" />
    <text x="587" y="44" textAnchor="middle" className={css.drawBold}>
      方法二 · 原手机不在身边
    </text>
    <Middle at={[587, 80]}>1. 新手机打开 App 点“同意并连接”</Middle>
    <Middle at={[587, 110]}>2. 拔出充电宝再推入，等页面变化</Middle>
    <Middle at={[587, 140]}>3. 看到提示后，再拔插充电宝一次</Middle>
  </svg>
)
