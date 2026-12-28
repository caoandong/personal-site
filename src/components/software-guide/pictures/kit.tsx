// What all pictures of the software part are made of. A picture is 800 wide and 600 high; what has to be read is 22 or larger in it.
// It always looks finished. The parts with a time come one after the other when somebody gets to it.
import { useId, type CSSProperties, type ReactNode } from 'react'
import type { Os, Tool } from '../guide'
import css from './picture.module.css'

export interface SceneProps {
  readonly os: Os
  readonly tool: Tool
  readonly dark: boolean
}
export type Scene = (props: SceneProps) => ReactNode

export const ORANGE = '#ff5a1f'
export const INK = '#1c1c1e'
export const SOFT = '#68686d'
export const LINE = '#dcdad6'
export const BLUE = '#0a66d8'
export const GREEN = '#178a3e'
export const RED = '#d92d20'

export const after = (at = 0) => ({ '--at': `${at}ms` }) as CSSProperties

/** how wide a text is: a Chinese sign is as wide as it is high */
export const wide = (text: string, size: number): number =>
  size *
  [...text].reduce(
    (sum, sign) =>
      sum +
      (/[iljft.,:;|!' ]/.test(sign)
        ? 0.31
        : /[\x20-\x7e]/.test(sign)
          ? 0.57
          : 1),
    0
  )

interface Words {
  readonly x: number
  readonly y: number
  readonly s?: number
  readonly w?: number
  readonly c?: string
  readonly a?: 'start' | 'middle' | 'end'
  readonly mono?: boolean
  readonly children: ReactNode
}
/** one line of text. `y` is the middle of it */
export const T = ({
  x,
  y,
  s = 24,
  w = 400,
  c = INK,
  a = 'start',
  mono,
  children,
}: Words) => (
  <text
    x={x}
    y={y}
    dy=".36em"
    fontSize={s}
    fontWeight={w}
    fill={c}
    textAnchor={a}
    className={mono ? css.mono : undefined}
  >
    {children}
  </text>
)

export const At = ({
  x = 0,
  y = 0,
  k = 1,
  children,
}: {
  readonly x?: number
  readonly y?: number
  readonly k?: number
  readonly children: ReactNode
}) => (
  <g transform={`translate(${x} ${y})${k === 1 ? '' : ` scale(${k})`}`}>
    {children}
  </g>
)

/** comes after a while */
export const Late = ({
  at = 0,
  children,
}: {
  readonly at?: number
  readonly children: ReactNode
}) => (
  <g className={css.late} style={after(at)}>
    {children}
  </g>
)

/** `z`: how much larger, when what it belongs to is drawn smaller */
export const Badge = ({
  x,
  y,
  n,
  z = 1,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly n: number | string
  readonly z?: number
  readonly at?: number
}) => (
  <g className={css.pop} style={after(at)}>
    <circle
      cx={x}
      cy={y}
      r={23 * z}
      fill={ORANGE}
      stroke="#fff"
      strokeWidth={4 * z}
    />
    <T x={x} y={y} s={28 * z} w={700} c="#fff" a="middle">
      {n}
    </T>
  </g>
)

interface Place {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}
/** the corner or, `beside`, the free place to the right of it */
export type Side = 'left' | 'right' | 'beside'
/** here you click, or look. `n`: which one in the row */
export const Ring = ({
  x,
  y,
  w,
  h,
  r = 12,
  n,
  z = 1,
  at = 0,
  side = 'left',
}: Place & {
  readonly r?: number
  readonly n?: number
  readonly z?: number
  readonly at?: number
  readonly side?: Side
}) => (
  <>
    <rect
      x={x}
      y={y}
      width={w}
      height={h}
      rx={r}
      fill="none"
      stroke={ORANGE}
      strokeWidth={6 * z}
      className={css.ring}
      style={after(at)}
    />
    {n && (
      <Badge
        x={side === 'left' ? x : x + w + (side === 'beside' ? 28 * z : 0)}
        y={side === 'beside' ? y + h / 2 : y}
        n={n}
        z={z}
        at={at + 120}
      />
    )}
  </>
)

/** white words on orange: what the hand does */
export const Say = ({
  x,
  y,
  children,
  s = 26,
  a = 'middle',
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly children: string
  readonly s?: number
  readonly a?: 'start' | 'middle' | 'end'
  readonly at?: number
}) => {
  const w = wide(children, s) + s * 1.1
  const left = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x
  return (
    <g className={css.pop} style={after(at)}>
      <rect x={left} y={y - s} width={w} height={s * 2} rx={s} fill={ORANGE} />
      <T x={left + w / 2} y={y} s={s} w={600} c="#fff" a="middle">
        {children}
      </T>
    </g>
  )
}

/** dark words on white: what to know about it */
export const Note = ({
  x,
  y,
  lines,
  s = 25,
  a = 'middle',
  at = 0,
  c = INK,
}: {
  readonly x: number
  readonly y: number
  readonly lines: readonly string[]
  readonly s?: number
  readonly a?: 'start' | 'middle' | 'end'
  readonly at?: number
  readonly c?: string
}) => {
  const w = Math.max(...lines.map((line) => wide(line, s))) + s * 1.5
  const h = lines.length * s * 1.42 + s * 0.8
  const left = a === 'middle' ? x - w / 2 : a === 'end' ? x - w : x
  return (
    <g className={css.late} style={after(at)}>
      <rect
        x={left}
        y={y - h / 2}
        width={w}
        height={h}
        rx={14}
        fill="#fff"
        className={css.near}
      />
      {lines.map((line, i) => (
        <T
          key={line}
          x={left + w / 2}
          y={y + (i - (lines.length - 1) / 2) * s * 1.42}
          s={s}
          w={500}
          c={c}
          a="middle"
        >
          {line}
        </T>
      ))}
    </g>
  )
}

/** the arrow of the mouse. Its tip is at x, y */
export const Cursor = ({
  x,
  y,
  k = 1,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly k?: number
  readonly at?: number
}) => (
  <g className={css.glide} style={after(at)}>
    <path
      d="M0 0v45l10.5-9.6 7.2 17 8.6-3.7-7.2-16.6h14.6z"
      transform={`translate(${x} ${y}) scale(${k})`}
      fill="#111"
      stroke="#fff"
      strokeWidth={3}
      strokeLinejoin="round"
    />
  </g>
)

/** an arrow along a line or a curve. `way`: the d of its path, `end`: tip and direction in degrees */
export const Arrow = ({
  way,
  end: [x, y, turn],
  thick = 9,
  at = 0,
  c = ORANGE,
}: {
  readonly way: string
  readonly end: readonly [number, number, number]
  readonly thick?: number
  readonly at?: number
  readonly c?: string
}) => (
  <g className={css.arrow} style={after(at)}>
    <path
      d={way}
      pathLength={1}
      fill="none"
      stroke={c}
      strokeWidth={thick}
      strokeLinecap="round"
    />
    <path
      d={`M0 0l${-thick * 2.7} ${-thick * 1.7}v${thick * 3.4}z`}
      transform={`translate(${x} ${y}) rotate(${turn})`}
      fill={c}
      stroke={c}
      strokeWidth={3}
      strokeLinejoin="round"
    />
  </g>
)
/** straight, from one point to another */
export const Straight = ({
  from: [a, b],
  to: [c, d],
  ...rest
}: {
  readonly from: readonly [number, number]
  readonly to: readonly [number, number]
  readonly thick?: number
  readonly at?: number
}) => {
  const long = Math.hypot(c - a, d - b)
  const back = (rest.thick ?? 9) * 2
  return (
    <Arrow
      way={`M${a} ${b}L${c - ((c - a) / long) * back} ${d - ((d - b) / long) * back}`}
      end={[c, d, (Math.atan2(d - b, c - a) * 180) / Math.PI]}
      {...rest}
    />
  )
}

/** a name for something in the picture, with a line that ends on it */
export const Lead = ({
  x,
  y,
  to: [a, b],
  children,
  s = 26,
  n,
  quiet,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly to: readonly [number, number]
  readonly children: string
  readonly s?: number
  readonly n?: number
  /** only to know, nothing to do */
  readonly quiet?: boolean
  readonly at?: number
}) => {
  const w = wide(children, s) + s * 1.1
  return (
    <g className={css.late} style={after(at)}>
      <path d={`M${x} ${y}L${a} ${b}`} stroke="#fff" strokeWidth={7} />
      <path
        d={`M${x} ${y}L${a} ${b}`}
        stroke={quiet ? '#8a8883' : ORANGE}
        strokeWidth={3.5}
      />
      <circle
        cx={a}
        cy={b}
        r={8}
        fill={quiet ? '#8a8883' : ORANGE}
        stroke="#fff"
        strokeWidth={3}
      />
      <rect
        x={x - w / 2}
        y={y - s * 0.96}
        width={w}
        height={s * 1.92}
        rx={12}
        fill="#fff"
        className={css.near}
      />
      <T
        x={x}
        y={y}
        s={s}
        w={quiet ? 500 : 600}
        c={quiet ? SOFT : INK}
        a="middle"
      >
        {children}
      </T>
      {n && <Badge x={x - w / 2 - 12} y={y} n={n} at={at + 120} />}
    </g>
  )
}

/** not this one */
export const Cross = ({
  x,
  y,
  r = 34,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly r?: number
  readonly at?: number
}) => (
  <g className={css.pop} style={after(at)}>
    <path
      d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`}
      stroke="#fff"
      strokeWidth={20}
      strokeLinecap="round"
    />
    <path
      d={`M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}`}
      stroke={RED}
      strokeWidth={11}
      strokeLinecap="round"
    />
  </g>
)

export const Tick = ({
  x,
  y,
  k = 1,
  c = GREEN,
}: {
  readonly x: number
  readonly y: number
  readonly k?: number
  readonly c?: string
}) => (
  <path
    d="M-10 1l7 8L11-9"
    transform={`translate(${x} ${y}) scale(${k})`}
    fill="none"
    stroke={c}
    strokeWidth={4.5}
    strokeLinecap="round"
    strokeLinejoin="round"
  />
)

/** a key of the keyboard */
export const Key = ({
  x,
  y,
  label,
  w = 74,
  under,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly label: string
  readonly w?: number
  readonly under?: string
  readonly at?: number
}) => (
  <g className={css.late} style={after(at)}>
    <rect
      x={x}
      y={y + 6}
      width={w}
      height={70}
      rx={13}
      fill="#a9a7a2"
      className={css.near}
    />
    <rect
      x={x}
      y={y}
      width={w}
      height={68}
      rx={13}
      fill="#fff"
      stroke="#bab8b3"
      strokeWidth={1.5}
    />
    <T x={x + w / 2} y={y + 34} s={29} w={500} a="middle">
      {label}
    </T>
    {under && (
      <g className={css.out}>
        <T x={x + w / 2} y={y + 98} s={23} a="middle" c="currentColor">
          {under}
        </T>
      </g>
    )}
  </g>
)
/** the key at the end of a line, as it looks on this computer */
export const Enter = ({
  os,
  x,
  y,
  at = 0,
}: {
  readonly os: Os
  readonly x: number
  readonly y: number
  readonly at?: number
}) => (
  <Key
    x={x}
    y={y}
    w={148}
    label={os === 'win' ? 'Enter ↵' : 'return ↵'}
    under="回车键"
    at={at}
  />
)

/** a mouse with one of its buttons marked */
export const Mouse = ({
  x,
  y,
  button,
  twice,
  k = 1,
}: {
  readonly x: number
  readonly y: number
  readonly button: 'left' | 'right'
  readonly twice?: boolean
  readonly k?: number
}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <rect
      x={-34}
      y={-52}
      width={68}
      height={104}
      rx={34}
      fill="#fff"
      stroke="#a9a7a2"
      strokeWidth={2.5}
      className={css.near}
    />
    <path
      d={
        button === 'right'
          ? 'M3-51h0a31 31 0 0131 33v10H3z'
          : 'M-3-51h0a31 31 0 00-31 33v10h31z'
      }
      fill={ORANGE}
      className={css.press}
    />
    <path
      d="M0-52v44M-34-8h68"
      stroke="#a9a7a2"
      strokeWidth={2.5}
      fill="none"
    />
    <g className={css.out}>
      <T x={0} y={78} s={25} w={600} a="middle" c="currentColor">
        {twice ? '双击' : button === 'right' ? '点右键' : '点一下'}
      </T>
    </g>
  </g>
)

/** words that stand on the ground of the picture itself, light or dark */
export const Out = ({
  s = 26,
  w = 500,
  ...rest
}: Omit<Words, 'c' | 'mono'>) => (
  <g className={css.out}>
    <T {...rest} s={s} w={w} c="currentColor" />
  </g>
)

/** a picture file. Parts of it that lie outside of the given place are cut off */
export const Photo = ({
  src,
  x = 0,
  y = 0,
  w = 800,
  h = 600,
  cut,
  r = 0,
}: {
  readonly src: string
  readonly x?: number
  readonly y?: number
  readonly w?: number
  readonly h?: number
  readonly cut?: Place
  readonly r?: number
}) => {
  const id = useId()
  return (
    <>
      {cut && (
        <clipPath id={id}>
          <rect x={cut.x} y={cut.y} width={cut.w} height={cut.h} rx={r} />
        </clipPath>
      )}
      <image
        href={src}
        x={x}
        y={y}
        width={w}
        height={h}
        clipPath={cut && `url(#${id})`}
      />
    </>
  )
}

/** a light that is on */
export const Glow = ({
  x,
  y,
  r = 60,
  c = '#fff',
}: {
  readonly x: number
  readonly y: number
  readonly r?: number
  readonly c?: string
}) => {
  const id = useId()
  return (
    <>
      <radialGradient id={id}>
        <stop offset="0" stopColor="#fff" />
        <stop offset=".16" stopColor={c} stopOpacity=".95" />
        <stop offset=".45" stopColor={c} stopOpacity=".34" />
        <stop offset="1" stopColor={c} stopOpacity="0" />
      </radialGradient>
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} className={css.glow} />
    </>
  )
}

/** the waves of a Wi-Fi. x, y: the point below */
export const Waves = ({
  x,
  y,
  k = 1,
  c = INK,
}: {
  readonly x: number
  readonly y: number
  readonly k?: number
  readonly c?: string
}) => (
  <g
    transform={`translate(${x} ${y}) scale(${k})`}
    fill="none"
    stroke={c}
    strokeWidth={3.6}
    strokeLinecap="round"
  >
    <circle cx={0} cy={-2.4} r={2.6} fill={c} stroke="none" />
    <path d="M-6.5-9a9.4 9.4 0 0113 0M-12-15a17.4 17.4 0 0124 0M-17.4-21a25.4 25.4 0 0134.8 0" />
  </g>
)
