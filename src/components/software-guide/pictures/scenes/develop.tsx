// H: change the app and the program yourself, with the agent
import { Chat, nameOf } from '../apps'
import { File, Icon, Window } from '../desk'
import {
  Badge,
  BLUE,
  GREEN,
  INK,
  Late,
  Lead,
  Out,
  Photo,
  RED,
  Ring,
  Say,
  SOFT,
  Straight,
  T,
  Tick,
  Waves,
  type Scene,
} from '../kit'
import {
  AppSign,
  OnPhone,
  Phone,
  PhoneAsk,
  place,
  Row,
  Status,
  Title,
} from '../phone'
import ready from '../app-ready.webp'
import css from '../picture.module.css'

const source: Scene = ({ os }) => (
  <>
    <Window os={os} x={28} y={60} w={330} h={406} title="记录仪">
      <File
        os={os}
        kind="folder"
        x={165}
        y={86}
        k={1.35}
        name={['code']}
        s={29}
      />
      <Icon os={os} kind="md" x={92} y={270} k={0.95} />
      <Icon os={os} kind="folder" x={236} y={270} k={0.95} />
      <T x={92} y={336} s={21} c={SOFT} a="middle">
        安装说明.md
      </T>
      <T x={236} y={336} s={21} c={SOFT} a="middle">
        软件包
      </T>
    </Window>
    <Ring x={104} y={130} w={178} h={186} r={18} at={300} />
    <Straight from={[368, 214]} to={[424, 214]} thick={12} at={700} />
    <Late at={1000}>
      <Window os={os} x={438} y={60} w={334} h={406} title="code">
        {(
          [
            ['folder', 'android', '安卓 App'],
            ['folder', 'iphone', 'iPhone App'],
            ['folder', 'crates', '记录仪的程序'],
            ['folder', 'tools', '小工具'],
            ['md', 'README.md', '先读它'],
          ] as const
        ).map(([kind, name, what], i) => (
          <g key={name} transform={`translate(0 ${38 + i * 64})`}>
            <Icon os={os} kind={kind} x={44} y={0} k={0.46} />
            <T x={80} y={0} s={24} w={600}>
              {name}
            </T>
            <T x={316} y={0} s={20} c={SOFT} a="end">
              {what}
            </T>
          </g>
        ))}
      </Window>
    </Late>
  </>
)

const Done = ({ y, name }: { readonly y: number; readonly name: string }) => (
  <g transform={`translate(0 ${y})`}>
    <Tick x={14} y={0} k={1.1} />
    <T x={40} y={0} s={25}>
      {name}
    </T>
  </g>
)
const tools: Scene = (all) => (
  <Chat
    {...all}
    x={40}
    y={34}
    w={720}
    h={532}
    talk={[
      {
        me: true,
        lines: [
          '请照安装说明的 H 章，装好开发工具，',
          '先把原来的 App 编译一遍。',
        ],
      },
      {
        lines: ['原来的 App 编译好了。'],
        art: (
          <>
            {['Android Studio', 'Android SDK 36', 'NDK', 'Rust'].map(
              (name, i) => (
                <Done key={name} y={12 + i * 42} name={name} />
              )
            )}
          </>
        ),
        high: 184,
      },
    ]}
    writing={[]}
  />
)

const developer: Scene = () => {
  const phone = { x: 60, y: 40, w: 440 }
  return (
    <>
      <Phone {...phone}>
        <Status />
        <Title>关于手机</Title>
        <Row y={156} name="Android 版本" value="15" s={35} />
        <Row y={250} name="存储空间" value="96 GB 可用" />
        <Row y={344} name="版本号" value="1.0.14" s={35} />
        <Row y={438} name="序列号" value="••••" />
        <Late at={1300}>
          <rect x={54} y={570} width={432} height={72} rx={36} fill="#2b2b2e" />
          <T x={270} y={606} s={30} c="#fff" a="middle">
            您现在处于开发者模式！
          </T>
        </Late>
      </Phone>
      <OnPhone phone={phone} box={[12, 338, 528, 436]} at={300} />
      {Array.from({ length: 7 }, (_, i) => (
        <Late key={i} at={500 + i * 110}>
          <circle
            cx={556 + (i % 4) * 58}
            cy={i > 3 ? 384 : 326}
            r={22}
            fill="none"
            stroke="#ff5a1f"
            strokeWidth={5}
          />
          <circle
            cx={556 + (i % 4) * 58}
            cy={i > 3 ? 384 : 326}
            r={9}
            fill="#ff5a1f"
          />
        </Late>
      ))}
      <Out x={640} y={252} s={34} w={700} a="middle">
        连续点 7 下
      </Out>
    </>
  )
}

const debugging: Scene = () => {
  const phone = { x: 170, y: 40, w: 460 }
  return (
    <>
      <Phone {...phone}>
        <Status />
        <Title>开发者选项</Title>
        <Row y={156} name="开发者选项" on h={104} s={35} />
        <Row y={270} name="USB 调试" on h={104} s={35} />
        <Row y={384} name="USB 安装" on h={104} s={35} />
        <Row y={498} name="无线调试" on={false} h={104} s={35} />
      </Phone>
      <OnPhone phone={phone} box={[12, 264, 528, 372]} at={400} />
      <Lead x={704} y={470} to={place(phone, 528, 430)} s={24} quiet at={900}>
        小米要开
      </Lead>
    </>
  )
}

const Laptop = ({
  x,
  y,
  children,
}: {
  readonly x: number
  readonly y: number
  readonly children?: React.ReactNode
}) => (
  <g transform={`translate(${x} ${y})`} className={css.window}>
    <rect width={330} height={214} rx={14} fill="#26272a" />
    <rect x={10} y={10} width={310} height={194} rx={6} fill="#dfe8f7" />
    {children}
    <path d="M-30 214h390l-14 22H-16z" fill="#b9bdc3" />
  </g>
)
const allowUsb: Scene = ({ tool }) => {
  const phone = { x: 404, y: -286, w: 370 }
  return (
    <>
      <path
        d="M340 340C440 340 384 566 500 566S589 540 589 486"
        fill="none"
        stroke="#8d9199"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Laptop x={40} y={150}>
        <T x={165} y={92} s={30} w={700} a="middle">
          {nameOf(tool)}
        </T>
        <T x={165} y={136} s={24} c={SOFT} a="middle">
          等手机点允许……
        </T>
      </Laptop>
      <Phone {...phone} w={370}>
        <PhoneAsk
          y={640}
          title={['允许 USB 调试吗？']}
          field={
            <>
              <rect width={34} height={34} rx={7} fill={BLUE} y={8} />
              <Tick x={17} y={25} k={1} c="#fff" />
              <T x={46} y={26} s={27}>
                一律允许使用这台计算机进行调试
              </T>
            </>
          }
          buttons={['取消', '允许']}
          chosen={1}
          phone={370}
        />
      </Phone>
    </>
  )
}

const saveFirst: Scene = ({ os }) => (
  <>
    <Window os={os} x={24} y={96} w={372} h={350} title="录像">
      {['0007 抓杯子', '0008 倒水', '0009 拧瓶盖'].map((name, i) => (
        <g key={name} transform={`translate(0 ${52 + i * 84})`}>
          <Icon os={os} kind="mp4" x={56} y={0} k={0.62} />
          <T x={104} y={0} s={27}>
            {name}
          </T>
          <Tick x={326} y={0} k={1.5} />
        </g>
      ))}
    </Window>
    <Badge x={24} y={96} n={1} at={300} />
    <Out x={210} y={494} s={28} w={600} a="middle">
      先都存到电脑
    </Out>
    <Straight from={[408, 270]} to={[458, 270]} thick={11} at={600} />
    <Late at={800}>
      <Phone x={474} y={40} w={300} fill="#b9c8e8">
        <Status />
        <AppSign x={70} y={420} s={150} />
        <T x={145} y={606} s={36} w={600} a="middle">
          记录仪
        </T>
        <rect x={60} y={196} width={360} height={184} rx={34} fill="#fff" />
        <T x={100} y={242} s={38}>
          应用信息
        </T>
        <path d="M84 288H396" stroke="#e3e1dc" strokeWidth={3} />
        <T x={100} y={334} s={40} w={600} c={RED}>
          卸载
        </T>
      </Phone>
      <OnPhone
        phone={{ x: 474, y: 40, w: 300 }}
        box={[70, 294, 410, 374]}
        r={18}
        n={2}
        at={1200}
        side="right"
      />
    </Late>
  </>
)

const sayChange: Scene = (all) => (
  <Chat
    {...all}
    x={40}
    y={24}
    w={720}
    h={552}
    talk={[
      {
        me: true,
        lines: ['把这一行改成“准备好了，点这里”，', '改好以后装到我的手机上。'],
        high: 164,
        art: (
          <>
            <Photo
              src={ready.src}
              x={0}
              y={0}
              w={330}
              h={715}
              cut={{ x: 0, y: 14, w: 330, h: 136 }}
              r={12}
            />
            <Ring x={106} y={20} w={118} h={36} r={8} at={500} />
          </>
        ),
      },
      {
        lines: ['改好了，测试通过，', '已经装到手机上。'],
      },
    ]}
    writing={[]}
  />
)

const see: Scene = () => {
  const before = { x: 56, y: 88, w: 308 }
  const now = { x: 436, y: 88, w: 308 }
  return (
    <>
      <Phone {...before} screen="ready" />
      <Straight from={[374, 320]} to={[426, 320]} thick={12} at={300} />
      <Late at={600}>
        <Phone {...now} screen="ready">
          <rect x={150} y={42} width={240} height={42} fill="#000" />
          <T x={270} y={62} s={26} w={600} c="#fff" a="middle">
            准备好了，点这里
          </T>
        </Phone>
        <OnPhone phone={now} box={[142, 38, 398, 88]} r={12} at={1000} />
      </Late>
      <Out x={210} y={48} s={30} w={600} a="middle">
        原来
      </Out>
      <Out x={590} y={48} s={30} w={600} a="middle">
        改好了
      </Out>
    </>
  )
}

const Panel = ({
  i,
  under,
  children,
}: {
  readonly i: number
  readonly under: string
  readonly children: React.ReactNode
}) => (
  <Late at={i * 600}>
    <g transform={`translate(${22 + i * 258} 128)`}>
      <rect
        width={240}
        height={270}
        rx={20}
        fill="#fff"
        className={css.window}
      />
      {children}
      <Badge x={22} y={4} n={i + 1} at={i * 600 + 200} />
      <Out x={120} y={312} s={26} w={600} a="middle">
        {under}
      </Out>
    </g>
  </Late>
)
const recorder: Scene = () => (
  <>
    <Panel i={0} under="编译出新程序">
      <rect x={28} y={62} width={184} height={126} rx={12} fill={INK} />
      <T x={46} y={98} s={22} c="#9a9a9a" mono>
        cargo build
      </T>
      <T x={46} y={140} s={23} c="#5fd38a" mono>
        ✓ 测试通过
      </T>
      <T x={120} y={226} s={24} c={SOFT} a="middle">
        智能体来做
      </T>
    </Panel>
    <Panel i={1} under="电脑换到这个 Wi-Fi">
      <Waves x={120} y={164} k={4.6} c={BLUE} />
      <T x={120} y={218} s={25} w={600} a="middle">
        Recorder-A7-…
      </T>
    </Panel>
    <Panel i={2} under="装好，四个 ✓">
      {['程序在运行', '空间够', '蓝牙正常', 'Wi-Fi 正常'].map((name, i) => (
        <g key={name} transform={`translate(0 ${62 + i * 48})`}>
          <Tick x={42} y={0} k={1.3} c={GREEN} />
          <T x={72} y={0} s={26}>
            {name}
          </T>
        </g>
      ))}
    </Panel>
    <Straight from={[260, 262]} to={[284, 262]} thick={8} at={500} />
    <Straight from={[518, 262]} to={[542, 262]} thick={8} at={1100} />
  </>
)

const iphone: Scene = () => {
  const phone = { x: 556, y: 126, w: 212 }
  return (
    <>
      <path
        d="M300 430C300 500 420 590 560 590S662 592 662 566"
        fill="none"
        stroke="#8d9199"
        strokeWidth={9}
        strokeLinecap="round"
      />
      <Window
        os="mac"
        x={30}
        y={60}
        w={500}
        h={400}
        fill="#f7f7f8"
        bar="#eceaf0"
      >
        <path d="M112-34v18l15-9z" fill={INK} />
        <T x={150} y={-25} s={21} w={600}>
          Recorder
        </T>
        <T x={270} y={-25} s={21} c={SOFT}>
          › 我的 iPhone
        </T>
        <rect width={150} height={350} fill="#ecebf1" />
        {['Recorder', 'CameraView', 'Look', 'Words'].map((name, i) => (
          <T key={name} x={22} y={36 + i * 40} s={20} c={i ? SOFT : INK}>
            {name}
          </T>
        ))}
        {[190, 250, 150, 270, 220, 130, 200].map((w, i) => (
          <rect
            key={i}
            x={178 + (i % 3) * 18}
            y={32 + i * 40}
            width={w}
            height={13}
            rx={6}
            fill={['#c9a5e8', '#9db7e6', '#c6c6cc'][i % 3]}
          />
        ))}
      </Window>
      <Ring x={128} y={64} w={46} h={42} r={10} at={400} />
      <Say x={250} y={34} s={25} at={700}>
        点 ▶ 运行
      </Say>
      <Late at={900}>
        <Phone {...phone} screen="ready" />
      </Late>
      <Out x={190} y={512} s={26} a="middle">
        Mac 上的 Xcode
      </Out>
    </>
  )
}

export const develop: Record<string, Scene> = {
  source,
  tools,
  'developer-mode': developer,
  'usb-debugging': debugging,
  'usb-allow': allowUsb,
  'save-first': saveFirst,
  'say-change': sayChange,
  'see-change': see,
  'change-recorder': recorder,
  iphone,
}
