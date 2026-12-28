// G: what comes later: a new version, something that does not work, another phone
import { File, Icon, lineOf, Term } from '../desk'
import {
  Badge,
  Enter,
  GREEN,
  Key,
  Late,
  Note,
  Out,
  Ring,
  Straight,
  type Scene,
} from '../kit'
import { OnPhone, Phone, Row, SPOT, Status, Title } from '../phone'
import css from '../picture.module.css'
import { CHOICES, en, OnLine } from './install'

const update: Scene = ({ os }) => (
  <>
    <Icon os={os} kind="folder" x={118} y={106} k={1.25} />
    <Badge x={172} y={62} n="新" at={200} />
    <Out x={118} y={184} s={26} w={600} a="middle">
      新的
    </Out>
    <Out x={118} y={220} s={26} w={600} a="middle">
      软件包
    </Out>
    <Straight from={[196, 116]} to={[246, 116]} thick={10} at={400} />
    <Term
      os={os}
      x={262}
      y={34}
      w={514}
      h={378}
      lines={[...CHOICES.slice(0, 6), '  …', '> 2']}
      s={25}
    />
    <OnLine i={2} x={276} y={34} w={220} at={700} />
    <OnLine i={7} x={276} y={34} w={84} at={1000} />
    <Key x={300} y={446} label="2" at={1000} />
    <Straight from={[390, 480]} to={[442, 480]} thick={9} at={1200} />
    <Enter os={os} x={460} y={446} at={1400} />
  </>
)

const recheck: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={40}
      y={24}
      w={720}
      h={440}
      lines={[
        CHOICES[4],
        '> 4',
        '',
        '✓ Wi-Fi 正常。',
        en(os, 'Wi-Fi is there.'),
        '✗ 左侧摄像头没找到（集线小板 USB4）。',
        en(os, 'The left side camera is missing …'),
        '  → 检查它的线：要接在集线小板的',
        '    这个口上，两头都接牢。',
      ]}
      s={25}
    />
    <OnLine i={0} y={24} w={252} n={1} at={200} />
    <Ring
      x={76}
      y={24 + lineOf(7) - 21}
      w={440}
      h={80}
      r={12}
      n={2}
      side="beside"
      at={700}
    />
    <Late at={1000}>
      <Note
        x={400}
        y={530}
        lines={['→ 后面写着怎么办。改好了，再检查一次']}
        s={28}
      />
    </Late>
  </>
)

const Envelope = ({ x, y }: { readonly x: number; readonly y: number }) => (
  <g transform={`translate(${x} ${y})`} className={css.near}>
    <rect x={-74} y={-50} width={148} height={100} rx={10} fill="#fff" />
    <path
      d="M-72-46L0 14 72-46"
      fill="none"
      stroke="#b9b7b2"
      strokeWidth={4}
      strokeLinejoin="round"
    />
    <circle cx={0} cy={18} r={18} fill={GREEN} />
    <path
      d="M-8 18h15M1 11l7 7-7 7"
      stroke="#fff"
      strokeWidth={3.4}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
)
const log: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={40}
      y={24}
      w={720}
      h={300}
      lines={[
        CHOICES[5],
        CHOICES[6],
        '> 6',
        '',
        '✓ 日志存好了',
        '日志已经在这台电脑上，文件夹已经打开。',
      ]}
      s={25}
    />
    <OnLine i={1} y={24} w={318} n={1} at={200} />
    <Late at={700}>
      <File
        os={os}
        kind="log"
        x={192}
        y={424}
        k={1.4}
        name={['recorder-log-….txt']}
        s={24}
        c="currentColor"
      />
      <Badge x={132} y={372} n={2} at={900} />
    </Late>
    <Straight from={[300, 430]} to={[470, 430]} thick={13} at={1100} />
    <Late at={1300}>
      <Envelope x={582} y={426} />
      <Out x={582} y={520} s={27} w={600} a="middle">
        发给我们
      </Out>
    </Late>
  </>
)

const otherPhone: Scene = () => {
  const old = { x: 34, y: 44, w: 336 }
  const fresh = { x: 430, y: -152, w: 336 }
  return (
    <>
      <Phone {...old} fill="#ececeb">
        <Status />
        <Title>记录仪</Title>
        <Row y={156} name="还能录" value="约 50 分钟" s={34} />
        <Row y={250} name="空间" value="空 113 GB" s={34} />
        <Row y={344} name="再连一台手机" s={34}>
          <path
            d="M462 30l12 12-12 12"
            stroke="#8a8a8f"
            strokeWidth={4}
            fill="none"
          />
        </Row>
        <Row y={438} name="软件" value="2.0.1" s={34} />
        <Row y={532} name="Wi-Fi" value="Recorder-A7…" s={34} />
        <Row y={626} name="不再用这台" s={34} />
      </Phone>
      <OnPhone phone={old} box={[12, 338, 528, 436]} n={1} at={300} />
      <Straight from={[380, 210]} to={[420, 210]} thick={10} at={800} />
      <Late at={900}>
        <Phone {...fresh} screen="first" />
        <OnPhone phone={fresh} box={SPOT.agree} n={2} at={1300} />
      </Late>
      <Note x={202} y={548} lines={['旧手机']} s={27} at={500} />
      <Late at={1500}>
        <Note x={598} y={70} lines={['新手机，两分钟以内']} s={27} />
      </Late>
    </>
  )
}

export const later: Record<string, Scene> = {
  update,
  recheck,
  log,
  'other-phone': otherPhone,
}
