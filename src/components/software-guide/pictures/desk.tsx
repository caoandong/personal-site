// Windows, menus, questions and files, as they look on a computer with Windows and on a Mac. Their words are the real ones.
import { Fragment, useId, type ReactNode } from 'react'
import type { Os } from '../guide'
import {
  Badge,
  BLUE,
  INK,
  LINE,
  Ring,
  SOFT,
  T,
  Waves,
  after,
  wide,
  type Side,
} from './kit'
import css from './picture.module.css'

interface Place {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

const Lights = ({ x, y }: { readonly x: number; readonly y: number }) => (
  <>
    {['#ff5f57', '#febc2e', '#28c840'].map((c, i) => (
      <circle key={c} cx={x + i * 25} cy={y} r={8.5} fill={c} />
    ))}
  </>
)
const Controls = ({
  x,
  y,
  c = INK,
}: {
  readonly x: number
  readonly y: number
  readonly c?: string
}) => (
  <path
    d={`M${x - 96} ${y}h16M${x - 48} ${y - 8}h15v15h-15zM${x} ${y - 8}l15 15M${x + 15} ${y - 8}l-15 15`}
    stroke={c}
    strokeWidth={1.8}
    fill="none"
  />
)

export const BAR = 50
/** a window. What is in it counts from the left top corner below its title */
export const Window = ({
  os,
  x,
  y,
  w,
  h,
  title,
  fill = '#fff',
  bar = '#f4f3f1',
  ink = INK,
  middle,
  children,
}: Place & {
  readonly os: Os
  readonly title?: string
  readonly fill?: string
  readonly bar?: string
  readonly ink?: string
  readonly middle?: boolean
  readonly children?: ReactNode
}) => {
  const id = useId()
  const r = os === 'win' ? 11 : 16
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={id}>
        <rect width={w} height={h} rx={r} />
      </clipPath>
      <rect width={w} height={h} rx={r} fill={fill} className={css.window} />
      <g clipPath={`url(#${id})`}>
        <rect width={w} height={BAR} fill={bar} />
        {os === 'win' ? (
          <Controls x={w - 34} y={BAR / 2} c={ink} />
        ) : (
          <Lights x={24} y={BAR / 2} />
        )}
        {title && (
          <T
            x={os === 'win' ? 20 : middle ? w / 2 : 108}
            y={BAR / 2}
            s={22}
            w={os === 'win' ? 400 : 600}
            c={ink}
            a={os === 'mac' && middle ? 'middle' : 'start'}
          >
            {title}
          </T>
        )}
        <g transform={`translate(0 ${BAR})`}>{children}</g>
      </g>
      <rect
        width={w}
        height={h}
        rx={r}
        fill="none"
        stroke="#000"
        strokeOpacity={0.12}
      />
    </g>
  )
}

export const Button = ({
  x,
  y,
  w,
  h = 48,
  label,
  main,
  s = 24,
  r = 9,
  fill,
  ink,
  n,
  ring,
  at,
  side,
}: {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h?: number
  readonly label: string
  /** the coloured one */
  readonly main?: boolean
  readonly s?: number
  readonly r?: number
  readonly fill?: string
  readonly ink?: string
  readonly n?: number
  readonly ring?: boolean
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
      fill={fill ?? (main ? BLUE : '#fff')}
      stroke={main || fill ? 'none' : '#c9c7c2'}
      strokeWidth={1.5}
    />
    <T
      x={x + w / 2}
      y={y + h / 2}
      s={s}
      w={main ? 600 : 500}
      c={ink ?? (main ? '#fff' : INK)}
      a="middle"
    >
      {label}
    </T>
    {(ring || n) && (
      <Ring
        x={x - 7}
        y={y - 7}
        w={w + 14}
        h={h + 14}
        r={r + 7}
        n={n}
        at={at}
        side={side}
      />
    )}
  </>
)

/** a button of this web page */
export const PageButton = ({
  x,
  y,
  w,
  label,
}: {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly label: string
}) => (
  <g>
    <rect
      x={x}
      y={y}
      width={w}
      height={72}
      rx={36}
      fill="var(--heading)"
      className={css.near}
    />
    <path
      d="M0-13v20M-9-1l9 9 9-9M-12 15h24"
      transform={`translate(${x + 42} ${y + 35})`}
      stroke="var(--background)"
      strokeWidth={3.4}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <T x={x + 70} y={y + 36} s={27} w={600} c="var(--background)">
      {label}
    </T>
  </g>
)

export type FileKind =
  | 'folder'
  | 'zip'
  | 'md'
  | 'txt'
  | 'img'
  | 'xz'
  | 'html'
  | 'apk'
  | 'bat'
  | 'command'
  | 'exe'
  | 'dmg'
  | 'mp4'
  | 'log'

const Folder = ({ os, zip }: { readonly os: Os; readonly zip?: boolean }) => (
  <g>
    <path
      d="M-46-30a7 7 0 017-7h24l10 10h44a7 7 0 017 7v46a7 7 0 01-7 7h-78a7 7 0 01-7-7z"
      fill={os === 'win' ? '#e8a91c' : '#4a9fe6'}
    />
    <path
      d="M-46-14a7 7 0 017-7h78a7 7 0 017 7v40a7 7 0 01-7 7h-78a7 7 0 01-7-7z"
      fill={os === 'win' ? '#ffd257' : '#74bdf5'}
    />
    {zip && (
      <path
        d="M14-21v5h7v5h-7v5h7v5h-7v5h7v5h-7v7h7v11h-9"
        fill="none"
        stroke="#8a6714"
        strokeWidth={3.4}
      />
    )}
  </g>
)
const Sheet = ({
  tag,
  c,
  children,
}: {
  readonly tag?: string
  readonly c?: string
  readonly children?: ReactNode
}) => (
  <g>
    <path
      d="M-34-48h46l22 22v70a5 5 0 01-5 5h-63a5 5 0 01-5-5v-87a5 5 0 015-5z"
      fill="#fff"
      stroke="#c4c2bd"
      strokeWidth={1.8}
      className={css.near}
    />
    <path
      d="M12-48v17a5 5 0 005 5h17z"
      fill="#e6e4df"
      stroke="#c4c2bd"
      strokeWidth={1.5}
    />
    {children}
    {tag && (
      <>
        <rect
          x={-29}
          y={18}
          width={58}
          height={24}
          rx={4}
          fill={c ?? '#76767b'}
        />
        <T x={0} y={30} s={17} w={700} c="#fff" a="middle">
          {tag}
        </T>
      </>
    )}
  </g>
)
const TextLines = () => (
  <path
    d="M-22-22h22M-22-10h44M-22 2h44"
    stroke="#b9b7b2"
    strokeWidth={3.4}
    strokeLinecap="round"
  />
)

/** the picture of a file, about 100 high. x, y: its middle */
export const Icon = ({
  os,
  kind,
  x,
  y,
  k = 1,
}: {
  readonly os: Os
  readonly kind: FileKind
  readonly x: number
  readonly y: number
  readonly k?: number
}) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    {kind === 'folder' ? (
      <Folder os={os} />
    ) : kind === 'zip' ? (
      os === 'win' ? (
        <Folder os={os} zip />
      ) : (
        <Sheet tag="ZIP">
          <path
            d="M-2-46v5h7v6h-7v6h7v6h-7v6h7v6h-7v8h7v9h-9"
            fill="none"
            stroke="#8d8b86"
            strokeWidth={3.2}
          />
        </Sheet>
      )
    ) : kind === 'md' ? (
      <Sheet tag="MD" c="#1c1c1e">
        <TextLines />
      </Sheet>
    ) : kind === 'txt' || kind === 'log' ? (
      <Sheet tag="TXT">
        <TextLines />
      </Sheet>
    ) : kind === 'xz' ? (
      <Sheet tag="XZ" c="#7a5af0">
        <path
          d="M-2-40v5h7v6h-7v6h7v6h-7v6h7v6h-7v8h7"
          fill="none"
          stroke="#8d8b86"
          strokeWidth={3.2}
        />
      </Sheet>
    ) : kind === 'img' ? (
      <Sheet tag="IMG" c="#0a66d8">
        <circle
          cx={-4}
          cy={-9}
          r={18}
          fill="#dfe6ee"
          stroke="#93a3b5"
          strokeWidth={2}
        />
        <circle cx={-4} cy={-9} r={5} fill="#fff" stroke="#93a3b5" />
      </Sheet>
    ) : kind === 'html' ? (
      <Sheet>
        <g transform="translate(0 6)">
          <circle r={24} fill="#2f7de1" />
          <path
            d="M-24 0h48M0-24c-15 14-15 34 0 48M0-24c15 14 15 34 0 48"
            stroke="#fff"
            strokeWidth={2.6}
            fill="none"
          />
        </g>
      </Sheet>
    ) : kind === 'apk' ? (
      <Sheet tag="APK" c="#2e9e4f">
        <path d="M-20 6a16 16 0 0132 0z" fill="#3ddc84" />
        <path
          d="M-15-12l4 6M7-12l-4 6"
          stroke="#3ddc84"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </Sheet>
    ) : kind === 'mp4' ? (
      <Sheet tag="MP4" c="#c2410c">
        <path d="M-14-26l28 15-28 15z" fill="#8d8b86" />
      </Sheet>
    ) : kind === 'dmg' ? (
      <Sheet tag="DMG">
        <rect
          x={-22}
          y={-24}
          width={44}
          height={26}
          rx={4}
          fill="#d7dade"
          stroke="#9ca2a9"
          strokeWidth={2}
        />
        <circle cx={13} cy={-4} r={2.4} fill="#4b9e57" />
      </Sheet>
    ) : kind === 'bat' ? (
      <g>
        <rect
          x={-42}
          y={-38}
          width={84}
          height={70}
          rx={6}
          fill="#fff"
          stroke="#9fa6ae"
          strokeWidth={2}
          className={css.near}
        />
        <path d="M-42-32a6 6 0 016-6h72a6 6 0 016 6v8h-84z" fill="#c9d6e4" />
        <Gear x={-10} y={0} r={15} c="#8fa3b8" />
        <Gear x={18} y={13} r={11} c="#b0bfcd" />
      </g>
    ) : kind === 'command' ? (
      <Sheet>
        <rect x={-25} y={-14} width={50} height={40} rx={4} fill="#1c1c1e" />
        <path
          d="M-17-4l9 7-9 7M-3 11h14"
          stroke="#fff"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Sheet>
    ) : (
      <g>
        <rect
          x={-42}
          y={-38}
          width={84}
          height={70}
          rx={6}
          fill="#fff"
          stroke="#9fa6ae"
          strokeWidth={2}
          className={css.near}
        />
        <path d="M-42-32a6 6 0 016-6h72a6 6 0 016 6v8h-84z" fill="#3b7ddd" />
        <path
          d="M0-14v26M-11 3L0 14 11 3"
          stroke="#3b7ddd"
          strokeWidth={5}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    )}
  </g>
)
const Gear = ({
  x,
  y,
  r,
  c,
}: {
  readonly x: number
  readonly y: number
  readonly r: number
  readonly c: string
}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle
      r={r * 0.78}
      fill="none"
      stroke={c}
      strokeWidth={r * 0.5}
      strokeDasharray={`${r * 0.36} ${r * 0.252}`}
    />
    <circle r={r * 0.58} fill="none" stroke={c} strokeWidth={r * 0.36} />
  </g>
)

/** a file on the desk or in a window: its picture with the name below */
export const File = ({
  os,
  kind,
  x,
  y,
  k = 1,
  name,
  chosen,
  c,
  s = 22,
}: {
  readonly os: Os
  readonly kind: FileKind
  readonly x: number
  readonly y: number
  readonly k?: number
  readonly name: readonly string[]
  readonly chosen?: boolean
  readonly c?: string
  readonly s?: number
}) => {
  const w = Math.max(...name.map((line) => wide(line, s))) + 16
  const top = y + 50 * k + 8
  return (
    <g>
      {chosen && os === 'win' && (
        <rect
          x={x - Math.max(w, 110 * k) / 2 - 6}
          y={y - 56 * k}
          width={Math.max(w, 110 * k) + 12}
          height={112 * k + name.length * s * 1.32 + 12}
          rx={6}
          fill="#cfe6fb"
          stroke="#8fc3ee"
        />
      )}
      <Icon os={os} kind={kind} x={x} y={y} k={k} />
      {chosen && os === 'mac' && (
        <rect
          x={x - w / 2}
          y={top}
          width={w}
          height={name.length * s * 1.32 + 4}
          rx={6}
          fill={BLUE}
        />
      )}
      {name.map((line, i) => (
        <T
          key={line}
          x={x}
          y={top + 2 + s * 0.66 + i * s * 1.32}
          s={s}
          a="middle"
          c={chosen && os === 'mac' ? '#fff' : (c ?? INK)}
        >
          {line}
        </T>
      ))}
    </g>
  )
}

export interface Item {
  readonly t: string
  readonly n?: number
  /** a line above it */
  readonly line?: boolean
  readonly more?: boolean
  readonly off?: boolean
}
const ROW = 46
/** the menu of the right mouse button */
export const Menu = ({
  os,
  x,
  y,
  w,
  items,
  s = 24,
  at = 0,
}: {
  readonly os: Os
  readonly x: number
  readonly y: number
  readonly w: number
  readonly items: readonly Item[]
  readonly s?: number
  readonly at?: number
}) => {
  const tops = items.map(
    (_, i) =>
      8 + i * ROW + items.slice(0, i + 1).filter(({ line }) => line).length * 14
  )
  const h = (tops.at(-1) ?? 0) + ROW + 8
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={css.late}
      style={after(at)}
    >
      <rect
        width={w}
        height={h}
        rx={os === 'win' ? 9 : 13}
        fill="#fbfaf9"
        stroke="#cfcdc8"
        className={css.window}
      />
      {items.map(({ t, n, line, more, off }, i) => {
        const on = n !== undefined
        const ink = on && os === 'mac' ? '#fff' : off ? '#a8a6a1' : INK
        return (
          <Fragment key={t}>
            {line && (
              <path
                d={`M${os === 'win' ? 0 : 14} ${tops[i] - 7}H${os === 'win' ? w : w - 14}`}
                stroke={LINE}
              />
            )}
            {on && (
              <rect
                x={6}
                y={tops[i]}
                width={w - 12}
                height={ROW}
                rx={7}
                fill={os === 'mac' ? BLUE : '#dfecf9'}
              />
            )}
            <T x={22} y={tops[i] + ROW / 2} s={s} c={ink} w={on ? 600 : 400}>
              {t}
            </T>
            {more && (
              <path
                d={`M${w - 26} ${tops[i] + ROW / 2 - 7}l7 7-7 7`}
                stroke={ink}
                strokeWidth={2.4}
                fill="none"
              />
            )}
          </Fragment>
        )
      })}
      {items.map(
        ({ t, n }, i) =>
          n && (
            <Fragment key={t}>
              <Ring
                x={3}
                y={tops[i] - 3}
                w={w - 6}
                h={ROW + 6}
                r={9}
                at={at + 250}
              />
              <Badge
                x={x < 30 ? w : 0}
                y={tops[i] + ROW / 2}
                n={n}
                at={at + 370}
              />
            </Fragment>
          )
      )}
    </g>
  )
}
/** where the row with this number lies in a menu without lines */
export const rowOf = (i: number) => 8 + i * ROW

/** Windows asks whether a program may change something */
export const Uac = ({
  x,
  y,
  app,
  n,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly app: string
  readonly n: number
  readonly at?: number
}) => (
  <g transform={`translate(${x} ${y})`} className={css.late} style={after(at)}>
    <rect width={470} height={300} fill="#fff" className={css.window} />
    <rect width={470} height={118} fill="#0b63b5" />
    <T x={24} y={28} s={20} c="#fff">
      用户帐户控制
    </T>
    <T x={24} y={62} s={26} c="#fff">
      你要允许此应用对你的设备
    </T>
    <T x={24} y={95} s={26} c="#fff">
      进行更改吗?
    </T>
    <rect x={24} y={138} width={52} height={52} rx={10} fill="#27212a" />
    <T x={50} y={164} s={26} w={700} c="#fff" a="middle">
      {app[0]}
    </T>
    <T x={94} y={164} s={26} w={600}>
      {app}
    </T>
    <Button
      x={24}
      y={222}
      w={202}
      h={52}
      label="是"
      r={2}
      fill="#d9d7d3"
      n={n}
      at={at + 400}
    />
    <Button x={244} y={222} w={202} h={52} label="否" r={2} fill="#d9d7d3" />
  </g>
)

/** the Mac asks something */
export const MacAsk = ({
  x,
  y,
  w = 430,
  icon,
  title,
  text = [],
  buttons,
  field,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly w?: number
  readonly icon?: ReactNode
  readonly title: readonly string[]
  readonly text?: readonly string[]
  /** from left to right. `n` or `ring`: this one */
  readonly buttons: readonly {
    readonly t: string
    readonly main?: boolean
    readonly n?: number
    readonly ring?: boolean
  }[]
  readonly field?: ReactNode
  readonly at?: number
}) => {
  const head = 34 + (icon ? 78 : 0)
  const words = head + title.length * 34 + (text.length ? 8 : 0)
  const inner = words + text.length * 30
  const h = inner + (field ? 62 : 0) + 84
  const gap = 12
  const each = (w - 48 - gap * (buttons.length - 1)) / buttons.length
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={css.late}
      style={after(at)}
    >
      <rect
        width={w}
        height={h}
        rx={24}
        fill="#f7f6f4"
        stroke="#cfcdc8"
        className={css.window}
      />
      {icon && <g transform="translate(58 62)">{icon}</g>}
      {title.map((line, i) => (
        <T key={line} x={24} y={head + 12 + i * 34} s={25} w={700}>
          {line}
        </T>
      ))}
      {text.map((line, i) => (
        <T key={line} x={24} y={words + 12 + i * 30} s={21} c="#3b3b3f">
          {line}
        </T>
      ))}
      {field && <g transform={`translate(24 ${inner + 14})`}>{field}</g>}
      {buttons.map(({ t, main, n, ring }, i) => (
        <Button
          key={t}
          x={24 + i * (each + gap)}
          y={h - 68}
          w={each}
          h={48}
          r={24}
          s={buttons.length > 2 ? 22 : 24}
          label={t}
          main={main}
          fill={main ? BLUE : '#dfddd9'}
          n={n}
          ring={ring}
          at={at + 400}
          side={i === buttons.length - 1 && i > 0 ? 'right' : 'left'}
        />
      ))}
    </g>
  )
}

/** the window in which a file or a folder is chosen */
export const Picker = ({
  os,
  x,
  y,
  w = 500,
  rows,
  chosen,
  action,
  n,
  at = 0,
}: {
  readonly os: Os
  readonly x: number
  readonly y: number
  readonly w?: number
  readonly rows: readonly (readonly [FileKind, string])[]
  readonly chosen: number
  readonly action: string
  readonly n?: number
  readonly at?: number
}) => {
  const h = BAR + 20 + rows.length * 50 + 84
  const say = wide(action, 23) + 44
  return (
    <g className={css.late} style={after(at)}>
      <Window
        os={os}
        x={x}
        y={y}
        w={w}
        h={h}
        title={os === 'win' ? '打开' : undefined}
      >
        {rows.map(([kind, name], i) => (
          <Fragment key={name}>
            {i === chosen && (
              <rect
                x={12}
                y={8 + i * 50}
                width={w - 24}
                height={48}
                rx={7}
                fill={os === 'mac' ? BLUE : '#cfe6fb'}
              />
            )}
            <Icon os={os} kind={kind} x={42} y={32 + i * 50} k={0.36} />
            <T
              x={72}
              y={32 + i * 50}
              s={name.length > 24 ? 21 : 24}
              w={i === chosen ? 600 : 400}
              c={i === chosen && os === 'mac' ? '#fff' : INK}
            >
              {name}
            </T>
          </Fragment>
        ))}
        <path
          d={`M0 ${22 + rows.length * 50}H${w}`}
          stroke={LINE}
          strokeWidth={1.5}
        />
        <Button
          x={w - 24 - say - 104}
          y={h - BAR - 60}
          w={90}
          h={44}
          s={23}
          label="取消"
        />
        <Button
          x={w - 24 - say}
          y={h - BAR - 60}
          w={say}
          h={44}
          s={23}
          label={action}
          main
          n={n}
          ring
          at={at + 500}
          side="right"
        />
      </Window>
    </g>
  )
}

/** the window of a browser. What is in it counts from below the address */
export const Browser = ({
  os,
  x,
  y,
  w,
  h,
  address,
  tab,
  children,
}: Place & {
  readonly os: Os
  readonly address: string
  readonly tab: string
  readonly children?: ReactNode
}) => (
  <Window os={os} x={x} y={y} w={w} h={h} bar="#dfe3e8">
    <path
      d={`M${os === 'mac' ? 100 : 12} 0v-28a11 11 0 0111-11h${Math.max(150, wide(tab, 20) + 40)}a11 11 0 0111 11v28z`}
      fill="#fff"
    />
    <T x={os === 'mac' ? 126 : 38} y={-20} s={20}>
      {tab}
    </T>
    <rect width={w} height={54} fill="#fff" />
    <rect x={96} y={7} width={w - 172} height={40} rx={20} fill="#eef0f3" />
    <path
      d="M30 27h20M38 19l-8 8 8 8"
      stroke="#7a7d82"
      strokeWidth={2.6}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <T x={118} y={27} s={21} c="#3c3f44">
      {address}
    </T>
    <path
      d={`M${w - 42} 16v14M${w - 49} 24l7 7 7-7M${w - 51} 37h18`}
      stroke="#3c3f44"
      strokeWidth={2.8}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d={`M0 54H${w}`} stroke={LINE} strokeWidth={1.5} />
    <g transform="translate(0 55)">{children}</g>
  </Window>
)

/** the little list at the right top of a browser that shows what it downloads */
export const Downloads = ({
  x,
  y,
  w = 380,
  os,
  kind,
  name,
  part,
  state,
  at = 0,
}: {
  readonly x: number
  readonly y: number
  readonly w?: number
  readonly os: Os
  readonly kind: FileKind
  readonly name: readonly string[]
  /** how much of it is here, 0 to 1 */
  readonly part?: number
  readonly state: string
  readonly at?: number
}) => {
  const h = 48 + name.length * 30 + (part === undefined ? 40 : 62)
  return (
    <g
      transform={`translate(${x} ${y})`}
      className={css.late}
      style={after(at)}
    >
      <rect
        width={w}
        height={h}
        rx={16}
        fill="#fff"
        stroke="#d5d3ce"
        className={css.window}
      />
      <Icon os={os} kind={kind} x={48} y={h / 2 - 4} k={0.62} />
      {name.map((line, i) => (
        <T key={line} x={92} y={38 + i * 30} s={22} w={600}>
          {line}
        </T>
      ))}
      <T x={92} y={42 + name.length * 30} s={21} c={SOFT}>
        {state}
      </T>
      {part !== undefined && (
        <>
          <rect
            x={92}
            y={h - 34}
            width={w - 116}
            height={9}
            rx={4.5}
            fill="#e3e1dc"
          />
          <rect
            x={92}
            y={h - 34}
            width={(w - 116) * part}
            height={9}
            rx={4.5}
            fill={BLUE}
          />
        </>
      )}
    </g>
  )
}

export type TermLine =
  | string
  | {
      readonly t: string
      readonly c?: string
      readonly w?: number
      readonly id?: string
    }
export const LINES = 38
/** the window of the installer: only text, made of single lines */
export const Term = ({
  os,
  x,
  y,
  w,
  h,
  lines,
  s = 23,
  step = LINES,
  children,
}: Place & {
  readonly os: Os
  readonly lines: readonly TermLine[]
  readonly s?: number
  readonly step?: number
  readonly children?: ReactNode
}) => {
  const ink = os === 'win' ? '#e6e6e6' : INK
  return (
    <Window
      os={os}
      x={x}
      y={y}
      w={w}
      h={h}
      title={os === 'win' ? '安装到记录仪.bat' : '安装到记录仪.command'}
      fill={os === 'win' ? '#0c0c0c' : '#fff'}
      bar={os === 'win' ? '#2b2b2b' : '#ebeae7'}
      ink={ink}
      middle
    >
      {lines.map((line, i) => {
        const one = typeof line === 'string' ? { t: line } : line
        return (
          one.t && (
            <T
              key={i}
              x={24}
              y={30 + i * step}
              s={s}
              w={one.w ?? 400}
              c={one.c ?? ink}
              mono
            >
              {one.t}
            </T>
          )
        )
      })}
      {children}
    </Window>
  )
}
/** where the middle of a line lies in the window of the installer, from its top */
export const lineOf = (i: number, step = LINES) => BAR + 30 + i * step

export const Caret = ({
  x,
  y,
  c = INK,
}: {
  readonly x: number
  readonly y: number
  readonly c?: string
}) => <rect x={x} y={y - 14} width={13} height={28} fill={c} opacity={0.75} />

/** the list of the Wi-Fi networks, at the corner of the screen where it belongs */
export const WifiList = ({
  os,
  nets,
  children,
}: {
  readonly os: Os
  readonly nets: readonly {
    readonly name: string
    readonly on?: boolean
    readonly n?: number
    readonly note?: string
    readonly tall?: number
  }[]
  readonly children?: ReactNode
}) => {
  const tops = nets.map((_, i) =>
    nets.slice(0, i).reduce((sum, { tall }) => sum + (tall ?? 68), 0)
  )
  const h = nets.reduce((sum, { tall }) => sum + (tall ?? 68), 0) + 80
  const x = 330
  const y = os === 'win' ? 528 - h : 66
  return (
    <>
      {os === 'win' ? (
        <>
          <rect y={540} width={800} height={60} fill="#eef1f6" />
          <path d="M0 540H800" stroke="#cfd4db" />
          {[270, 330, 390].map((at, i) => (
            <rect
              key={at}
              x={at}
              y={553}
              width={34}
              height={34}
              rx={7}
              fill={['#0a66d8', '#ffd257', '#4a9fe6'][i]}
            />
          ))}
          <Waves x={634} y={583} k={1.15} />
          <T x={692} y={571} s={22}>
            14:32
          </T>
        </>
      ) : (
        <>
          <rect width={800} height={46} fill="#fbfaf9" />
          <path d="M0 46H800" stroke="#d5d3ce" />
          <T x={28} y={23} s={22} w={700}>
            访达
          </T>
          <T x={92} y={23} s={22}>
            文件
          </T>
          <Waves x={600} y={35} k={1.05} />
          <T x={654} y={23} s={22}>
            下午2:32
          </T>
        </>
      )}
      <g transform={`translate(${x} ${y})`} className={css.late}>
        <rect
          width={440}
          height={h}
          rx={os === 'win' ? 10 : 20}
          fill="#f8f7f5"
          stroke="#cfcdc8"
          className={css.window}
        />
        <T x={24} y={34} s={24} w={700}>
          {os === 'win' ? 'WLAN' : 'Wi-Fi'}
        </T>
        <rect
          x={362}
          y={20}
          width={54}
          height={28}
          rx={14}
          fill={os === 'win' ? '#0a66d8' : '#34c759'}
        />
        <circle cx={402} cy={34} r={11} fill="#fff" />
        {nets.map(({ name, on, note, tall = 68, n }, i) => (
          <g key={name} transform={`translate(0 ${66 + tops[i]})`}>
            {(on || n) && (
              <rect
                x={10}
                y={2}
                width={420}
                height={tall - 4}
                rx={9}
                fill="#e9e7e2"
              />
            )}
            {os === 'mac' ? (
              <>
                <circle cx={44} cy={34} r={20} fill={on ? BLUE : '#d9d7d2'} />
                <Waves x={44} y={44} k={0.92} c={on ? '#fff' : INK} />
              </>
            ) : (
              <Waves x={44} y={46} k={1.05} />
            )}
            <T x={82} y={note ? 24 : 34} s={24} w={on || n ? 600 : 400}>
              {name}
            </T>
            {note && (
              <T x={82} y={51} s={20} c={SOFT}>
                {note}
              </T>
            )}
          </g>
        ))}
        {children}
        {nets.map(
          ({ name, n, tall = 68 }, i) =>
            n && (
              <Ring
                key={name}
                x={8}
                y={66 + tops[i]}
                w={424}
                h={tall}
                n={n}
                at={900}
              />
            )
        )}
      </g>
    </>
  )
}
/** the ring round the sign of the Wi-Fi at the corner of the screen */
export const WifiSign = ({
  os,
  n,
}: {
  readonly os: Os
  readonly n: number
}) => (
  <>
    <Ring
      x={os === 'win' ? 604 : 572}
      y={os === 'win' ? 546 : 4}
      w={60}
      h={os === 'win' ? 48 : 40}
      at={300}
    />
    <Badge
      x={os === 'win' ? 604 : 570}
      y={os === 'win' ? 546 : 48}
      n={n}
      at={420}
    />
  </>
)

/** an empty desk with nothing but its colour */
export const Desk = ({ os }: { readonly os: Os }) => {
  const id = useId()
  return (
    <>
      <linearGradient id={id} x2="1" y2="1">
        <stop offset="0" stopColor={os === 'win' ? '#a8cbee' : '#b9c8e8'} />
        <stop offset="1" stopColor={os === 'win' ? '#6f9fd8' : '#8d9fd6'} />
      </linearGradient>
      <rect width={800} height={600} fill={`url(#${id})`} />
    </>
  )
}
