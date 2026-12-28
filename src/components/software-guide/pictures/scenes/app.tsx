// E: the app comes onto the phone
import { APP } from '../../pack'
import { CODE } from '../code'
import { Icon } from '../desk'
import {
  BLUE,
  Late,
  Lead,
  Note,
  Out,
  SOFT,
  Straight,
  T,
  Tick,
  type Scene,
} from '../kit'
import {
  AppSign,
  OnPhone,
  Phone,
  PhoneAsk,
  place,
  Row,
  SPOT,
  Status,
  Title,
} from '../phone'
import ready from '../app-ready.webp'
import css from '../picture.module.css'
import { Photo } from '../kit'
import { Thing } from '../things'

const phoneCheck: Scene = () => {
  const phone = { x: 70, y: 40, w: 420 }
  return (
    <>
      <Phone {...phone}>
        <Status />
        <Title>关于手机</Title>
        <Row y={156} name="型号" value="我的手机" />
        <Row y={250} name="处理器" value="八核" />
        <Row y={344} name="运行内存" value="8 GB" />
        <Row y={438} name="Android 版本" value="15" s={35} />
        <Row y={532} name="存储空间" value="96 GB 可用" />
        <Row y={626} name="版本号" value="1.0.14" />
      </Phone>
      <OnPhone phone={phone} box={[14, 432, 526, 528]} at={300} />
      <Lead x={646} y={250} to={place(phone, 528, 480)} s={28} at={700}>
        10 或更大就行
      </Lead>
    </>
  )
}

const download: Scene = () => {
  const phone = { x: 448, y: 70, w: 320 }
  const k = 300 / CODE.size
  return (
    <>
      <rect
        x={38}
        y={76}
        width={352}
        height={410}
        rx={24}
        fill="#fff"
        className={css.window}
      />
      <path
        d={CODE.d}
        transform={`translate(64 102) scale(${k})`}
        fill="#111"
        shapeRendering="crispEdges"
      />
      <T x={214} y={446} s={28} w={600} a="middle">
        用浏览器或相机扫
      </T>
      <Straight from={[398, 268]} to={[440, 268]} thick={9} at={400} />
      <Phone {...phone}>
        <Status />
        <g transform="translate(270 330)">
          <Icon os="mac" kind="apk" x={0} y={0} k={2.5} />
        </g>
        <T x={270} y={500} s={42} w={700} a="middle">
          {APP.name}
        </T>
        <T x={270} y={556} s={34} c={SOFT} a="middle">
          约 32 MB
        </T>
        <g transform="translate(150 640)">
          <Tick x={0} y={0} k={1.8} />
          <T x={34} y={0} s={40} w={600}>
            下载完成
          </T>
        </g>
      </Phone>
      <Late at={900}>
        <Out x={214} y={540} s={26} a="middle">
          不要用微信扫
        </Out>
      </Late>
    </>
  )
}

const installApp: Scene = () => {
  const one = { x: 30, y: 46, w: 350 }
  const two = { x: 420, y: 46, w: 350 }
  return (
    <>
      <Phone {...one}>
        <Status />
        <PhoneAsk
          y={300}
          title={[
            '出于安全考虑，您的手机',
            '目前不允许安装来自此',
            '来源的未知应用。',
          ]}
          text={['您可以在“设置”中对此进行更改。']}
          buttons={['取消', '设置']}
          chosen={1}
          n={1}
          phone={350}
        />
      </Phone>
      <Straight from={[388, 330]} to={[424, 330]} thick={9} at={900} />
      <Late at={1000}>
        <Phone {...two}>
          <Status />
          <Title>安装未知应用</Title>
          <g transform="translate(270 270)">
            <rect
              x={-52}
              y={-52}
              width={104}
              height={104}
              rx={26}
              fill={BLUE}
            />
            <path
              d="M0-26a26 26 0 100 52 26 26 0 100-52M-26 0h52M0-26c-16 16-16 36 0 52M0-26c16 16 16 36 0 52"
              stroke="#fff"
              strokeWidth={4}
              fill="none"
            />
          </g>
          <T x={270} y={362} s={34} a="middle">
            浏览器
          </T>
          <Row y={440} name="允许来自此来源的应用" h={120} s={36} on />
        </Phone>
        <OnPhone
          phone={two}
          box={[12, 434, 528, 558]}
          n={2}
          at={1400}
          side="right"
        />
      </Late>
    </>
  )
}

const Tile = ({
  x,
  y,
  name,
  on,
  children,
}: {
  readonly x: number
  readonly y: number
  readonly name: string
  readonly on?: boolean
  readonly children: React.ReactNode
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={242} height={130} rx={34} fill={on ? BLUE : '#fff'} />
    <g
      transform="translate(56 65)"
      stroke={on ? '#fff' : '#77777c'}
      strokeWidth={5}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </g>
    <T x={102} y={65} s={34} w={600} c={on ? '#fff' : '#77777c'}>
      {name}
    </T>
  </g>
)
const radios: Scene = () => {
  const phone = { x: 178, y: 30, w: 444 }
  return (
    <>
      <Phone {...phone} fill="#d9dce3">
        <Status />
        <Tile x={20} y={96} name="WLAN" on>
          <path d="M-9 8a13 13 0 0118 0M-19-3a27 27 0 0138 0M-29-14a41 41 0 0158 0" />
          <circle cy={19} r={3} fill="#fff" />
        </Tile>
        <Tile x={278} y={96} name="蓝牙" on>
          <path d="M-14-14l28 28L0 28v-56l14 14-28 28" />
        </Tile>
        <Tile x={20} y={244} name="数据">
          <path d="M-10 20v-40l-10 10M10-20v40l10-10" />
        </Tile>
        <Tile x={278} y={244} name="静音">
          <path d="M-16 12c6-6 4-26 16-26s10 20 16 26zM-5 21h10" />
        </Tile>
        <rect x={20} y={404} width={500} height={64} rx={32} fill="#fff" />
        <rect x={20} y={404} width={300} height={64} rx={32} fill="#b9c4d6" />
      </Phone>
      <OnPhone phone={phone} box={[8, 84, 532, 238]} r={30} at={500} />
      <Straight from={[90, 60]} to={[90, 230]} thick={12} at={100} />
      <Out x={90} y={270} s={26} w={600} a="middle">
        往下拉
      </Out>
      <Late at={1100}>
        <Note x={400} y={490} lines={['两个都亮着']} s={30} />
      </Late>
    </>
  )
}

const agree: Scene = () => {
  const phone = { x: 170, y: -372, w: 460 }
  return (
    <>
      <Phone {...phone} screen="first" />
      <OnPhone phone={phone} box={SPOT.agree} at={400} />
    </>
  )
}

const allow: Scene = () => {
  const one = { x: 24, y: 40, w: 366 }
  const two = { x: 410, y: -252, w: 366 }
  return (
    <>
      <Phone {...one}>
        <Status />
        <PhoneAsk
          y={240}
          title={[
            '要允许“记录仪”查找、',
            '连接到附近设备以及确定',
            '附近设备的相对位置吗？',
          ]}
          buttons={['不允许', '允许']}
          chosen={1}
          n={1}
          phone={366}
        />
      </Phone>
      <Late at={900}>
        <Phone {...two} screen="pairing" />
        <OnPhone phone={two} box={SPOT.allow} n={2} at={1300} side="right" />
      </Late>
    </>
  )
}

const keep: Scene = () => (
  <Phone x={170} y={40} w={460}>
    <Status />
    <PhoneAsk
      y={210}
      title={['使用此网络将无法访问互', '联网。要继续保持连接吗？']}
      buttons={['否', '是']}
      chosen={1}
      at={0}
    />
  </Phone>
)

const NAMES = ['左前镜头', '右前镜头', '左侧镜头', '右侧镜头'] as const
/** the first page of the app as long as no camera is connected */
const Dark = () => (
  <>
    <rect width={540} height={1170} fill="#000" />
    <Status c="#fff" />
    <T x={270} y={62} s={25} w={500} c="#fff" a="middle">
      头上的镜头都没有画面，看看它们的线
    </T>
    {NAMES.map((name, i) => {
      const x = i % 2 ? 272 : 26
      const y = i > 1 ? 539 : 104
      return (
        <g key={name}>
          <rect x={x} y={y} width={243} height={432} rx={20} fill="#16181a" />
          <T x={x + 121} y={y + 190} s={29} w={600} c="#fff" a="middle">
            {name}
          </T>
          <T x={x + 121} y={y + 232} s={26} c="#b4b8bd" a="middle">
            没有画面
          </T>
          {i === 0 && (
            <>
              <rect
                x={x + 34}
                y={y + 274}
                width={175}
                height={56}
                rx={28}
                fill="#2b2e31"
              />
              <T x={x + 121} y={y + 302} s={26} c="#fff" a="middle">
                重启记录仪
              </T>
            </>
          )}
        </g>
      )
    })}
    <circle cx={270} cy={1055} r={47} fill="#D9291C" />
    <Photo
      src={ready.src}
      w={540}
      h={1170}
      cut={{ x: 424, y: 999, w: 70, h: 70 }}
      r={16}
    />
    <T x={459} y={1086} s={20} c="#b4b8bd" a="middle">
      设备
    </T>
  </>
)
const first: Scene = () => {
  const phone = { x: 40, y: -6, w: 292 }
  const top = place(phone, 480, 62)
  const red = place(phone, 330, 1055)
  return (
    <>
      <Phone {...phone}>
        <Dark />
      </Phone>
      <Late at={300}>
        <path
          d={`M360 96L${top[0]} ${top[1]}`}
          stroke="#8a8883"
          strokeWidth={3.5}
        />
        <rect
          x={354}
          y={56}
          width={426}
          height={96}
          rx={16}
          fill="#000"
          stroke="#55585d"
          strokeWidth={1.5}
        />
        <T x={567} y={86} s={25} w={500} c="#fff" a="middle">
          头上的镜头都没有画面，
        </T>
        <T x={567} y={120} s={25} w={500} c="#fff" a="middle">
          看看它们的线
        </T>
      </Late>
      <Note
        x={567}
        y={262}
        lines={['现在还没有插镜头，', '就是这个样子，是正常的']}
        s={27}
        at={700}
      />
      <Lead x={560} y={532} to={red} s={28} at={1000}>
        有红色的圆按钮
      </Lead>
    </>
  )
}

const battery: Scene = () => {
  const phone = { x: 178, y: 34, w: 444 }
  const Choice = ({
    y,
    name,
    on,
  }: {
    readonly y: number
    readonly name: string
    readonly on?: boolean
  }) => (
    <Row y={y} name={name} h={104} s={34}>
      <circle
        cx={456}
        cy={48}
        r={19}
        fill="none"
        stroke={on ? BLUE : '#b5b5ba'}
        strokeWidth={5}
      />
      {on && <circle cx={456} cy={48} r={10} fill={BLUE} />}
    </Row>
  )
  return (
    <>
      <Phone {...phone}>
        <Status />
        <Title>省电策略</Title>
        <AppSign x={36} y={150} s={88} />
        <T x={148} y={194} s={38} w={600}>
          记录仪
        </T>
        <Choice y={270} name="不限制" on />
        <Choice y={378} name="智能限制后台" />
        <Choice y={486} name="禁止后台运行" />
      </Phone>
      <OnPhone phone={phone} box={[12, 264, 528, 372]} at={400} />
    </>
  )
}

const off: Scene = ({ dark }) => (
  <>
    <Thing name="off" dark={dark} />
    <Straight from={[664, 356]} to={[664, 484]} thick={13} at={200} />
    <Lead x={642} y={536} to={[590, 470]} n={1} at={500}>
      先拔充电线
    </Lead>
    <Straight from={[250, 114]} to={[250, 24]} thick={13} at={900} />
    <Lead x={446} y={58} to={[266, 134]} n={2} at={1200}>
      直着往上取下
    </Lead>
    <Lead x={696} y={136} to={[668, 238]} quiet at={1500}>
      卡留在里面
    </Lead>
  </>
)

export const app: Record<string, Scene> = {
  'phone-check': phoneCheck,
  'app-download': download,
  'app-install': installApp,
  'phone-radios': radios,
  'app-agree': agree,
  'app-allow': allow,
  'keep-wifi': keep,
  'app-ready': first,
  'battery-free': battery,
  'power-off': off,
}
