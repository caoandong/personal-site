// C: the small computer starts for the first time
import {
  Glow,
  INK,
  Late,
  Lead,
  ORANGE,
  Out,
  Say,
  Straight,
  T,
  Waves,
  type Scene,
} from '../kit'
import css from '../picture.module.css'
import { Thing } from '../things'

const LIGHT = '#2fe07a'

const board: Scene = ({ dark }) => (
  <>
    <Thing name="board" dark={dark} />
    <Glow x={508} y={203} r={36} c={LIGHT} />
    <Out x={704} y={110} s={32} w={600} a="middle">
      正面
    </Out>
    <Out x={704} y={476} s={32} w={600} a="middle">
      背面
    </Out>
    <Lead x={98} y={76} to={[212, 118]} n={1} at={200}>
      天线座
    </Lead>
    <Lead x={690} y={286} to={[556, 206]} n={2} at={500}>
      电源口
    </Lead>
    <Lead x={536} y={312} to={[508, 206]} n={3} at={800}>
      指示灯
    </Lead>
    <Lead x={368} y={286} to={[462, 206]} quiet at={1000}>
      先空着
    </Lead>
    <Lead x={94} y={428} to={[232, 470]} n={4} at={1200}>
      卡槽
    </Lead>
  </>
)

// a little larger than the picture, so that the end of the antenna stays outside
const antenna: Scene = ({ dark }) => (
  <g transform="translate(-18 0) scale(1.045)">
    <Thing name="antenna" dark={dark} />
    <Straight from={[426, 258]} to={[426, 334]} thick={11} at={400} />
    <circle
      cx={425}
      cy={352}
      r={34}
      fill="none"
      stroke={ORANGE}
      strokeWidth={5}
      className={css.ring}
    />
    <Say x={252} y={516} s={30} at={900}>
      对准，垂直压下去
    </Say>
    <Lead x={650} y={92} to={[448, 224]} quiet s={26} at={200}>
      天线的线头
    </Lead>
  </g>
)

const slot: Scene = ({ dark }) => (
  <>
    <Thing name="slot" dark={dark} />
    <Straight from={[104, 448]} to={[262, 408]} thick={13} at={400} />
    <Say x={210} y={496} s={30} at={900}>
      推到底
    </Say>
    <Lead x={150} y={196} to={[268, 290]} quiet at={200}>
      卡槽
    </Lead>
    <Out x={620} y={470} s={30} w={600} a="middle">
      背面朝上
    </Out>
  </>
)

const power: Scene = ({ dark }) => (
  <>
    <Thing name="charge" dark={dark} />
    <Glow x={487} y={266} r={44} c={LIGHT} />
    <Straight from={[602, 452]} to={[552, 316]} thick={13} at={300} />
    <Say x={640} y={490} s={30} at={600}>
      插最靠边的口
    </Say>
    <Lead x={296} y={392} to={[438, 282]} quiet at={900}>
      这个口空着
    </Lead>
    <Lead x={560} y={54} to={[488, 258]} at={1200}>
      绿灯亮了
    </Lead>
  </>
)

const wait: Scene = ({ dark }) => (
  <>
    <Thing name="first" dark={dark} />
    <Glow x={429.5} y={379} r={40} c={LIGHT} />
    <g className={css.late}>
      <Waves x={236} y={262} k={3.4} c={INK} />
    </g>
    <Late at={300}>
      <circle cx={596} cy={176} r={128} fill="#fff" className={css.window} />
      <path d="M596 176V72a104 104 0 11-.1 0z" fill="#ffe3d8" />
      <path d="M596 176V72a104 104 0 01104 104z" fill={ORANGE} />
      <circle cx={596} cy={176} r={66} fill="#fff" />
      <T x={596} y={164} s={56} w={700} a="middle">
        3
      </T>
      <T x={596} y={206} s={25} a="middle">
        分钟
      </T>
    </Late>
  </>
)

export const firstStart: Record<string, Scene> = {
  board,
  antenna,
  'card-slot': slot,
  power,
  wait,
}
