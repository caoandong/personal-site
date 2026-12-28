// The programs that somebody meets on the way: the agent and Etcher.
import type { ReactNode } from 'react'
import { TOOL_NAMES, type Os, type Tool } from '../guide'
import { Button, Window } from './desk'
import { after, LINE, Ring, SOFT, T, wide, type SceneProps } from './kit'
import css from './picture.module.css'

const SKIN: Record<
  Tool,
  {
    readonly page: string
    readonly side: string
    readonly me: string
    readonly send: string
    readonly icon: string
  }
> = {
  trae: {
    page: '#ffffff',
    side: '#f5f5f7',
    me: '#eeeef2',
    send: '#7b6cf0',
    icon: '#141416',
  },
  claude: {
    page: '#faf9f5',
    side: '#f0eee6',
    me: '#ece9df',
    send: '#d97757',
    icon: '#d97757',
  },
  codex: {
    page: '#ffffff',
    side: '#f3f3f3',
    me: '#ededed',
    send: '#141416',
    icon: '#141416',
  },
  other: {
    page: '#ffffff',
    side: '#f1f3f5',
    me: '#e9edf2',
    send: '#3b6fd8',
    icon: '#3b6fd8',
  },
}
export const nameOf = (tool: Tool) =>
  tool === 'other' ? '智能体' : TOOL_NAMES[tool]

/** the sign of the agent on the desk: only its name */
export const AgentIcon = ({
  tool,
  k = 1,
}: {
  readonly tool: Tool
  readonly k?: number
}) => {
  const name = nameOf(tool)
  return (
    <g transform={`scale(${k})`}>
      <rect
        x={-48}
        y={-48}
        width={96}
        height={96}
        rx={22}
        fill={SKIN[tool].icon}
        className={css.near}
      />
      <T
        x={0}
        y={0}
        s={Math.min(30, 84 / (wide(name, 1) || 1))}
        w={700}
        c="#fff"
        a="middle"
      >
        {name}
      </T>
    </g>
  )
}

const Send = ({
  x,
  y,
  tool,
}: {
  readonly x: number
  readonly y: number
  readonly tool: Tool
}) => (
  <g transform={`translate(${x} ${y})`}>
    <circle r={23} fill={SKIN[tool].send} />
    <path
      d="M0 10V-9M-8-2l8-8 8 8"
      stroke="#fff"
      strokeWidth={3.4}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </g>
)

/** where you write to the agent */
export const Input = ({
  x,
  y,
  w,
  h = 74,
  tool,
  lines = [],
  ring,
  at,
}: {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h?: number
  readonly tool: Tool
  readonly lines?: readonly string[]
  readonly ring?: boolean
  readonly at?: number
}) => (
  <g transform={`translate(${x} ${y})`}>
    <rect
      width={w}
      height={h}
      rx={20}
      fill="#fff"
      stroke="#cfcdc8"
      strokeWidth={1.6}
      className={css.near}
    />
    {lines.length === 0 && (
      <T x={24} y={37} s={24} c="#a2a09b">
        在这里打字
      </T>
    )}
    {lines.map((line, i) => (
      <T key={line} x={24} y={36 + i * 36} s={24}>
        {line}
      </T>
    ))}
    <Send x={w - 40} y={h - 37} tool={tool} />
    {ring && <Ring x={w - 71} y={h - 68} w={62} h={62} r={31} at={at ?? 900} />}
  </g>
)

export interface Talk {
  readonly me?: boolean
  readonly lines: readonly string[]
  /** something above the words, so high */
  readonly art?: ReactNode
  readonly high?: number
  readonly bold?: boolean
}
const STEP = 37
/** a talk with the agent. The last thing that was said stands above the field for writing */
export const Chat = ({
  os,
  tool,
  x,
  y,
  w,
  h,
  talk,
  writing,
  children,
}: SceneProps & {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
  readonly talk: readonly Talk[]
  readonly writing?: readonly string[]
  readonly children?: ReactNode
}) => {
  const { page, side, me } = SKIN[tool]
  const highs = talk.map(
    ({ lines, me: mine, high = 0 }) =>
      high + lines.length * STEP + (mine ? 28 : 8)
  )
  return (
    <Window
      os={os}
      x={x}
      y={y}
      w={w}
      h={h}
      title={`${nameOf(tool)}　记录仪`}
      fill={page}
      bar={side}
      middle
    >
      {talk.map(({ me: mine, lines, art, high = 0, bold }, i) => {
        const top =
          22 + highs.slice(0, i).reduce((sum, one) => sum + one + 22, 0)
        const broad = Math.max(...lines.map((line) => wide(line, 25)), 0) + 44
        return (
          <g
            key={i}
            transform={`translate(0 ${top})`}
            className={css.late}
            style={after(200 + i * 600)}
          >
            {mine && (
              <rect
                x={w - 24 - broad}
                width={broad}
                height={highs[i]}
                rx={18}
                fill={me}
              />
            )}
            {art && (
              <g transform={`translate(${mine ? w - 24 - broad + 22 : 28} 14)`}>
                {art}
              </g>
            )}
            {lines.map((line, k) => (
              <T
                key={k}
                x={mine ? w - 24 - broad + 22 : 28}
                y={(mine ? 14 : 4) + high + STEP / 2 + k * STEP}
                s={25}
                w={bold || mine ? 500 : 400}
              >
                {line}
              </T>
            ))}
          </g>
        )
      })}
      {writing && (
        <Input
          x={24}
          y={h - 50 - 30 - Math.max(74, 38 + writing.length * 36)}
          w={w - 48}
          h={Math.max(74, 38 + writing.length * 36)}
          tool={tool}
          lines={writing}
        />
      )}
      {children}
    </Window>
  )
}

/** the page where the agent begins: no folder is open yet */
export const Start = ({
  os,
  tool,
  x,
  y,
  w,
  h,
}: SceneProps & {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}) => {
  const { page, side } = SKIN[tool]
  const left = 196
  const mid = left + (w - left) / 2
  const entries = {
    trae: ['新建任务', '插件市场', '自动化', '我的产物'],
    claude: ['New session', 'Routines'],
    codex: ['New thread', 'Automations'],
    other: ['新对话', '历史'],
  }[tool]
  return (
    <Window os={os} x={x} y={y} w={w} h={h} fill={page} bar={side}>
      <rect width={left} height={h} fill={side} />
      <path d={`M${left} 0V${h}`} stroke={LINE} />
      {tool === 'claude' && (
        <>
          <rect x={14} y={6} width={168} height={42} rx={10} fill="#e2dfd4" />
          <rect x={101} y={9} width={78} height={36} rx={8} fill="#fff" />
          <T x={58} y={27} s={21} c={SOFT} a="middle">
            Chat
          </T>
          <T x={140} y={27} s={21} w={600} a="middle">
            Code
          </T>
          <Ring x={98} y={5} w={84} h={44} r={10} n={1} at={300} side="right" />
        </>
      )}
      {tool === 'codex' && (
        <T x={24} y={28} s={24} w={700}>
          Codex
        </T>
      )}
      {entries.map((entry, i) => (
        <T key={entry} x={24} y={(tool === 'claude' ? 84 : 78) + i * 44} s={21}>
          {entry}
        </T>
      ))}
      {tool === 'codex' && (
        <>
          <T x={24} y={184} s={19} c={SOFT}>
            Projects
          </T>
          <T x={16} y={222} s={18} w={600}>
            ＋Add new project
          </T>
          <Ring
            x={6}
            y={200}
            w={184}
            h={44}
            r={9}
            n={1}
            at={300}
            side="right"
          />
        </>
      )}
      <T x={mid} y={76} s={30} w={600} a="middle">
        {tool === 'claude' ? '✳' : '想让我做什么？'}
      </T>
      <Input x={left + 24} y={116} w={w - left - 48} h={110} tool={tool} />
      {tool === 'trae' && (
        <>
          <rect
            x={left + 24}
            y={214}
            width={w - left - 48}
            height={64}
            rx={18}
            fill="#ececf0"
          />
          <T x={left + 50} y={250} s={21} c={SOFT}>
            本地
          </T>
          <T x={left + 128} y={250} s={22} w={600}>
            选择文件夹
          </T>
          <Ring x={left + 116} y={228} w={136} h={44} r={9} n={1} at={300} />
        </>
      )}
      {tool === 'claude' && (
        <>
          <T x={left + 40} y={252} s={21} c={SOFT}>
            Local
          </T>
          <T x={left + 122} y={252} s={21} w={600}>
            选择文件夹 ▾
          </T>
          <Ring x={left + 108} y={230} w={154} h={44} r={9} n={2} at={700} />
        </>
      )}
      {tool === 'other' && (
        <>
          <Button
            x={18}
            y={156}
            w={162}
            h={46}
            s={21}
            label="打开文件夹"
            n={1}
            at={300}
            side="right"
          />
        </>
      )}
    </Window>
  )
}

/** the card with which the agent asks whether it may do something */
export const AskCard = ({
  os,
  tool,
  x,
  y,
  w,
}: {
  readonly os: Os
  readonly tool: Tool
  readonly x: number
  readonly y: number
  readonly w: number
}) => {
  const [no, yes] =
    tool === 'trae'
      ? ['跳过', '运行']
      : tool === 'claude'
        ? ['拒绝', '允许']
        : ['拒绝', '同意']
  const { side, icon } = SKIN[tool]
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={w}
        height={262}
        rx={18}
        fill="#fff"
        stroke="#cfcdc8"
        strokeWidth={1.6}
        className={css.window}
      />
      <path
        d={`M0 18a18 18 0 0118-18h${w - 36}a18 18 0 0118 18v40H0z`}
        fill={side}
      />
      <T x={26} y={30} s={23} c={SOFT}>
        要运行一条命令
      </T>
      <rect x={24} y={76} width={w - 48} height={96} rx={11} fill="#f3f2ef" />
      <T x={44} y={106} s={25} mono>
        {os === 'win' ? 'Expand-Archive' : 'unzip'} 软件包-2026-12-27.zip
      </T>
      <T x={44} y={144} s={23} c={SOFT}>
        解压软件包，放在“记录仪”文件夹里
      </T>
      <Button x={w - 24 - 268} y={190} w={126} h={50} label={no} r={12} />
      <Button
        x={w - 24 - 126}
        y={190}
        w={126}
        h={50}
        label={yes}
        fill={icon}
        ink="#fff"
        r={12}
        ring
        at={500}
      />
    </g>
  )
}

// ---- Etcher 2.1.12 --------------------------------------------------------------------------------------------------

const NIGHT = '#27212a'
const WARM = '#fbf4ee'
const YELLOW = '#ffffbc'

const Disk = () => (
  <g transform="translate(-22 -22) scale(.33)" fill={WARM}>
    <path d="M131.246 110.53L119.604 5.8c-.354-3.185-3.557-5.8-7.124-5.8H21.754c-3.568 0-6.777 2.615-7.127 5.8L2.984 110.53c0 .129-.061.232-.061.359v11.667c0 6.437 5.237 11.673 11.667 11.673h105.05c6.431 0 11.667-5.236 11.667-11.673v-11.667c0-.127-.061-.237-.061-.359zm-5.772 12.026c0 3.222-2.631 5.84-5.84 5.84H14.59c-3.206 0-5.836-2.618-5.836-5.84v-11.667c0-3.221 2.63-5.839 5.836-5.839h105.05c3.203 0 5.834 2.618 5.834 5.839v11.667z" />
  </g>
)
const Plus = () => (
  <path
    transform="translate(-21 -23) scale(2)"
    fill={WARM}
    d="M21 7.516v7.972c0 1.26-.675 2.425-1.775 3.053l-6.947 3.988c-1.1.628-2.451.628-3.55 0L1.78 18.541A3.52 3.52 0 010 15.488V7.516c0-1.26.68-2.425 1.78-3.053L8.727.475a3.558 3.558 0 013.55 0l6.948 3.988A3.515 3.515 0 0121 7.516zm-11.734 7.88a1.22 1.22 0 001.234 1.235c.671 0 1.234-.541 1.234-1.234v-3.01h3.075c.65 0 1.191-.52 1.191-1.191 0-.65-.541-1.191-1.19-1.191h-3.076v-3.01c0-.693-.563-1.234-1.234-1.234a1.22 1.22 0 00-1.234 1.234v3.01H6.19c-.65 0-1.191.541-1.191 1.19 0 .672.541 1.192 1.19 1.192h3.076v3.01z"
  />
)
export const Flash = ({ c = WARM }: { readonly c?: string }) => (
  <path
    transform="translate(-15 -22) scale(1.1)"
    fill={c}
    d="M16.005 10.697L21.129 0H8.775L0 18.32h11.649L8.11 40l18.804-29.367-10.91.064z"
  />
)

/** what somebody has chosen: the name, a way to change it, the size */
const Chosen = ({
  x,
  name,
  size,
}: {
  readonly x: number
  readonly name: string
  readonly size: string
}) => (
  <>
    <T x={x} y={222} s={23} w={600} c={WARM} a="middle">
      {name}
    </T>
    <T x={x} y={256} s={21} c="#8fd8f8" a="middle">
      更改
    </T>
    <T x={x} y={288} s={22} c={WARM} a="middle">
      {size}
    </T>
  </>
)

/** the window of Etcher. `file`, `disk`: what is chosen already */
export const Etcher = ({
  os,
  x,
  y,
  w = 720,
  h = 400,
  file,
  disk,
  children,
}: {
  readonly os: Os
  readonly x: number
  readonly y: number
  readonly w?: number
  readonly h?: number
  readonly file?: boolean
  readonly disk?: boolean
  readonly children?: ReactNode
}) => {
  const at = [w * 0.18, w * 0.5, w * 0.82]
  return (
    <Window
      os={os}
      x={x}
      y={y}
      w={w}
      h={h}
      title="Etcher"
      fill={NIGHT}
      bar={NIGHT}
      ink={WARM}
      middle
    >
      {children ?? (
        <>
          <path
            d={`M${at[0] + 56} 130H${at[1] - 56}M${at[1] + 56} 130H${at[2] - 56}`}
            stroke={WARM}
            strokeOpacity={0.5}
            strokeWidth={2}
          />
          <g transform={`translate(${at[0]} 130)`}>
            <Plus />
          </g>
          <g transform={`translate(${at[1]} 130)`}>
            <Disk />
          </g>
          <g transform={`translate(${at[2]} 130)`}>
            <Flash />
          </g>
          {file ? (
            <Chosen x={at[0]} name="radxa-a7….img" size="4.25 GB" />
          ) : (
            <>
              <Button
                x={at[0] - 98}
                y={196}
                w={196}
                h={54}
                label="从文件烧录"
                fill={YELLOW}
                ink={NIGHT}
                r={0}
              />
              <T x={at[0]} y={284} s={20} c={WARM} a="middle">
                从在线地址烧录
              </T>
              <T x={at[0]} y={316} s={20} c={WARM} a="middle">
                克隆磁盘
              </T>
            </>
          )}
          {disk ? (
            <Chosen x={at[1]} name="Mass Storage…" size="128 GB" />
          ) : (
            <Button
              x={at[1] - 98}
              y={196}
              w={196}
              h={54}
              label="选择目标磁盘"
              fill={file ? YELLOW : '#403844'}
              ink={file ? NIGHT : '#8b838f'}
              r={0}
            />
          )}
          <Button
            x={at[2] - 98}
            y={196}
            w={196}
            h={54}
            label="现在烧录！"
            fill={file && disk ? YELLOW : '#403844'}
            ink={file && disk ? NIGHT : '#8b838f'}
            r={0}
          />
        </>
      )}
    </Window>
  )
}
export const ETCHER = { NIGHT, WARM, YELLOW, PINK: '#ffcbe3', GREEN: '#1ac135' }
/** the sign of Etcher */
export const EtcherIcon = ({ k = 1 }: { readonly k?: number }) => (
  <g transform={`scale(${k})`}>
    <rect
      x={-48}
      y={-48}
      width={96}
      height={96}
      rx={22}
      fill={NIGHT}
      className={css.near}
    />
    <Flash />
  </g>
)
