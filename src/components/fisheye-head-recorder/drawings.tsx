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
      数据线 480 mm，走头带左侧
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
