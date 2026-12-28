// A: the computer and the agent
import { FIRST_WORDS } from '../../agent'
import { AgentIcon, AskCard, Chat, Input, nameOf, Start } from '../apps'
import {
  Browser,
  Button,
  Desk,
  Downloads,
  File,
  Icon,
  Menu,
  PageButton,
  Picker,
  rowOf,
  Uac,
  Window,
} from '../desk'
import {
  Badge,
  BLUE,
  Cursor,
  Enter,
  INK,
  Key,
  Late,
  LINE,
  Mouse,
  Out,
  Ring,
  Say,
  SOFT,
  Straight,
  T,
  Tick,
  type Scene,
} from '../kit'
import css from '../picture.module.css'

const Drive = ({
  y,
  name,
  free,
  part,
}: {
  readonly y: number
  readonly name: string
  readonly free: string
  readonly part: number
}) => (
  <g transform={`translate(40 ${y})`}>
    <rect y={12} width={96} height={56} rx={8} fill="#b9bec5" />
    <rect y={52} width={96} height={16} rx={5} fill="#8d939b" />
    <circle cx={80} cy={60} r={3.6} fill="#5ad07a" />
    <T x={122} y={12} s={26} w={600}>
      {name}
    </T>
    <rect x={122} y={34} width={420} height={24} fill="#e4e2dd" />
    <rect x={122} y={34} width={420 * part} height={24} fill={BLUE} />
    <T x={122} y={86} s={27}>
      {free}
    </T>
  </g>
)

const AppleSign = ({
  x,
  y,
  k = 1,
}: {
  readonly x: number
  readonly y: number
  readonly k?: number
}) => (
  <path
    transform={`translate(${x} ${y}) scale(${k})`}
    d="M7.5.6C6.3-.1 5-.3 3.8-.3 2.3-.3 1.4.4 0 .4S-2.500-.4-4-.4c-2.500 0-5.400 2.100-5.400 6.500 0 4.200 2.900 9.200 5.400 9.200 1.200 0 2-.8 3.700-.8s2.300.8 3.700.8c2.500 0 4.500-4 5.100-5.900-3.100-1.300-3.500-5.900-1-7.600v-1.200zM4-7.800C2.100-7.700-.300-5.700.100-2.600 2.200-2.600 4.300-4.900 4-7.800z"
    fill={INK}
  />
)

/** 关于本机 */
export const AboutMac = ({
  x,
  y,
  ring,
  n,
}: {
  readonly x: number
  readonly y: number
  readonly ring: 'macos' | 'chip'
  readonly n?: number
}) => {
  const rows = [
    ['芯片', 'Apple M3'],
    ['内存', '16 GB'],
    ['macOS', '15.5'],
  ] as const
  return (
    <Window os="mac" x={x} y={y} w={390} h={420}>
      <g transform="translate(195 74)">
        <rect x={-72} y={-52} width={144} height={92} rx={8} fill="#26272a" />
        <rect x={-65} y={-45} width={130} height={78} rx={3} fill="#7fa7e8" />
        <path d="M-92 40h184l-8 10h-168z" fill="#b6b9be" />
      </g>
      <T x={195} y={160} s={30} w={700} a="middle">
        MacBook Air
      </T>
      {rows.map(([name, value], i) => (
        <g key={name}>
          <T x={150} y={218 + i * 48} s={25} w={600} a="end">
            {name}
          </T>
          <T x={174} y={218 + i * 48} s={25} c="#3b3b3f">
            {value}
          </T>
        </g>
      ))}
      <Ring
        x={50}
        y={ring === 'chip' ? 195 : 291}
        w={276}
        h={46}
        n={n}
        at={900}
      />
    </Window>
  )
}

const check: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <Window os={os} x={50} y={64} w={700} h={456} title="此电脑">
        <T x={40} y={46} s={24} c={SOFT}>
          设备和驱动器
        </T>
        <Drive
          y={86}
          name="Windows (C:)"
          free="186 GB 可用，共 475 GB"
          part={0.61}
        />
        <Drive
          y={234}
          name="资料 (D:)"
          free="402 GB 可用，共 476 GB"
          part={0.16}
        />
        <Ring x={148} y={148} w={330} h={50} at={600} />
      </Window>
      <Say x={540} y={287} s={25} a="start" at={1000}>
        大于 15 GB 就行
      </Say>
    </>
  ) : (
    <>
      <Desk os={os} />
      <rect width={800} height={52} fill="#fff" fillOpacity={0.62} />
      <rect x={16} y={6} width={54} height={40} rx={8} fillOpacity={0.12} />
      <AppleSign x={43} y={22} k={1.35} />
      <T x={92} y={26} s={24} w={700}>
        访达
      </T>
      <T x={164} y={26} s={24}>
        文件
      </T>
      <T x={234} y={26} s={24}>
        编辑
      </T>
      <Menu
        os={os}
        x={16}
        y={60}
        w={300}
        items={[
          { t: '关于本机', n: 1 },
          { t: '系统设置…', line: true },
          { t: 'App Store…' },
          { t: '睡眠', line: true },
          { t: '重新启动…' },
          { t: '关机…' },
        ]}
      />
      <Late at={600}>
        <AboutMac x={370} y={124} ring="macos" n={2} />
      </Late>
    </>
  )

const SITES = {
  trae: ['www.trae.cn/download', 'TRAE', '下载'],
  claude: ['claude.com/download', 'Claude', 'Download'],
  codex: ['learn.chatgpt.com/docs/app', 'Codex', 'Download'],
  other: ['', '', ''],
} as const
const download: Scene = ({ os, tool }) => {
  if (tool === 'other')
    return (
      <>
        <g>
          <rect
            x={60}
            y={130}
            width={320}
            height={300}
            rx={20}
            fill="#fff"
            className={css.window}
          />
          <Icon os={os} kind="folder" x={220} y={256} k={1.8} />
          <Icon os={os} kind="md" x={262} y={288} k={0.92} />
          <T x={220} y={392} s={28} w={600} a="middle">
            能读文件
          </T>
          <Tick x={352} y={158} k={1.5} />
        </g>
        <g>
          <rect
            x={420}
            y={130}
            width={320}
            height={300}
            rx={20}
            fill="#fff"
            className={css.window}
          />
          <rect x={478} y={186} width={204} height={146} rx={14} fill={INK} />
          <path
            d="M506 226l28 22-28 22M552 276h52"
            stroke="#fff"
            strokeWidth={7}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <T x={580} y={392} s={28} w={600} a="middle">
            能运行命令
          </T>
          <Tick x={712} y={158} k={1.5} />
        </g>
      </>
    )
  const [address, name, word] = SITES[tool]
  return (
    <>
      <Browser
        os={os}
        x={40}
        y={50}
        w={720}
        h={500}
        address={address}
        tab={name}
      >
        <g transform="translate(360 126)">
          <AgentIcon tool={tool} k={1.15} />
        </g>
        <T x={360} y={218} s={42} w={700} a="middle">
          {name}
        </T>
        <rect x={250} y={270} width={220} height={74} rx={16} fill={INK} />
        <T x={360} y={307} s={30} w={600} c="#fff" a="middle">
          {word}
        </T>
        <Ring x={240} y={260} w={240} h={94} r={22} at={300} />
      </Browser>
      <Cursor x={478} y={448} k={1.25} at={500} />
      <Downloads
        os={os}
        x={420}
        y={150}
        w={330}
        kind={os === 'win' ? 'exe' : 'dmg'}
        name={[name + (os === 'win' ? '-Setup.exe' : '.dmg')]}
        state="正在下载…"
        part={0.46}
        at={1300}
      />
    </>
  )
}

/** the window in which a program is pulled over the folder with all programs */
export const DragIn = ({
  title,
  icon,
  name,
  x = 90,
  y = 70,
  n,
}: {
  readonly title: string
  readonly icon: React.ReactNode
  readonly name: string
  readonly x?: number
  readonly y?: number
  readonly n?: number
}) => (
  <>
    <Window os="mac" x={x} y={y} w={620} h={350} title={title} middle>
      <g transform="translate(160 126)">{icon}</g>
      <T x={160} y={222} s={25} a="middle">
        {name}
      </T>
      <g transform="translate(460 126)">
        <Icon os="mac" kind="folder" x={0} y={0} k={1.25} />
        <T x={0} y={8} s={40} w={700} c="#fff" a="middle">
          A
        </T>
      </g>
      <T x={460} y={222} s={25} a="middle">
        Applications
      </T>
      <Straight from={[232, 130]} to={[384, 130]} thick={12} at={300} />
      {n && <Badge x={308} y={84} n={n} at={700} />}
    </Window>
    <Late at={800}>
      <g
        transform={`translate(${x + 308} ${y + 262}) scale(.72)`}
        opacity={0.75}
      >
        {icon}
      </g>
      <Cursor x={x + 318} y={y + 272} k={1.2} at={600} />
    </Late>
  </>
)

const install: Scene = ({ os, tool }) =>
  os === 'win' ? (
    <>
      <Window
        os={os}
        x={30}
        y={24}
        w={560}
        h={268}
        title={`安装 ${nameOf(tool)}`}
      >
        <g transform="translate(86 74)">
          <AgentIcon tool={tool} k={0.9} />
        </g>
        <T x={156} y={54} s={28} w={600}>
          准备安装
        </T>
        <T x={156} y={96} s={23} c={SOFT}>
          什么都不用改，一直点“下一步”。
        </T>
        <path d="M0 142H560" stroke={LINE} />
        <Button x={236} y={156} w={134} label="取消" />
        <Button x={396} y={156} w={134} label="下一步" main n={1} at={200} />
      </Window>
      <Uac x={300} y={290} app={nameOf(tool)} n={2} at={900} />
    </>
  ) : (
    <DragIn
      title={nameOf(tool)}
      icon={<AgentIcon tool={tool} />}
      name={nameOf(tool)}
      y={110}
    />
  )

const login: Scene = ({ os, tool }) => {
  const phone = tool === 'trae'
  const fields = phone
    ? ['手机号', '短信里的验证码']
    : [tool === 'other' ? '账号' : '邮箱']
  return (
    <Window os={os} x={150} y={60} w={500} h={phone ? 480 : 430}>
      <g transform="translate(250 60)">
        <AgentIcon tool={tool} k={0.84} />
      </g>
      <T x={250} y={138} s={30} w={600} a="middle">
        登录 {nameOf(tool)}
      </T>
      {fields.map((field, i) => (
        <g key={field} transform={`translate(60 ${176 + i * 78})`}>
          <rect
            width={380}
            height={62}
            rx={12}
            fill="#fff"
            stroke="#bdbbb6"
            strokeWidth={1.8}
          />
          <T x={22} y={31} s={25} c="#8e8c87">
            {field}
          </T>
        </g>
      ))}
      <Button
        x={60}
        y={phone ? 340 : 268}
        w={380}
        h={62}
        s={27}
        r={12}
        label={phone || tool === 'other' ? '登录' : '继续'}
        fill={INK}
        ink="#fff"
        ring
        at={400}
      />
    </Window>
  )
}

const folder: Scene = ({ os }) => {
  const win = os === 'win'
  const x = win ? 200 : 330
  return (
    <>
      <Desk os={os} />
      <Menu
        os={os}
        x={x}
        y={48}
        w={270}
        s={26}
        items={
          win
            ? [
                { t: '查看', more: true },
                { t: '排序方式', more: true },
                { t: '刷新' },
                { t: '新建', more: true, n: 1 },
                { t: '显示设置' },
              ]
            : [
                { t: '新建文件夹', n: 1 },
                { t: '显示简介' },
                { t: '更改墙纸…' },
                { t: '排序方式', more: true },
              ]
        }
      />
      {win && (
        <Menu
          os={os}
          x={476}
          y={48 + rowOf(3) - 8}
          w={250}
          s={26}
          at={700}
          items={[{ t: '文件夹', n: 2 }, { t: '快捷方式' }, { t: '文本文档' }]}
        />
      )}
      <Late at={1200}>
        <Icon os={os} kind="folder" x={150} y={432} k={1.35} />
        <rect
          x={86}
          y={506}
          width={128}
          height={44}
          fill="#fff"
          stroke={BLUE}
          strokeWidth={3}
        />
        <rect x={99} y={512} width={92} height={32} fill="#bcd8f8" />
        <T x={145} y={528} s={29} w={600} a="middle">
          记录仪
        </T>
        <rect x={194} y={511} width={2.5} height={34} fill={INK} />
        <Badge x={86} y={506} n={win ? 3 : 2} at={1400} />
      </Late>
      <Mouse x={win ? 90 : 230} y={130} button="right" />
    </>
  )
}

/** a button of this page, and what comes from it */
export const Press = ({
  label,
  w,
  children,
}: {
  readonly label: string
  readonly w: number
  readonly children: React.ReactNode
}) => (
  <>
    <PageButton x={40} y={264} w={w} label={label} />
    <Ring x={30} y={254} w={w + 20} h={92} r={46} at={250} />
    <Cursor x={w + 8} y={322} k={1.3} at={450} />
    <Late at={1100}>{children}</Late>
  </>
)

const guide: Scene = ({ os }) => (
  <Press label="下载安装说明" w={290}>
    <Straight from={[356, 300]} to={[470, 300]} thick={12} at={900} />
    <rect
      x={490}
      y={130}
      width={274}
      height={330}
      rx={22}
      fill="#fff"
      className={css.window}
    />
    <File
      os={os}
      kind="md"
      x={627}
      y={256}
      k={1.7}
      name={['头戴记录仪-', '安装说明.md']}
      s={27}
    />
  </Press>
)
const pack: Scene = ({ os }) => (
  <Press label="下载软件包" w={264}>
    <Straight from={[330, 300]} to={[440, 300]} thick={12} at={900} />
    <rect
      x={462}
      y={130}
      width={302}
      height={330}
      rx={22}
      fill="#fff"
      className={css.window}
    />
    <File
      os={os}
      kind="zip"
      x={613}
      y={256}
      k={1.7}
      name={['软件包-', '2026-12-27.zip']}
      s={27}
    />
  </Press>
)

const filesIn: Scene = ({ os }) => (
  <>
    <Desk os={os} />
    <Window os={os} x={36} y={70} w={430} h={340} title="下载">
      <File
        os={os}
        kind="md"
        x={118}
        y={104}
        k={1.2}
        name={['头戴记录仪-', '安装说明.md']}
        chosen
      />
      <File
        os={os}
        kind="zip"
        x={310}
        y={104}
        k={1.2}
        name={['软件包-', '2026-12-27.zip']}
        chosen
      />
    </Window>
    <Icon os={os} kind="folder" x={654} y={400} k={1.6} />
    <T x={654} y={500} s={31} w={600} a="middle">
      记录仪
    </T>
    <Ring x={556} y={316} w={196} h={216} r={22} at={1000} />
    <path d="M330 330C430 470 480 480 536 446" fill="none" />
    <Straight from={[420, 300]} to={[548, 372]} thick={13} at={400} />
    <Late at={900}>
      <g opacity={0.8}>
        <Icon os={os} kind="md" x={474} y={452} k={0.8} />
        <Icon os={os} kind="zip" x={512} y={468} k={0.8} />
      </g>
    </Late>
    <Cursor x={520} y={470} k={1.3} at={700} />
    <Say x={300} y={490} s={27} at={1300}>
      按住，拖进去，松手
    </Say>
  </>
)

const openFolder: Scene = (all) => (
  <>
    <Start {...all} x={24} y={8} w={752} h={330} />
    <Picker
      os={all.os}
      x={236}
      y={344}
      w={520}
      rows={[
        ['folder', '记录仪'],
        ['folder', '照片'],
      ]}
      chosen={0}
      action={all.os === 'win' ? '选择文件夹' : '打开'}
      n={all.tool === 'claude' ? 3 : 2}
      at={1100}
    />
  </>
)

const firstWords: Scene = ({ os, tool }) => {
  const [head] = FIRST_WORDS.split('\n')
  return (
    <>
      <g transform="translate(0 -6)">
        <Input
          x={60}
          y={90}
          w={680}
          h={236}
          tool={tool}
          lines={[
            head.slice(0, 25),
            head.slice(25),
            '',
            '先读安装说明，就是这个文件夹里的……',
          ]}
          ring
          at={1500}
        />
      </g>
      <Key
        x={64}
        y={404}
        w={114}
        label={os === 'win' ? 'Ctrl' : '⌘'}
        under="按住"
        at={300}
      />
      <Out x={202} y={438} s={34}>
        +
      </Out>
      <Key x={236} y={404} label="V" under="再按它" at={500} />
      <Late at={700}>
        <Out x={334} y={438} s={27}>
          就贴上了
        </Out>
      </Late>
      <Enter os={os} x={574} y={404} at={1100} />
      <Out x={60} y={48} s={27} w={600}>
        智能体的输入框
      </Out>
    </>
  )
}

const approve: Scene = ({ os, tool }) => (
  <>
    <AskCard os={os} tool={tool} x={60} y={150} w={680} />
    <Cursor x={690} y={378} k={1.35} at={700} />
    <Say x={400} y={92} s={29} at={300}>
      先看它要做什么，再点
    </Say>
  </>
)

const firstAnswer: Scene = (all) => (
  <Chat
    {...all}
    x={40}
    y={40}
    w={720}
    h={520}
    talk={[
      {
        lines: [
          `这台电脑是 ${all.os === 'win' ? 'Windows 11' : 'macOS 15'}，空出 186 GB，够用。`,
          '安装说明读完了。',
          '下一步是 B1：拿出存储卡和读卡器。',
          '准备好了，告诉我。',
        ],
      },
      { me: true, lines: ['好了'] },
      { lines: ['好。现在解压软件包，我来做。'] },
    ]}
    writing={[]}
  />
)

export const computer: Record<string, Scene> = {
  'computer-check': check,
  'agent-download': download,
  'agent-install': install,
  'agent-login': login,
  folder,
  'guide-download': guide,
  'pack-download': pack,
  'files-in': filesIn,
  'open-folder': openFolder,
  'first-words': firstWords,
  approve,
  'first-answer': firstAnswer,
}
