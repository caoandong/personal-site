// B: the system goes onto the card
import { ETCHER, Etcher, EtcherIcon, Flash } from '../apps'
import {
  Browser,
  Button,
  Desk,
  Downloads,
  File,
  MacAsk,
  Menu,
  PageButton,
  Picker,
  rowOf,
  Uac,
  Window,
} from '../desk'
import {
  Badge,
  Cross,
  Cursor,
  Late,
  LINE,
  Mouse,
  Note,
  Out,
  RED,
  Ring,
  SOFT,
  Straight,
  T,
  Tick,
  Waves,
  type Scene,
} from '../kit'
import { Phone, Row, Status, Title } from '../phone'
import css from '../picture.module.css'
import { Thing } from '../things'
import { AboutMac, DragIn, Press } from './computer'

const IMG = 'radxa-a733_trixie_cli_r9.output_512.img'

const reader: Scene = ({ dark }) => (
  <>
    <Thing name="reader" dark={dark} />
    <Straight from={[612, 262]} to={[528, 244]} thick={13} at={400} />
    <Out x={654} y={478} s={29} w={600} a="middle">
      存储卡，指甲大小
    </Out>
    <Out x={300} y={478} s={29} w={600} a="middle">
      读卡器
    </Out>
    <Out x={92} y={120} s={26} a="middle">
      这头插电脑
    </Out>
  </>
)

const unpack: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <File
        os={os}
        kind="zip"
        x={130}
        y={130}
        k={1.4}
        name={['软件包-', '2026-12-27']}
        s={26}
        chosen
      />
      <Menu
        os={os}
        x={236}
        y={52}
        w={270}
        s={25}
        items={[
          { t: '打开' },
          { t: '全部解压缩…', n: 1 },
          { t: '固定到“开始”' },
          { t: '复制文件地址' },
          { t: '属性' },
        ]}
      />
      <Late at={900}>
        <Window
          os={os}
          x={290}
          y={290}
          w={480}
          h={278}
          title="提取压缩(Zipped)文件夹"
        >
          <T x={26} y={38} s={24}>
            文件将被提取到这个文件夹(F):
          </T>
          <rect
            x={26}
            y={62}
            width={428}
            height={48}
            fill="#fff"
            stroke="#bdbbb6"
          />
          <T x={40} y={87} s={22}>
            …\桌面\记录仪\软件包-2026-12-27
          </T>
          <Button
            x={190}
            y={156}
            w={124}
            label="提取(E)"
            main
            n={2}
            at={1300}
          />
          <Button x={334} y={156} w={120} label="取消" />
        </Window>
      </Late>
      <Mouse x={100} y={400} button="right" />
    </>
  ) : (
    <>
      <rect
        x={36}
        y={70}
        width={250}
        height={270}
        rx={22}
        fill="#fff"
        className={css.window}
      />
      <File
        os={os}
        kind="zip"
        x={161}
        y={170}
        k={1.35}
        name={['软件包-', '2026-12-27.zip']}
        s={25}
        chosen
      />
      <Cursor x={176} y={176} k={1.25} at={300} />
      <Mouse x={160} y={430} button="left" twice />
      <Straight from={[304, 200]} to={[388, 200]} thick={12} at={700} />
      <Late at={1000}>
        <Window os={os} x={406} y={50} w={364} h={480} title="软件包-2026…">
          <File
            os={os}
            kind="command"
            x={104}
            y={78}
            k={1.05}
            name={['安装到', '记录仪']}
            s={23}
          />
          <File
            os={os}
            kind="html"
            x={262}
            y={78}
            k={1.05}
            name={['准备', '系统卡']}
            s={23}
          />
          <File
            os={os}
            kind="apk"
            x={104}
            y={282}
            k={1.05}
            name={['记录仪', '.apk']}
            s={23}
          />
          <File
            os={os}
            kind="txt"
            x={262}
            y={282}
            k={1.05}
            name={['先看我', '.txt']}
            s={23}
          />
        </Window>
      </Late>
    </>
  )

const system: Scene = ({ os }) => (
  <>
    <PageButton x={40} y={130} w={296} label="下载系统文件" />
    <Ring x={30} y={120} w={316} h={92} r={46} at={250} />
    <Cursor x={270} y={182} k={1.3} at={450} />
    <Downloads
      os={os}
      x={250}
      y={270}
      w={510}
      kind="xz"
      name={['radxa-a733_trixie_cli_r9', '.output_512.img.xz']}
      state="264/629 MB，还剩 12 分钟"
      part={0.42}
      at={900}
    />
    <Late at={1300}>
      <Out x={506} y={500} s={28} w={600} a="middle">
        很大，先放着让它下
      </Out>
    </Late>
  </>
)

const sevenZip: Scene = ({ os }) => (
  <Window
    os={os}
    x={110}
    y={100}
    w={580}
    h={380}
    title="7-Zip 26.06 (x64) Setup"
  >
    <T x={34} y={52} s={25}>
      Destination folder:
    </T>
    <rect x={34} y={78} width={446} height={52} fill="#fff" stroke="#9c9a95" />
    <T x={50} y={104} s={24}>
      C:\Program Files\7-Zip\
    </T>
    <Button x={492} y={78} w={54} h={52} r={3} label="…" />
    <rect x={34} y={170} width={512} height={20} fill="#efedea" />
    <path d="M0 224H580" stroke={LINE} />
    <Button
      x={234}
      y={250}
      w={144}
      h={54}
      r={4}
      label="Install"
      fill="#e5f0fb"
      ring
      at={400}
    />
    <Button x={402} y={250} w={144} h={54} r={4} label="Cancel" />
  </Window>
)

const systemUnpack: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <File
        os={os}
        kind="xz"
        x={84}
        y={96}
        k={1.15}
        name={['…img.xz']}
        s={24}
        chosen
      />
      <Menu
        os={os}
        x={160}
        y={34}
        w={270}
        s={24}
        items={[
          { t: '打开方式', more: true },
          { t: '复制文件地址' },
          { t: '属性' },
          { t: '显示更多选项', n: 1, line: true },
        ]}
      />
      <Menu
        os={os}
        x={36}
        y={290}
        w={266}
        s={24}
        at={700}
        items={[
          { t: '打开(O)' },
          { t: '7-Zip', more: true, n: 2 },
          { t: '发送到(N)', more: true },
          { t: '剪切(T)' },
          { t: '复制(C)' },
        ]}
      />
      <Menu
        os={os}
        x={330}
        y={290 + rowOf(1) - 8}
        w={420}
        s={24}
        at={1300}
        items={[
          { t: '打开压缩包' },
          { t: '提取文件...' },
          { t: '提取到当前位置', n: 3 },
          { t: '测试压缩包' },
        ]}
      />
      <Mouse x={560} y={130} button="right" />
    </>
  ) : (
    <>
      <rect
        x={40}
        y={90}
        width={310}
        height={290}
        rx={22}
        fill="#fff"
        className={css.window}
      />
      <File
        os={os}
        kind="xz"
        x={195}
        y={196}
        k={1.5}
        name={['radxa-a733_…', '.img.xz']}
        s={27}
        chosen
      />
      <Cursor x={212} y={206} k={1.3} at={300} />
      <Mouse x={195} y={460} button="left" twice />
      <Straight from={[366, 216]} to={[446, 216]} thick={12} at={700} />
      <Late at={1000}>
        <rect
          x={462}
          y={90}
          width={300}
          height={290}
          rx={22}
          fill="#fff"
          className={css.window}
        />
        <File
          os={os}
          kind="img"
          x={612}
          y={196}
          k={1.5}
          name={['radxa-a733_…', '.img']}
          s={27}
        />
        <Out x={612} y={420} s={30} w={600} a="middle">
          4.25 GB
        </Out>
      </Late>
    </>
  )

const wifiNote: Scene = () => (
  <>
    <g transform="translate(-6 18) rotate(-3 250 280) scale(.96)">
      <rect
        x={50}
        y={110}
        width={400}
        height={330}
        rx={6}
        fill="#ffeaa0"
        className={css.window}
      />
      <path d="M50 116a6 6 0 016-6h388a6 6 0 016 6v44H50z" fill="#ffdf7a" />
      <T x={92} y={232} s={33} c="#7a6420">
        名字
      </T>
      <T x={180} y={232} s={42} w={700}>
        home-5G
      </T>
      <path d="M176 262h230" stroke="#cdb04a" strokeWidth={2.5} />
      <T x={92} y={344} s={33} c="#7a6420">
        密码
      </T>
      <T x={180} y={344} s={42} w={700}>
        sunny2026
      </T>
      <path d="M176 374h230" stroke="#cdb04a" strokeWidth={2.5} />
    </g>
    <Phone x={462} y={64} w={318}>
      <Status />
      <Title>个人热点</Title>
      <Row y={150} name="个人热点" on h={110} s={38} />
      <Row y={270} name="名称" value="home-5G" h={110} s={38} />
      <Row y={390} name="密码" value="sunny2026" h={110} s={38} />
      <Waves x={270} y={760} k={7} c="#0a66d8" />
    </Phone>
  </>
)

const prepareOpen: Scene = ({ os }) => {
  const win = os === 'win'
  return (
    <>
      <File
        os={os}
        kind="html"
        x={110}
        y={130}
        k={1.45}
        name={['准备', '系统卡']}
        s={27}
        chosen
      />
      <Menu
        os={os}
        x={206}
        y={74}
        w={220}
        s={26}
        items={[
          { t: '打开' },
          { t: '打开方式', more: true, n: 1 },
          { t: win ? '复制' : '显示简介' },
          { t: win ? '重命名' : '拷贝' },
          { t: win ? '属性' : '共享…' },
        ]}
      />
      <Menu
        os={os}
        x={432}
        y={74 + rowOf(1) - 8}
        w={320}
        s={26}
        at={700}
        items={[
          { t: win ? 'Microsoft Edge' : 'Google Chrome', n: 2 },
          { t: win ? 'Google Chrome' : 'Safari浏览器' },
          { t: win ? '记事本' : '文本编辑' },
        ]}
      />
      <Mouse x={110} y={430} button="right" />
      <Late at={1200}>
        <Note
          x={560}
          y={470}
          lines={
            win
              ? ['Edge 和 Chrome 都可以']
              : ['Chrome 和 Edge 都可以', 'Safari 不行']
          }
        />
      </Late>
    </>
  )
}

/** the page that writes the Wi-Fi into the system file, in the colours that it really has */
const PAGE_INK = '#16202b'
const PAGE_BLUE = '#0b5fc4'
const Page = ({
  os,
  children,
}: {
  readonly os: 'win' | 'mac'
  readonly children: React.ReactNode
}) => (
  <Browser
    os={os}
    x={40}
    y={24}
    w={720}
    h={552}
    address="准备系统卡.html"
    tab="准备系统卡"
  >
    {children}
  </Browser>
)
const Field = ({
  y,
  name,
  value,
}: {
  readonly y: number
  readonly name: string
  readonly value: string
}) => (
  <>
    <T x={44} y={y + 32} s={28} c={PAGE_INK}>
      {name}
    </T>
    <rect
      x={120}
      y={y}
      width={360}
      height={64}
      rx={10}
      fill="#fff"
      stroke="#aeb8c4"
      strokeWidth={2}
    />
    <T x={142} y={y + 32} s={30} c={PAGE_INK}>
      {value}
    </T>
  </>
)

const prepareFile: Scene = ({ os }) => (
  <>
    <Page os={os}>
      <T x={40} y={46} s={32} w={700} c={PAGE_INK}>
        把 Wi-Fi 写进系统文件
      </T>
      <T x={40} y={108} s={27} w={700} c={PAGE_INK}>
        1. 选系统文件
      </T>
      <T x={40} y={146} s={22} c={PAGE_INK}>
        选下载并解压好的那个文件，名字以 .img 结尾。
      </T>
      <Button
        x={40}
        y={176}
        w={130}
        h={56}
        label="选文件"
        fill={PAGE_BLUE}
        ink="#fff"
        n={1}
        at={200}
      />
    </Page>
    <Picker
      os={os}
      x={236}
      y={326}
      w={530}
      rows={[
        ['img', IMG.slice(0, 24) + '….img'],
        ['xz', IMG.slice(0, 24) + '….img.xz'],
      ]}
      chosen={0}
      action="打开"
      n={2}
      at={800}
    />
  </>
)

const prepareWifi: Scene = ({ os }) => (
  <Page os={os}>
    <T x={40} y={46} s={32} w={700} c={PAGE_INK}>
      2. 写 Wi-Fi
    </T>
    <T x={40} y={92} s={23} c={PAGE_INK}>
      这台电脑也要连在同一个 Wi-Fi 上。
    </T>
    <Field y={140} name="名字" value="home-5G" />
    <Field y={230} name="密码" value="sunny2026" />
    <rect x={120} y={326} width={36} height={36} rx={7} fill={PAGE_BLUE} />
    <Tick x={138} y={344} k={1.05} c="#fff" />
    <T x={170} y={344} s={28} c={PAGE_INK}>
      显示密码
    </T>
    <Ring x={112} y={132} w={376} h={80} r={16} n={1} at={200} side="right" />
    <Ring x={112} y={222} w={376} h={80} r={16} n={2} at={600} side="right" />
    <Ring x={112} y={316} w={186} h={56} r={14} n={3} at={1000} side="right" />
    <Late at={1300}>
      <g transform="translate(596 226) rotate(5)">
        <rect
          x={-78}
          y={-70}
          width={156}
          height={140}
          rx={5}
          fill="#ffeaa0"
          className={css.near}
        />
        <T x={0} y={-22} s={25} w={700} a="middle">
          home-5G
        </T>
        <T x={0} y={26} s={25} w={700} a="middle">
          sunny2026
        </T>
      </g>
      <T x={596} y={332} s={23} c={SOFT} a="middle">
        和纸上一样
      </T>
    </Late>
  </Page>
)

const prepareWrite: Scene = ({ os }) => {
  const save = { t: '保存更改', main: true, n: 2 }
  const no = { t: '取消' }
  return (
    <>
      <Page os={os}>
        <T x={40} y={280} s={32} w={700} c={PAGE_INK}>
          3. 写进去
        </T>
        <Button
          x={40}
          y={326}
          w={130}
          h={56}
          label="写进去"
          fill={PAGE_BLUE}
          ink="#fff"
          n={1}
          at={200}
        />
        <Late at={1700}>
          <T x={220} y={354} s={42} w={700} c={PAGE_BLUE}>
            写好了
          </T>
        </Late>
      </Page>
      <MacAsk
        x={214}
        y={116}
        w={470}
        title={['将所做更改保存至', 'radxa-a733_….img？']}
        text={['……将能够修改“radxa-a733_….img”']}
        buttons={os === 'win' ? [save, no] : [no, save]}
        at={700}
      />
    </>
  )
}

const cardIn: Scene = ({ dark }) => (
  <>
    <Thing name="laptop" dark={dark} />
    <Straight from={[506, 252]} to={[424, 208]} thick={12} at={900} />
    <Badge x={500} y={204} n={2} at={1300} />
    <Straight from={[720, 372]} to={[658, 340]} thick={12} at={300} />
    <Badge x={722} y={328} n={1} at={600} />
    <Cross x={330} y={440} r={46} at={1700} />
    <Late at={1900}>
      <Out x={330} y={556} s={28} w={600} a="middle">
        别的 U 盘先拔掉
      </Out>
    </Late>
  </>
)

const etcherDownload: Scene = ({ os }) =>
  os === 'win' ? (
    <Press label="下载 Etcher" w={272}>
      <Straight from={[340, 300]} to={[446, 300]} thick={12} at={900} />
      <rect
        x={466}
        y={130}
        width={296}
        height={330}
        rx={22}
        fill="#fff"
        className={css.window}
      />
      <File
        os={os}
        kind="exe"
        x={614}
        y={256}
        k={1.7}
        name={['Etcher-2.1.12', '.Setup.exe']}
        s={27}
      />
    </Press>
  ) : (
    <>
      <AboutMac x={30} y={90} ring="chip" n={1} />
      <Straight from={[384, 336]} to={[452, 262]} thick={12} at={1100} />
      <Late at={1300}>
        <PageButton x={470} y={196} w={296} label="Apple 芯片" />
        <g opacity={0.45}>
          <PageButton x={470} y={296} w={296} label="Intel 芯片" />
        </g>
        <Ring x={460} y={186} w={316} h={92} r={46} n={2} at={1500} />
      </Late>
    </>
  )

const etcherInstall: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <rect
        x={30}
        y={60}
        width={220}
        height={250}
        rx={20}
        fill="#fff"
        className={css.window}
      />
      <File
        os={os}
        kind="exe"
        x={140}
        y={148}
        k={1.3}
        name={['Etcher-2.1.12', '.Setup.exe']}
        s={25}
        chosen
      />
      <Cursor x={154} y={158} k={1.25} at={300} />
      <Mouse x={140} y={400} button="left" twice />
      <Straight from={[262, 180]} to={[328, 180]} thick={12} at={700} />
      <Late at={1000}>
        <g transform="translate(340 96) scale(.62)">
          <Etcher os={os} x={0} y={0} />
        </g>
      </Late>
    </>
  ) : (
    <>
      <DragIn
        title="Etcher"
        icon={<EtcherIcon />}
        name="Etcher"
        x={30}
        y={24}
        n={1}
      />
      <MacAsk
        x={330}
        y={322}
        w={440}
        title={['“Etcher”是从互联网下载的 App。', '你确定要打开它吗？']}
        buttons={[{ t: '取消' }, { t: '打开', main: true, n: 2 }]}
        at={1300}
      />
    </>
  )

const etcherFile: Scene = ({ os }) => (
  <>
    <Etcher os={os} x={40} y={90} />
    <Ring x={62} y={328} w={216} h={74} r={8} at={300} />
    <Cursor x={236} y={386} k={1.3} at={500} />
  </>
)

const etcherTarget: Scene = ({ os }) => (
  <>
    <Etcher os={os} x={24} y={20} w={752} h={400} file />
    <Late at={300}>
      <rect
        x={60}
        y={124}
        width={680}
        height={430}
        rx={8}
        fill="#fff"
        className={css.window}
      />
      <T x={92} y={166} s={30} w={700}>
        选择目标磁盘
      </T>
      <T x={330} y={166} s={22} c={SOFT}>
        找到 2 个
      </T>
      <rect x={60} y={198} width={680} height={46} fill="#f3f2ef" />
      <T x={150} y={221} s={22} c={SOFT}>
        名称
      </T>
      <T x={536} y={221} s={22} w={600}>
        大小
      </T>
      <rect x={92} y={266} width={32} height={32} rx={5} fill={ETCHER.NIGHT} />
      <Tick x={108} y={282} k={0.95} c="#fff" />
      <T x={150} y={282} s={26} w={600}>
        Mass Storage Device
      </T>
      <T x={536} y={282} s={30} w={700}>
        128 GB
      </T>
      <path d="M60 318H740" stroke={LINE} />
      <rect
        x={92}
        y={344}
        width={32}
        height={32}
        rx={5}
        fill="#fff"
        stroke="#8d8b86"
        strokeWidth={2}
      />
      <T x={150} y={360} s={26} c={SOFT}>
        My Passport
      </T>
      <T x={536} y={360} s={30} c={RED} w={700}>
        1 TB
      </T>
      <path d="M60 396H740" stroke={LINE} />
      <Button x={412} y={468} w={130} h={56} r={0} label="取消" />
      <Button
        x={566}
        y={468}
        w={140}
        h={56}
        r={0}
        label="选定 1"
        fill={ETCHER.NIGHT}
        ink="#fff"
        n={2}
        at={1300}
      />
      <Ring x={78} y={254} w={596} h={56} n={1} at={800} />
      <Cross x={690} y={360} r={22} at={1700} />
      <T x={92} y={430} s={24} w={600} c={RED}>
        1 TB 是你自己的硬盘，不要选
      </T>
    </Late>
  </>
)

const etcherFlash: Scene = ({ os }) => (
  <>
    <Etcher os={os} x={40} y={30} file disk />
    <Ring x={522} y={268} w={216} h={74} r={8} n={1} at={200} side="right" />
    {os === 'win' ? (
      <Uac x={34} y={286} app="Etcher" n={2} at={800} />
    ) : (
      <MacAsk
        x={36}
        y={226}
        w={450}
        icon={<EtcherIcon k={0.7} />}
        title={['Etcher 需要来自管理员的权限', '才能烧录镜像到磁盘。']}
        text={['输入您的密码以允许此操作。']}
        field={
          <>
            <rect
              width={402}
              height={46}
              rx={8}
              fill="#fff"
              stroke="#0a66d8"
              strokeWidth={3}
            />
            <T x={16} y={24} s={30}>
              •••••••
            </T>
          </>
        }
        buttons={[{ t: '取消' }, { t: '好', main: true, n: 2 }]}
        at={800}
      />
    )}
  </>
)

const etcherDone: Scene = ({ os }) => (
  <>
    <Etcher os={os} x={20} y={130} w={340} h={340}>
      <T x={170} y={92} s={44} w={700} c={ETCHER.PINK} a="middle">
        46%
      </T>
      <T x={170} y={150} s={26} c={ETCHER.WARM} a="middle">
        正在烧录……
      </T>
      <rect x={40} y={186} width={260} height={14} fill="#4b4350" />
      <rect x={40} y={186} width={120} height={14} fill={ETCHER.PINK} />
      <T x={170} y={240} s={22} c={ETCHER.WARM} a="middle">
        接着还会“正在验证”
      </T>
    </Etcher>
    <Straight from={[372, 300]} to={[430, 300]} thick={12} at={500} />
    <Late at={900}>
      <Etcher os={os} x={440} y={130} w={340} h={340}>
        <g transform="translate(170 84) scale(1.35)">
          <Flash />
          <circle cx={20} cy={16} r={15} fill={ETCHER.GREEN} />
          <Tick x={20} y={16} k={0.72} c="#fff" />
        </g>
        <T x={170} y={176} s={34} w={700} c={ETCHER.WARM} a="middle">
          烧录成功！
        </T>
        <T x={170} y={228} s={22} c={ETCHER.WARM} a="middle">
          1 烧录成功
        </T>
      </Etcher>
      <Ring x={500} y={326} w={220} h={62} r={12} at={1300} />
    </Late>
    <Out x={190} y={520} s={28} a="middle">
      5 到 15 分钟
    </Out>
    <Out x={610} y={520} s={28} w={600} a="middle">
      好了
    </Out>
  </>
)

const cardOut: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <Desk os={os} />
      <Window os={os} x={100} y={130} w={600} h={300} title="Microsoft Windows">
        <T x={34} y={56} s={27} w={600} c="#0b4f9c">
          使用驱动器 E: 中的光盘之前需要将其
        </T>
        <T x={34} y={94} s={27} w={600} c="#0b4f9c">
          格式化。
        </T>
        <T x={34} y={146} s={25}>
          是否要将其格式化?
        </T>
        <Button x={236} y={186} w={164} h={52} r={5} label="格式化磁盘" />
        <Button
          x={424}
          y={186}
          w={140}
          h={52}
          r={5}
          label="取消"
          ring
          at={400}
        />
      </Window>
      <Cross x={328} y={424} r={17} at={900} />
      <Cursor x={654} y={404} k={1.3} at={600} />
    </>
  ) : (
    <>
      <Desk os={os} />
      <MacAsk
        x={160}
        y={170}
        w={480}
        icon={
          <g>
            <rect
              x={-38}
              y={-20}
              width={76}
              height={44}
              rx={8}
              fill="#c5c9ce"
            />
            <circle cx={24} cy={2} r={4} fill="#5ad07a" />
          </g>
        }
        title={['此电脑不能读取你连接的磁盘。']}
        buttons={[
          { t: '初始化…' },
          { t: '忽略' },
          { t: '推出', main: true, ring: true },
        ]}
        at={0}
      />
      <Cross x={172} y={388} r={17} at={900} />
      <Cursor x={598} y={362} k={1.3} at={600} />
    </>
  )

export const card: Record<string, Scene> = {
  'card-reader': reader,
  'pack-unzip': unpack,
  'system-download': system,
  'seven-zip': sevenZip,
  'system-unpack': systemUnpack,
  'wifi-note': wifiNote,
  'prepare-open': prepareOpen,
  'prepare-file': prepareFile,
  'prepare-wifi': prepareWifi,
  'prepare-write': prepareWrite,
  'card-in': cardIn,
  'etcher-download': etcherDownload,
  'etcher-install': etcherInstall,
  'etcher-file': etcherFile,
  'etcher-target': etcherTarget,
  'etcher-flash': etcherFlash,
  'etcher-done': etcherDone,
  'card-out': cardOut,
}
