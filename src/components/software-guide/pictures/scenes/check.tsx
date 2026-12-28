// F: does the whole recorder do what it should
import { useId } from 'react'
import { File, lineOf, Term, Window } from '../desk'
import {
  Badge,
  Glow,
  GREEN,
  Late,
  Lead,
  LINE,
  Out,
  Photo,
  Ring,
  Say,
  SOFT,
  Straight,
  T,
  Tick,
  type Scene,
} from '../kit'
import { OnPhone, Phone, place, SPOT } from '../phone'
import css from '../picture.module.css'
import { Thing } from '../things'
import light from '../light.webp'
import lightNight from '../light-night.webp'
import { CHOICES } from './install'

/** the white light at the front, seen close in a round window */
export const LightOn = ({
  x,
  y,
  r = 104,
  dark,
}: {
  readonly x: number
  readonly y: number
  readonly r?: number
  readonly dark: boolean
}) => (
  <g className={css.late}>
    <circle cx={x} cy={y} r={r + 6} fill="#fff" className={css.window} />
    <circle cx={x} cy={y} r={r} fill={dark ? '#242426' : '#dcd9d2'} />
    <Photo
      src={(dark ? lightNight : light).src}
      x={x - 394.5 * 1.1}
      y={y - 317.9 * 1.1}
      w={880}
      h={660}
      cut={{ x: x - r, y: y - r, w: 2 * r, h: 2 * r }}
      r={r}
    />
    <Glow x={x} y={y} r={r * 0.62} />
  </g>
)

const bankIn: Scene = ({ dark }) => (
  <>
    <Thing name="bank" dark={dark} />
    <Straight from={[716, 452]} to={[584, 378]} thick={15} at={300} />
    <Say x={668} y={510} s={29} at={600}>
      推到底
    </Say>
    <Late at={1100}>
      <LightOn x={152} y={456} dark={dark} />
      <Out x={286} y={438} s={30} w={600}>
        白灯亮了
      </Out>
      <Out x={286} y={480} s={26}>
        40 秒以内
      </Out>
    </Late>
  </>
)

const four: Scene = () => {
  const phone = { x: 232, y: -26, w: 336 }
  return (
    <>
      <Phone {...phone} screen="ready" />
      <Lead x={112} y={150} to={place(phone, 60, 300)} s={29} at={200}>
        左前
      </Lead>
      <Lead x={688} y={150} to={place(phone, 480, 300)} s={29} at={400}>
        右前
      </Lead>
      <Lead x={112} y={410} to={place(phone, 60, 740)} s={29} at={600}>
        左侧
      </Lead>
      <Lead x={688} y={410} to={place(phone, 480, 740)} s={29} at={800}>
        右侧
      </Lead>
    </>
  )
}

const cover: Scene = ({ dark }) => {
  const phone = { x: 528, y: 34, w: 246 }
  const [x, y] = place(phone, 26, 330)
  return (
    <>
      <Thing name="finger" dark={dark} x={-66} y={54} w={620} h={465} />
      <Phone {...phone} screen="ready">
        <rect x={26} y={104} width={243} height={432} fill="#060606" />
      </Phone>
      <OnPhone phone={phone} box={SPOT.leftFront} r={12} at={900} />
      <Straight from={[372, 300]} to={[x - 14, y]} thick={12} at={400} />
      <Late at={1100}>
        <Out x={300} y={560} s={28} w={600} a="middle">
          挡住哪个，哪一格变黑
        </Out>
      </Late>
    </>
  )
}

const one = { x: 56, y: -56, w: 308 }
const two = { x: 436, y: -56, w: 308 }
const record: Scene = () => (
  <>
    <Phone {...one} screen="ready" />
    <OnPhone phone={one} box={SPOT.red} r={40} at={300} />
    <Straight from={[374, 300]} to={[426, 300]} thick={12} at={700} />
    <Late at={1000}>
      <Phone {...two} screen="recording" />
      <OnPhone phone={two} box={SPOT.stop} r={34} at={1400} />
    </Late>
  </>
)

const low = { x: 436, y: 44, w: 308 }
const stop: Scene = () => (
  <>
    <Phone {...one} screen="recording" />
    <OnPhone phone={one} box={SPOT.stop} r={34} n={1} at={300} />
    <Straight from={[374, 300]} to={[426, 300]} thick={12} at={700} />
    <Late at={1000}>
      <Phone {...low} screen="library" />
      <OnPhone
        phone={low}
        box={SPOT.saved}
        r={12}
        n={2}
        at={1400}
        side="beside"
      />
      <Lead x={590} y={420} to={place(low, 452, 516)} s={27} at={1600}>
        已经传到手机
      </Lead>
    </Late>
  </>
)

const play: Scene = () => (
  <>
    <Phone {...one} y={44} screen="library" />
    <OnPhone
      phone={{ ...one, y: 44 }}
      box={SPOT.film}
      r={18}
      n={1}
      at={300}
      side="right"
    />
    <Straight from={[374, 300]} to={[426, 300]} thick={12} at={700} />
    <Late at={1000}>
      <Phone {...two} screen="watching" />
      <OnPhone phone={two} box={SPOT.bar} r={12} n={2} at={1400} />
    </Late>
  </>
)

/** one of three small pictures in a row */
const Part = ({
  i,
  dark,
  under,
  above,
  children,
}: {
  readonly i: number
  readonly dark: boolean
  readonly under: string
  readonly above?: React.ReactNode
  readonly children: React.ReactNode
}) => {
  const id = useId()
  return (
    <Late at={i * 600}>
      <g transform={`translate(${22 + i * 258} 0)`}>
        <clipPath id={id}>
          <rect y={84} width={240} height={384} rx={20} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <rect
            y={84}
            width={240}
            height={384}
            fill={dark ? '#2b2b2e' : '#f6f4f0'}
          />
          {children}
        </g>
        {above}
        <Badge x={22} y={92} n={i + 1} at={i * 600 + 200} />
        <Out x={120} y={508} s={26} w={600} a="middle">
          {under}
        </Out>
      </g>
    </Late>
  )
}
const pull: Scene = ({ dark }) => {
  const now = { x: 14, y: 6, w: 212 }
  const then = { x: 14, y: 106, w: 212 }
  return (
    <>
      <Part
        i={0}
        dark={dark}
        under="正在录像"
        above={<OnPhone phone={now} box={SPOT.stop} r={24} at={300} />}
      >
        <Phone {...now} screen="recording" />
      </Part>
      <Part
        i={1}
        dark={dark}
        under="拔出，等 10 秒"
        above={
          <Straight from={[122, 392]} to={[212, 440]} thick={12} at={900} />
        }
      >
        <Thing name="bankout" dark={dark} x={-262} y={16} w={620} h={465} />
      </Part>
      <Part
        i={2}
        dark={dark}
        under="推回去，录像还在"
        above={<OnPhone phone={then} box={SPOT.film} r={14} at={1500} />}
      >
        <Phone {...then} screen="library" />
      </Part>
    </>
  )
}

const FILM = '0001 2026-12-27 14.32'
const copyOut: Scene = ({ os }) => (
  <>
    <Term
      os={os}
      x={20}
      y={14}
      w={620}
      h={330}
      lines={[
        CHOICES[5],
        '> 5',
        '',
        '  编号  大小   名字',
        `  0001  2.0G   ${FILM}`,
        '  0002  1.1G   0002 2026-12-27 14.41',
        '> 1',
      ]}
      s={25}
    />
    <Ring
      x={34}
      y={14 + lineOf(0) - 21}
      w={400}
      h={42}
      r={9}
      n={1}
      side="beside"
      at={200}
    />
    <Ring
      x={34}
      y={14 + lineOf(6) - 21}
      w={92}
      h={42}
      r={9}
      n={2}
      side="beside"
      at={700}
    />
    <Late at={1200}>
      <Window os={os} x={20} y={366} w={330} h={220} title="recordings">
        <File
          os={os}
          kind="folder"
          x={150}
          y={66}
          k={0.95}
          name={[FILM]}
          chosen
          s={21}
        />
      </Window>
      <Ring
        x={34}
        y={418}
        w={272}
        h={160}
        r={14}
        n={3}
        side="right"
        at={1500}
      />
    </Late>
    <Straight from={[362, 476]} to={[414, 476]} thick={11} at={1800} />
    <Late at={2000}>
      <Window os={os} x={426} y={296} w={356} h={290} title="0001 2026-12…">
        <File
          os={os}
          kind="mp4"
          x={102}
          y={84}
          k={1.05}
          name={['small.mp4']}
          chosen
          s={23}
        />
        <File
          os={os}
          kind="mp4"
          x={256}
          y={84}
          k={1.05}
          name={['front-left', '.mp4']}
          s={22}
        />
      </Window>
      <Ring
        x={450}
        y={350}
        w={156}
        h={180}
        r={14}
        n={4}
        side="right"
        at={2300}
      />
      <Say x={528} y={557} s={23} at={2400}>
        双击
      </Say>
    </Late>
  </>
)

const ten: Scene = ({ dark }) => (
  <>
    <g transform="rotate(-2 300 280)">
      <rect
        x={48}
        y={56}
        width={470}
        height={430}
        rx={6}
        fill="#fff"
        className={css.window}
      />
      <T x={84} y={108} s={30} w={600}>
        推入，等 40 秒，看白灯
      </T>
      {Array.from({ length: 10 }, (_, i) => {
        const x = 84 + (i % 5) * 82
        const y = 160 + Math.floor(i / 5) * 146
        return (
          <g key={i}>
            <rect
              x={x}
              y={y}
              width={66}
              height={66}
              rx={8}
              fill="none"
              stroke="#8d8b86"
              strokeWidth={3}
            />
            <T x={x + 33} y={y + 92} s={24} c={SOFT} a="middle">
              {i + 1}
            </T>
            <Late at={200 + i * 140}>
              <Tick x={x + 34} y={y + 32} k={2} />
            </Late>
          </g>
        )
      })}
    </g>
    <LightOn x={652} y={300} dark={dark} r={112} />
    <Out x={652} y={458} s={28} w={600} a="middle">
      每次都亮
    </Out>
  </>
)

const ROWS = [
  ['连续开机 10 次', '合格', '10 次白灯都亮'],
  ['四个画面', '合格', '左右没有接反'],
  ['录 1 分钟，能播放', '合格', '看得到双手'],
  ['拔电再推入', '合格', '少了最后 1 秒'],
  ['连续录到没电', '没有做', ''],
  ['称重量', '没有做', ''],
] as const
const report: Scene = ({ os }) => (
  <Window os={os} x={36} y={40} w={728} h={520} title="验收报告.md">
    <T x={36} y={46} s={32} w={700}>
      验收报告
    </T>
    <T x={36} y={92} s={23} c={SOFT}>
      A7-4F7A，记录仪程序 2.0.1，App 2.0.1
    </T>
    {ROWS.map(([name, result, seen], i) => (
      <g key={name} transform={`translate(0 ${124 + i * 56})`}>
        <path d="M36 0H692" stroke={LINE} strokeWidth={1.5} />
        <T x={44} y={28} s={25}>
          {name}
        </T>
        <T
          x={318}
          y={28}
          s={25}
          w={600}
          c={result === '合格' ? GREEN : '#a15c00'}
        >
          {result}
        </T>
        <T x={430} y={28} s={25} c="#3b3b3f">
          {seen}
        </T>
      </g>
    ))}
  </Window>
)

export const check: Record<string, Scene> = {
  'bank-in': bankIn,
  'four-pictures': four,
  'cover-lens': cover,
  record,
  stop,
  play,
  'pull-bank': pull,
  'copy-out': copyOut,
  'ten-starts': ten,
  report,
}
