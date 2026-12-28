// A phone with Android: real pictures of the app, and drawn pages of the phone itself. Its screen is 540 wide and 1170 high.
import { useId, type ReactNode } from 'react'
import { after, BLUE, INK, Ring, SOFT, T, Waves, wide, type Side } from './kit'
import css from './picture.module.css'
import devices from './app-devices.webp'
import first from './app-first.webp'
import library from './app-library.webp'
import pairing from './app-pairing.webp'
import ready from './app-ready.webp'
import recording from './app-recording.webp'
import watching from './app-watching.webp'

const SCREENS = {
  first,
  pairing,
  ready,
  recording,
  library,
  watching,
  devices,
}

/** `w`: how wide the whole phone is. What reaches beyond the picture is cut off */
export const Phone = ({
  x,
  y,
  w,
  screen,
  fill = '#f3f3f5',
  children,
}: {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly screen?: keyof typeof SCREENS
  readonly fill?: string
  readonly children?: ReactNode
}) => {
  const id = useId()
  const rim = w * 0.026
  const k = (w - 2 * rim) / 540
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={w}
        height={1170 * k + 2 * rim}
        rx={w * 0.115}
        fill="#17181a"
        stroke="#55585d"
        strokeWidth={2}
        className={css.window}
      />
      <g transform={`translate(${rim} ${rim}) scale(${k})`}>
        <clipPath id={id}>
          <rect width={540} height={1170} rx={54} />
        </clipPath>
        <g clipPath={`url(#${id})`}>
          <rect width={540} height={1170} fill={fill} />
          {screen && (
            <image href={SCREENS[screen].src} width={540} height={1170} />
          )}
          {children}
        </g>
      </g>
    </g>
  )
}

/** the line at the top of a drawn page */
export const Status = ({ c = INK }: { readonly c?: string }) => (
  <>
    <T x={42} y={30} s={23} w={600} c={c}>
      09:24
    </T>
    <Waves x={436} y={41} k={0.92} c={c} />
    <rect
      x={468}
      y={20}
      width={34}
      height={19}
      rx={5}
      fill="none"
      stroke={c}
      strokeWidth={2.4}
    />
    <rect x={472} y={24} width={22} height={11} rx={2} fill={c} />
  </>
)
export const Title = ({ children }: { readonly children: string }) => (
  <>
    <path
      d="M50 82l-14 14 14 14"
      stroke={INK}
      strokeWidth={3.6}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <T x={78} y={96} s={35} w={600}>
      {children}
    </T>
  </>
)

export const Switch = ({
  x,
  y,
  on = true,
}: {
  readonly x: number
  readonly y: number
  readonly on?: boolean
}) => (
  <>
    <rect
      x={x - 74}
      y={y - 21}
      width={74}
      height={42}
      rx={21}
      fill={on ? BLUE : '#c9c9ce'}
    />
    <circle cx={on ? x - 21 : x - 53} cy={y} r={16.5} fill="#fff" />
  </>
)

/** a row of the settings of a phone */
export const Row = ({
  y,
  name,
  value,
  on,
  h = 92,
  s = 32,
  children,
}: {
  readonly y: number
  readonly name: string
  readonly value?: string
  readonly on?: boolean
  readonly h?: number
  readonly s?: number
  readonly children?: ReactNode
}) => (
  <g transform={`translate(18 ${y})`}>
    <rect width={504} height={h - 8} rx={20} fill="#fff" />
    <T x={26} y={(h - 8) / 2} s={s} w={500}>
      {name}
    </T>
    {value && (
      <T x={480} y={(h - 8) / 2} s={s - 3} c={SOFT} a="end">
        {value}
      </T>
    )}
    {on !== undefined && <Switch x={480} y={(h - 8) / 2} on={on} />}
    {children}
  </g>
)

/** the phone asks something, at the bottom of its screen */
export const PhoneAsk = ({
  y,
  title,
  text = [],
  buttons,
  chosen,
  n,
  field,
  phone = 460,
  at = 200,
}: {
  readonly y: number
  readonly title: readonly string[]
  readonly text?: readonly string[]
  readonly buttons: readonly string[]
  /** which button is the right one */
  readonly chosen: number
  readonly n?: number
  readonly field?: ReactNode
  /** how wide the phone is drawn */
  readonly phone?: number
  readonly at?: number
}) => {
  const words = 52 + title.length * 46
  const inner = words + text.length * 40 + (field ? 60 : 0)
  const h = inner + 118
  const each = (460 - 20 * (buttons.length - 1)) / buttons.length
  return (
    <>
      <rect width={540} height={1170} fill="#000" opacity={0.42} />
      <g
        transform={`translate(12 ${y})`}
        className={css.late}
        style={after(at)}
      >
        <rect width={516} height={h} rx={40} fill="#fff" />
        {title.map((line, i) => (
          <T key={line} x={258} y={54 + i * 46} s={35} w={600} a="middle">
            {line}
          </T>
        ))}
        {text.map((line, i) => (
          <T
            key={line}
            x={258}
            y={words + 14 + i * 40}
            s={28}
            c={SOFT}
            a="middle"
          >
            {line}
          </T>
        ))}
        {field && <g transform={`translate(28 ${inner - 40})`}>{field}</g>}
        {buttons.map((label, i) => (
          <g
            key={label}
            transform={`translate(${28 + i * (each + 20)} ${h - 102})`}
          >
            <rect
              width={each}
              height={76}
              rx={38}
              fill={i === chosen ? BLUE : '#ececef'}
            />
            <T
              x={each / 2}
              y={38}
              s={Math.min(31, (each - 30) / (wide(label, 1) || 1))}
              w={600}
              c={i === chosen ? '#fff' : INK}
              a="middle"
            >
              {label}
            </T>
            {i === chosen && (
              <Ring
                x={-9}
                y={-9}
                w={each + 18}
                h={94}
                r={47}
                n={n}
                z={570 / phone}
                side={i > 0 ? 'right' : 'left'}
                at={at + 500}
              />
            )}
          </g>
        ))}
      </g>
    </>
  )
}

/** the sign of the app */
export const AppSign = ({
  x,
  y,
  s = 104,
}: {
  readonly x: number
  readonly y: number
  readonly s?: number
}) => (
  <g transform={`translate(${x} ${y}) scale(${s / 104})`}>
    <rect width={104} height={104} rx={26} fill="#ecebe8" stroke="#d2d0cb" />
    <path d="M16 46c20-14 52-14 72 0v22c-20-12-52-12-72 0z" fill="#1c1c1e" />
    <path
      d="M16 46c20-14 52-14 72 0v7c-20-14-52-14-72 0z"
      fill="#fff"
      stroke="#c9c7c2"
    />
    {[30, 43, 61, 74].map((c) => (
      <circle
        key={c}
        cx={c}
        cy={c === 30 || c === 74 ? 57 : 54}
        r={3.6}
        fill="#5d6b86"
      />
    ))}
  </g>
)

/** a place on the screen of a phone, in the measures of the picture */
export const place = (
  { x, y, w }: { readonly x: number; readonly y: number; readonly w: number },
  a: number,
  b: number
): [number, number] => {
  const rim = w * 0.026
  const k = (w - 2 * rim) / 540
  return [x + rim + a * k, y + rim + b * k]
}
/** a ring round something on the screen of a phone. `box`: left, top, right and bottom on the screen of 540 x 1170 */
export const OnPhone = ({
  phone,
  box: [a, b, c, d],
  r,
  ...rest
}: {
  readonly phone: { readonly x: number; readonly y: number; readonly w: number }
  readonly box: readonly [number, number, number, number]
  readonly r?: number
  readonly n?: number
  readonly at?: number
  readonly side?: Side
}) => {
  const [x, y] = place(phone, a, b)
  const [right, low] = place(phone, c, d)
  return (
    <Ring
      x={x}
      y={y}
      w={right - x}
      h={low - y}
      r={r ?? Math.min(30, (low - y) / 2)}
      {...rest}
    />
  )
}
/** where things are in the real pictures of the app */
export const SPOT = {
  agree: [24, 962, 516, 1050],
  allow: [36, 916, 504, 1003],
  red: [212, 996, 328, 1114],
  stop: [132, 1000, 408, 1112],
  film: [18, 236, 526, 520],
  saved: [390, 466, 520, 514],
  leftFront: [22, 100, 270, 538],
  bar: [22, 976, 518, 1016],
  recorder: [26, 112, 514, 486],
} as const
