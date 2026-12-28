// D: the recording program goes onto the small computer. The words of the window are those that the installer really shows.
import type { Os } from '../../guide'
import { Chat } from '../apps'
import {
  Button,
  Caret,
  Desk,
  File,
  Icon,
  LINES,
  lineOf,
  MacAsk,
  Term,
  WifiList,
  WifiSign,
  Window,
  type TermLine,
} from '../desk'
import {
  Badge,
  Cursor,
  Enter,
  GREEN,
  INK,
  Key,
  Late,
  Lead,
  LINE,
  Note,
  Out,
  Ring,
  Say,
  SOFT,
  Straight,
  T,
  type Scene,
  type Side,
} from '../kit'
import css from '../picture.module.css'

/** The window says everything twice and has no colours. The English half is drawn faint, because nobody has to read it */
export const en = (os: Os, t: string): TermLine => ({
  t: `  ${t}`,
  c: os === 'win' ? '#767676' : '#a19f9a',
})

/** what the installer offers. The rows that only the other recorder needs are left out */
export const CHOICES: readonly TermLine[] = [
  '要做什么？输入数字，按回车。',
  '  1  第一次安装',
  '  2  更新程序',
  '  3  换回上一个程序',
  '  4  检查记录仪',
  '  5  把录像复制到这台电脑',
  '  6  取日志，发给我们',
]

const X = 40
/** the ring round one line of the window */
export const OnLine = ({
  i,
  w,
  x = X + 14,
  y = 28,
  n,
  at = 300,
  side = 'beside',
}: {
  readonly i: number
  readonly w: number
  readonly x?: number
  readonly y?: number
  readonly n?: number
  readonly at?: number
  readonly side?: Side
}) => (
  <Ring
    x={x}
    y={y + lineOf(i) - 21}
    w={w}
    h={42}
    r={9}
    n={n}
    at={at}
    side={side}
  />
)

const sameWifi: Scene = ({ os }) => (
  <>
    <Desk os={os} />
    <WifiList
      os={os}
      nets={[
        {
          name: 'home-5G',
          on: true,
          n: 2,
          note: os === 'win' ? '已连接，安全' : undefined,
        },
        { name: 'ChinaNet-8821' },
        { name: 'TP-LINK_3F20' },
      ]}
    />
    <WifiSign os={os} n={1} />
    <Late at={1200}>
      <g transform="translate(168 292) rotate(-4)">
        <rect
          x={-108}
          y={-88}
          width={216}
          height={176}
          rx={6}
          fill="#ffeaa0"
          className={css.window}
        />
        <T x={0} y={-34} s={32} w={700} a="middle">
          home-5G
        </T>
        <T x={0} y={24} s={32} w={700} a="middle">
          sunny2026
        </T>
      </g>
      <Straight from={[284, 270]} to={[330, 240]} thick={9} at={1400} />
    </Late>
  </>
)

const MADE = ['记录仪安装工具', '版本 2026-12-27', '', ...CHOICES.slice(0, 2)]
const open: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <Window os={os} x={24} y={24} w={640} h={346} title="软件包-2026-12-27">
        <T x={64} y={24} s={21} c={SOFT}>
          名称
        </T>
        <T x={390} y={24} s={21} c={SOFT}>
          类型
        </T>
        <path d="M0 46H640" stroke={LINE} />
        {(
          [
            ['folder', 'program', '文件夹'],
            ['bat', '安装到记录仪', 'Windows 批处理文件'],
            ['command', '安装到记录仪.command', 'COMMAND 文件'],
            ['apk', '记录仪.apk', 'APK 文件'],
            ['html', '准备系统卡', 'HTML 文档'],
          ] as const
        ).map(([kind, name, type], i) => (
          <g key={name} transform={`translate(0 ${52 + i * 48})`}>
            {i === 1 && (
              <rect x={8} width={624} height={46} rx={6} fill="#cfe6fb" />
            )}
            <Icon os={os} kind={kind} x={38} y={23} k={0.36} />
            <T x={66} y={23} s={24} w={i === 1 ? 600 : 400}>
              {name}
            </T>
            <T x={390} y={23} s={23} c={i === 1 ? INK : SOFT}>
              {type}
            </T>
          </g>
        ))}
      </Window>
      <Ring x={24} y={170} w={640} h={54} n={1} at={200} side="right" />
      <Cursor x={352} y={194} k={1.3} at={500} />
      <Say x={724} y={248} s={25} at={700}>
        双击
      </Say>
      <Late at={1200}>
        <Term os={os} x={250} y={318} w={526} h={266} lines={MADE} s={24} />
      </Late>
    </>
  ) : (
    <>
      <Window os={os} x={24} y={24} w={560} h={300} title="软件包-2026-12-27">
        <File
          os={os}
          kind="command"
          x={112}
          y={92}
          k={1.25}
          name={['安装到记录仪', '.command']}
          chosen
        />
        <File
          os={os}
          kind="html"
          x={288}
          y={92}
          k={1.25}
          name={['准备系统卡', '.html']}
        />
        <File
          os={os}
          kind="apk"
          x={448}
          y={92}
          k={1.25}
          name={['记录仪.apk']}
        />
      </Window>
      <Cursor x={148} y={186} k={1.3} at={300} />
      <Say x={136} y={356} s={26} at={600}>
        双击
      </Say>
      <Late at={1100}>
        <Term os={os} x={250} y={318} w={526} h={266} lines={MADE} s={24} />
      </Late>
    </>
  )

const Shield = ({
  y,
  more,
}: {
  readonly y: number
  readonly more?: boolean
}) => (
  <g transform={`translate(30 ${y})`}>
    <rect
      width={560}
      height={more ? 316 : 232}
      fill="#0c5fae"
      className={css.window}
    />
    <T x={30} y={44} s={30} c="#fff">
      Windows 已保护你的电脑
    </T>
    <T x={30} y={92} s={22} c="#fff">
      Microsoft Defender SmartScreen 阻止了无法
    </T>
    <T x={30} y={122} s={22} c="#fff">
      识别的应用启动。
    </T>
    {more ? (
      <>
        <T x={30} y={166} s={22} c="#fff">
          应用:　　安装到记录仪.bat
        </T>
        <T x={30} y={198} s={22} c="#fff">
          发布者:　未知发布者
        </T>
      </>
    ) : (
      <>
        <T x={30} y={166} s={24} c="#fff" w={600}>
          更多信息
        </T>
        <path d="M30 183h96" stroke="#fff" strokeWidth={2} />
      </>
    )}
    <g transform={`translate(0 ${more ? 246 : 164})`}>
      {more && (
        <Button
          x={222}
          y={0}
          w={148}
          h={48}
          r={0}
          label="仍要运行"
          fill="#fff"
        />
      )}
      <Button
        x={394}
        y={0}
        w={136}
        h={48}
        r={0}
        label="不运行"
        fill={more ? '#0c5fae' : '#fff'}
        ink={more ? '#fff' : INK}
      />
      {more && (
        <rect
          x={394}
          y={0}
          width={136}
          height={48}
          fill="none"
          stroke="#fff"
          strokeWidth={2}
        />
      )}
    </g>
  </g>
)

const allow: Scene = ({ os }) =>
  os === 'win' ? (
    <>
      <Shield y={22} />
      <Ring x={48} y={162} w={120} h={52} n={1} at={300} />
      <Late at={900}>
        <g transform="translate(180 0)">
          <Shield y={268} more />
          <Ring x={243} y={505} w={166} h={66} n={2} at={1300} />
        </g>
        <Cursor x={530} y={544} k={1.3} at={1400} />
      </Late>
      <Straight from={[110, 226]} to={[186, 330]} thick={11} at={800} />
    </>
  ) : (
    <>
      <MacAsk
        x={24}
        y={26}
        w={420}
        title={['未打开“安装到记录仪', '.command”']}
        buttons={[{ t: '完成', main: true, n: 1 }, { t: '移到废纸篓' }]}
      />
      <Late at={900}>
        <Window os={os} x={150} y={252} w={626} h={324} title="隐私与安全性">
          <rect width={168} height={300} fill="#eceae6" />
          {['Wi-Fi', '通用', '隐私与安全性'].map((name, i) => (
            <g key={name}>
              {i === 2 && (
                <rect
                  x={8}
                  y={104}
                  width={152}
                  height={44}
                  rx={8}
                  fill="#0a66d8"
                />
              )}
              <T
                x={20}
                y={34 + i * 46}
                s={21}
                c={i === 2 ? '#fff' : INK}
                w={i === 2 ? 600 : 400}
              >
                {name}
              </T>
            </g>
          ))}
          <T x={194} y={40} s={25} w={700}>
            安全性
          </T>
          <rect
            x={188}
            y={72}
            width={418}
            height={176}
            rx={14}
            fill="#f3f2ef"
          />
          <T x={208} y={108} s={22}>
            已阻止“安装到记录仪.command”
          </T>
          <T x={208} y={140} s={22}>
            以保护 Mac。
          </T>
          <Button
            x={446}
            y={180}
            w={142}
            h={48}
            label="仍要打开"
            n={2}
            at={1300}
          />
        </Window>
        <Cursor x={712} y={518} k={1.3} at={1400} />
      </Late>
    </>
  )

/** the window with the keys to press below it */
const first: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={28}
      w={720}
      h={410}
      lines={[...CHOICES, '  …', '> 1']}
      s={25}
    >
      <Caret x={82} y={30 + 8 * LINES} c={os === 'win' ? '#e6e6e6' : INK} />
    </Term>
    <OnLine i={1} w={256} at={200} />
    <OnLine i={8} w={92} at={600} />
    <Key x={250} y={470} label="1" at={600} />
    <Straight from={[340, 504]} to={[392, 504]} thick={9} at={900} />
    <Enter os={os} x={410} y={470} at={1100} />
  </>
)

const head: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={60}
      w={720}
      h={330}
      lines={[
        '> 1',
        '',
        '这是哪一台？',
        '  1  头戴记录仪',
        '  2  腰带记录仪',
        '> 1',
      ]}
      s={27}
    >
      <Caret x={84} y={30 + 5 * LINES} c={os === 'win' ? '#e6e6e6' : INK} />
    </Term>
    <OnLine i={3} y={60} w={276} at={200} />
    <OnLine i={5} y={60} w={94} at={600} />
    <Key x={250} y={440} label="1" at={600} />
    <Straight from={[340, 474]} to={[392, 474]} thick={9} at={900} />
    <Enter os={os} x={410} y={440} at={1100} />
  </>
)

const find: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={40}
      w={720}
      h={374}
      lines={[
        '开始前看一下：',
        '  · 记录仪已经通电 3 分钟。',
        '  · 电脑和记录仪在同一个 Wi-Fi 里。',
        '好了就按回车。',
        '>',
        '正在找记录仪……',
        '',
        { t: '找到了。', w: 700 },
      ]}
      s={26}
    />
    <OnLine i={7} y={40} w={130} at={1000} />
    <Enter os={os} x={326} y={452} at={300} />
  </>
)

const password: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={28}
      w={720}
      h={330}
      lines={[
        '找到了。第一次连接要输入密码。',
        '原来的密码是 radxa',
        '输入的时候屏幕上什么都不显示，',
        '这是正常的。',
        '',
        "radxa@radxa-cubie-a7z.local's password:",
      ]}
      s={26}
    />
    <Ring x={X + 14} y={28 + lineOf(5) - 23} w={692} h={46} r={9} at={300} />
    <Lead x={590} y={360} to={[712, 306]} s={25} at={600}>
      输入时这里什么都没有
    </Lead>
    {[...'radxa'].map((letter, i) => (
      <Key
        key={i}
        x={74 + i * 92}
        y={426}
        w={80}
        label={letter.toUpperCase()}
        at={700 + i * 160}
      />
    ))}
    <Enter os={os} x={564} y={426} at={1600} />
    <Out x={300} y={538} s={26} a="middle">
      依次按 r a d x a，都是小写
    </Out>
  </>
)

const wait: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={26}
      w={720}
      h={442}
      lines={[
        '正在把程序复制到记录仪……',
        '正在安装，大约 3 到 10 分钟。',
        '别关这个窗口，别断电。',
        '',
        '请输入记录仪的密码',
        '（就是 radxa，输入时不显示）：',
        '',
        '',
        { t: '✓ 程序装好了：07c281d0。', w: 700 },
        en(os, 'The program is installed: 07c281d0.'),
      ]}
      s={26}
    />
    <Ring
      x={X + 14}
      y={26 + lineOf(4) - 21}
      w={410}
      h={78}
      r={10}
      n={1}
      side="right"
      at={300}
    />
    <OnLine i={8} y={26} w={366} n={2} at={1300} />
    <Late at={800}>
      <Out x={400} y={506} s={30} w={600} a="middle">
        等 3 到 10 分钟，不要拔电源
      </Out>
      <rect x={200} y={542} width={400} height={16} rx={8} fill="#c9c6bf" />
      <rect x={200} y={542} width={250} height={16} rx={8} fill={GREEN} />
    </Late>
  </>
)

const NAME = 'Recorder-A7-4F7A'
const newWifi: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={28}
      w={720}
      h={330}
      lines={[
        '1. 等一分钟，让电脑连上下面这个 Wi-Fi。',
        '   它不能上网，这是正常的。',
        '',
        { t: `  Wi-Fi 名称 / name:      ${NAME}`, w: 700 },
        { t: '  Wi-Fi 密码 / password:  7eecfc4b119152b9ebf4', w: 700 },
        '  记录仪地址 / address:   10.77.0.1',
      ]}
      s={23}
    />
    <Ring x={X + 28} y={28 + lineOf(3) - 21} w={652} h={80} r={12} at={300} />
    <Late at={700}>
      <g transform="translate(196 480)">
        <rect
          x={-112}
          y={-74}
          width={224}
          height={148}
          rx={22}
          fill="#17181a"
          stroke="#55585d"
          strokeWidth={2}
          className={css.window}
        />
        <rect x={-96} y={-60} width={168} height={120} rx={6} fill="#f3f2ef" />
        <T x={-12} y={-16} s={15} w={700} a="middle" mono>
          Recorder-A7-4F7A
        </T>
        <T x={-12} y={14} s={12} w={700} a="middle" mono>
          7eecfc4b119152b9ebf4
        </T>
        <circle cx={92} cy={0} r={13} fill="#fff" />
      </g>
      <Out x={336} y={480} s={28} w={600}>
        拍下来
      </Out>
    </Late>
    <Late at={1100}>
      <File
        os={os}
        kind="txt"
        x={618}
        y={452}
        k={1.05}
        name={['记录仪的 Wi-Fi.txt']}
        s={24}
        c="currentColor"
      />
      <Out x={618} y={572} s={22} a="middle">
        这里也有一份
      </Out>
    </Late>
  </>
)

const joinWifi: Scene = ({ os }) => (
  <>
    <Desk os={os} />
    {os === 'win' ? (
      <WifiList
        os={os}
        nets={[
          { name: NAME, on: true, tall: 262, note: '安全' },
          { name: 'home-5G' },
        ]}
      >
        <T x={82} y={156} s={22}>
          输入网络安全密钥
        </T>
        <rect
          x={82}
          y={176}
          width={326}
          height={48}
          rx={5}
          fill="#fff"
          stroke="#0a66d8"
          strokeWidth={2.5}
        />
        <T x={98} y={201} s={24}>
          ••••••••••••••••••
        </T>
        <Button x={82} y={248} w={156} h={48} label="下一步" main r={6} />
        <Button x={252} y={248} w={156} h={48} label="取消" r={6} />
        <Ring x={8} y={68} w={424} h={64} n={1} at={300} />
        <Ring x={74} y={168} w={342} h={64} n={2} at={700} side="right" />
        <Ring x={74} y={240} w={172} h={64} n={3} at={1100} />
      </WifiList>
    ) : (
      <>
        <WifiList
          os={os}
          nets={[
            { name: 'home-5G', on: true },
            { name: NAME, n: 1 },
          ]}
        />
        <MacAsk
          x={70}
          y={246}
          w={520}
          title={[`Wi-Fi网络“${NAME}”`, '需要WPA2密码。']}
          field={
            <>
              <T x={0} y={24} s={24}>
                密码：
              </T>
              <rect
                x={82}
                width={390}
                height={48}
                rx={8}
                fill="#fff"
                stroke="#0a66d8"
                strokeWidth={3}
              />
              <T x={98} y={25} s={24}>
                ••••••••••••••••••••
              </T>
            </>
          }
          buttons={[{ t: '取消' }, { t: '加入', main: true, n: 2 }]}
          at={700}
        />
      </>
    )}
    <Note
      x={os === 'win' ? 164 : 330}
      y={os === 'win' ? 210 : 548}
      lines={
        os === 'win'
          ? ['连上以后写着', '“无 Internet，安全”，', '这是正常的']
          : ['连上以后不能上网，这是正常的']
      }
      s={24}
      at={1400}
    />
  </>
)

const STEP = 34
const check: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={X}
      y={16}
      w={720}
      h={424}
      lines={[
        '✓ 记录程序在运行：A7-4F7A，版本 2.0.1。',
        en(os, 'The recorder program runs: …'),
        '✓ 还能录大约 0 小时 50 分钟……',
        en(os, 'It can record for about 0 h …'),
        '✓ 蓝牙正常，手机可以来连接。',
        en(os, 'Bluetooth is there, so a …'),
        '✓ Wi-Fi 正常。',
        en(os, 'Wi-Fi is there.'),
        '✗ 左前摄像头没找到（集线小板 USB1）。',
        en(os, 'The front left camera is …'),
      ]}
      s={25}
      step={STEP}
    />
    <Ring
      x={X + 12}
      y={16 + lineOf(0, STEP) - 19}
      w={572}
      h={7 * STEP + 35}
      r={12}
      n={3}
      side="beside"
      at={1000}
    />
    <Straight from={[712, 282]} to={[712, 128]} thick={12} at={600} />
    <Badge x={712} y={104} n={2} at={700} />
    <Say x={698} y={316} s={24} at={700}>
      往上滚
    </Say>
    <Late at={1400}>
      <Note
        x={630}
        y={16 + lineOf(9, STEP) + 4}
        lines={['现在 ✗ 是正常的']}
        s={25}
      />
    </Late>
    <Enter os={os} x={326} y={470} at={100} />
    <Badge x={322} y={480} n={1} at={200} />
  </>
)

const back: Scene = (all) => {
  const { os } = all
  return (
    <>
      <Desk os={os} />
      <g>
        <WifiList
          os={os}
          nets={[
            {
              name: 'home-5G',
              on: true,
              n: 1,
              note: os === 'win' ? '已连接，安全' : undefined,
            },
            { name: NAME },
          ]}
        />
      </g>
      <Late at={700}>
        <Chat
          {...all}
          x={24}
          y={os === 'win' ? 16 : 298}
          w={430}
          h={286}
          talk={[
            { me: true, lines: ['好了'] },
            {
              lines: ['欢迎回来。检查结果是对的：', '四个 ✓。下一步是 E1。'],
            },
          ]}
        />
        <Badge x={424} y={os === 'win' ? 88 : 370} n={2} at={1100} />
      </Late>
    </>
  )
}

export const install: Record<string, Scene> = {
  'same-wifi': sameWifi,
  'installer-open': open,
  'installer-allow': allow,
  'installer-first': first,
  'installer-head': head,
  'installer-find': find,
  'installer-password': password,
  'installer-wait': wait,
  'installer-wifi': newWifi,
  'join-wifi': joinWifi,
  'installer-check': check,
  'back-wifi': back,
}
