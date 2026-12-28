'use client'

import {
  Fragment,
  useEffect,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { chapterWords, FIRST_WORDS, REPORT_WORDS, stepWords } from './agent'
import { Copy } from './Copy'
import {
  CHAPTERS,
  chapterOf,
  numberOf,
  OS_NAMES,
  pick,
  TOOL_NAMES,
  type Chapter,
  type Os,
  type Setup,
  type Step,
  type Tool,
} from './guide'
import { Jump } from './Jump'
import { GUIDE, megabytes, PACK, PAGE } from './pack'
import { Picture } from './Picture'
import css from './software-guide.module.css'
import { change, mark, useGuide } from './state'

/** Wi-Fi, USB-C and 7-Zip stay on one line. */
const whole = (text: string) =>
  text.replace(/\b(Wi|USB|7)-(?=\w)/g, '$1-\u2060')
/** What stands between stars matters most. */
const Rich = ({ children }: { readonly children: string }) =>
  whole(children)
    .split('*')
    .map((piece, i) =>
      i % 2 ? (
        <strong key={i}>{piece}</strong>
      ) : (
        <Fragment key={i}>{piece}</Fragment>
      )
    )

const idOf = (chapter: Chapter, i: number) => numberOf(chapter, i).toLowerCase()
const isFor = ({ only }: Pick<Step, 'only'>, os: Os) => !only || only === os

const Down = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
  </svg>
)
const Away = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M7 17L17 7M9 7h8v8" />
  </svg>
)

/** A button that downloads something, or that opens another page. */
export function Download({
  href,
  file,
  main,
  children,
  note,
}: {
  readonly href: string
  readonly file?: string
  readonly main?: boolean
  readonly children: ReactNode
  readonly note?: string
}) {
  return (
    <a
      className={main ? css.main : css.other}
      href={href}
      {...(file ? { download: file } : { target: '_blank', rel: 'noreferrer' })}
    >
      {/\.\w+$/.test(href.slice(href.lastIndexOf('/'))) ? <Down /> : <Away />}
      <span>
        {children}
        {note && <small>{note}</small>}
      </span>
    </a>
  )
}

function Choice<Value extends string>({
  label,
  names,
  value,
  onChange,
}: {
  readonly label: string
  readonly names: Record<Value, string>
  readonly value: Value
  readonly onChange: (value: Value) => void
}) {
  return (
    <div className={css.choice} role="group" aria-label={label}>
      {(Object.entries(names) as [Value, string][]).map(([key, name]) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === value}
          onClick={() => onChange(key)}
        >
          {name}
        </button>
      ))}
    </div>
  )
}
const Computer = ({ os }: { readonly os: Os }) => (
  <Choice
    label="你的电脑"
    names={OS_NAMES}
    value={os}
    onChange={(value) => change({ os: value })}
  />
)

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

function Timer({ minutes }: { readonly minutes: number }) {
  const [end, setEnd] = useState<number>()
  const [left, setLeft] = useState(minutes * 60)
  useEffect(() => {
    if (!end) return
    const timer = setInterval(() => {
      const rest = Math.max(0, Math.round((end - Date.now()) / 1000))
      setLeft(rest)
      if (rest) return
      clearInterval(timer)
      navigator.vibrate?.(400)
    }, 250)
    return () => clearInterval(timer)
  }, [end])
  return (
    <button
      type="button"
      className={css.other}
      onClick={() => {
        setLeft(minutes * 60)
        setEnd(Date.now() + minutes * 60_000)
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l3 2M9 2h6" />
      </svg>
      <span role="timer" className={css.clock}>
        {!end
          ? `开始计时 ${minutes} 分钟`
          : left
            ? `还有 ${clock(left)}`
            : '时间到了'}
      </span>
    </button>
  )
}

/** before there is an agent on the computer, one on the phone can help */
const EARLY = '已复制。还没有装好智能体，就贴给手机上的 AI 助手，比如豆包'

function StepView({
  chapter,
  i,
  setup,
  done,
}: {
  readonly chapter: Chapter
  readonly i: number
  readonly setup: Setup
  readonly done: boolean
}) {
  const step = chapter.steps[i]
  const id = idOf(chapter, i)
  const number = numberOf(chapter, i)
  if (!isFor(step, setup.os))
    return (
      <li id={id} className={css.skip}>
        <span className={css.number}>{number}</span>
        {OS_NAMES[setup.os]} 不用做这一步。
      </li>
    )

  const next = chapter.steps.findIndex(
    (other, k) => k > i && isFor(other, setup.os)
  )
  const after = next > 0 ? idOf(chapter, next) : `${chapter.id}-end`
  const links = step.links?.filter((link) => isFor(link, setup.os)) ?? []
  const early = chapter.letter === 'A' && i < 10
  return (
    <li id={id} className={css.step} data-done={done || undefined}>
      <div className={css.title}>
        <p className={css.who}>
          <span className={css.number}>{number}</span>
          {step.who === 'agent' ? '智能体能替你做' : '你来做'}
        </p>
        <h3>{whole(pick(step.title, setup))}</h3>
      </div>
      <Picture
        name={step.key}
        label={pick(step.picture, setup)}
        setup={setup}
      />
      <div className={css.words}>
        {step.choose === 'os' && <Computer os={setup.os} />}
        {step.choose === 'tool' && (
          <Choice<Tool>
            label="你的智能体"
            names={TOOL_NAMES}
            value={setup.tool}
            onChange={(tool) => change({ tool })}
          />
        )}
        {pick(step.text, setup)
          .split('\n')
          .map((line) => (
            <p key={line}>
              <Rich>{line}</Rich>
            </p>
          ))}
        {step.care && (
          <p className={css.care}>
            <Rich>{pick(step.care, setup)}</Rich>
          </p>
        )}
        {links.some(({ href }) => pick(href, setup)) && (
          <div className={css.buttons}>
            {links.map(({ label, note, href, file }) => (
              <Download
                key={label + note}
                href={pick(href, setup)}
                file={file}
                note={note}
                main
              >
                {label}
              </Download>
            ))}
          </div>
        )}
        {step.minutes && (
          <div className={css.buttons}>
            <Timer minutes={step.minutes} />
          </div>
        )}
        {step.copy && (
          <div className={css.buttons}>
            <Copy
              text={step.copy === 'report' ? REPORT_WORDS : FIRST_WORDS}
              main
            >
              复制这段话
            </Copy>
          </div>
        )}
        <p className={css.ok}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M5 13l4.500 4.500L19 7" />
          </svg>
          <span>
            <b>看到这个就对了：</b>
            <Rich>{pick(step.ok, setup)}</Rich>
          </span>
        </p>
        <div className={css.end}>
          <Jump
            to={after}
            className={css.done}
            before={() => mark(step.key, true)}
          >
            {next > 0 ? '做好了，下一步' : '做好了'}
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 5v14M6 13l6 6 6-6" />
            </svg>
          </Jump>
          <Copy
            text={stepWords(chapter, i, setup)}
            then={early ? EARLY : undefined}
          >
            {step.who === 'agent' ? '让智能体做这一步' : '卡住了，问智能体'}
          </Copy>
        </div>
      </div>
    </li>
  )
}

const To = ({ letter }: { readonly letter: string }) => {
  const { id, title } = chapterOf(letter)
  return (
    <Jump to={id}>
      {letter} {title}
    </Jump>
  )
}

/** What comes after a chapter. */
function After({ letter }: { readonly letter: string }) {
  switch (letter) {
    case 'E':
      return (
        <>
          软件装好了。接着准备零件和工具，然后组装：
          <Jump to="safety">往下看</Jump>
        </>
      )
    case 'F':
      return (
        <>
          都合格，就可以戴着用了。更新和查问题，看 <To letter="G" />
          。想改程序，看 <To letter="H" />。
        </>
      )
    case 'G':
      return (
        <>
          想改 App 或者程序，看 <To letter="H" />。
        </>
      )
    case 'H':
      return (
        <>
          全部做完了。<Jump to="software">回到开头</Jump>
        </>
      )
    default:
      return (
        <>
          {letter} 章做完了。接着做{' '}
          <To letter={String.fromCharCode(letter.charCodeAt(0) + 1)} />
        </>
      )
  }
}

export function ChapterView({ letter }: { readonly letter: string }) {
  const { done, ...setup } = useGuide()
  const chapter = chapterOf(letter)
  return (
    <section id={chapter.id} className={css.chapter}>
      <header className={css.head}>
        <div>
          <h2>
            <span className={css.number}>{chapter.letter}</span>
            {chapter.title}
          </h2>
          <p>
            <Rich>{chapter.text}</Rich>
          </p>
          {chapter.needs && (
            <p className={css.needs}>
              <b>要用到：</b>
              {chapter.needs}
            </p>
          )}
          <p className={css.needs}>
            <b>要多久：</b>
            {chapter.time}
          </p>
        </div>
        <div className={css.hand}>
          <Computer os={setup.os} />
          <Copy
            text={chapterWords(chapter, setup)}
            then={letter === 'A' ? EARLY : undefined}
          >
            把这一章交给智能体
          </Copy>
        </div>
      </header>
      <ol>
        {chapter.steps.map((step, i) => (
          <StepView
            key={step.key}
            chapter={chapter}
            i={i}
            setup={setup}
            done={done.includes(step.key)}
          />
        ))}
      </ol>
      <p id={`${chapter.id}-end`} className={css.turn}>
        <After letter={letter} />
      </p>
    </section>
  )
}

/** For the top of the page: to the first step, or the file for the agent. */
export const SoftwareOpening = () => (
  <div className={css.buttons}>
    <Jump to="software" className={css.main}>
      开始装软件
    </Jump>
    <Download href={GUIDE.href} file={GUIDE.name}>
      下载说明，交给智能体
    </Download>
  </div>
)

/** For the bar that is always there. */
export const SoftwareDownload = () => (
  <a className={css.small} href={GUIDE.href} download={GUIDE.name}>
    <Down />
    下载说明
  </a>
)

/** Where somebody begins: the file for the agent, the first words, and how far they are. */
export function SoftwareStart() {
  const { done, ...setup } = useGuide()
  const all = CHAPTERS.flatMap((chapter) =>
    chapter.steps.map((step, i) => ({ chapter, step, i }))
  ).filter(({ step }) => isFor(step, setup.os))
  const next =
    all.find(({ step }) => !done.includes(step.key)) ?? all[all.length - 1]
  const begun = done.length > 0
  const computer = chapterOf('A')
  const quick = (key: string) =>
    pick(computer.steps.find((step) => step.key === key)?.picture ?? '', setup)
  return (
    <section id="software" className={css.start}>
      <header>
        <h2>先装软件</h2>
        <p>
          不用会写程序。智能体是装在电脑上的 AI
          助手，它能读说明、敲命令、查错。你照着图点一点、插一插就行。
        </p>
      </header>
      <div className={css.phone}>
        <p>在用手机看？装软件要用电脑：把网址发到电脑，用浏览器打开。</p>
        <Copy
          text={PAGE}
          then="已复制。用微信发给“文件传输助手”，再在电脑上打开"
        >
          复制网址
        </Copy>
      </div>

      <div className={css.row}>
        <h3>已经有智能体：三步交给它</h3>
        <Computer os={setup.os} />
      </div>
      <ol className={css.quick}>
        <li>
          <Picture name="files-in" label={quick('files-in')} setup={setup} />
          <h4>
            <span className={css.number}>1</span>下载，放进一个文件夹
          </h4>
          <p>在桌面新建文件夹“记录仪”，把两个文件都放进去。</p>
          <div className={css.buttons}>
            <Download href={GUIDE.href} file={GUIDE.name} main>
              下载安装说明
            </Download>
            <Download
              href={PACK.href}
              file={PACK.name}
              main
              note={megabytes(PACK)}
            >
              下载软件包
            </Download>
          </div>
        </li>
        <li>
          <Picture
            name="open-folder"
            label={quick('open-folder')}
            setup={setup}
          />
          <h4>
            <span className={css.number}>2</span>用智能体打开文件夹
          </h4>
          <p>它就能读到说明，也能用软件包里的东西。</p>
          <Choice<Tool>
            label="你的智能体"
            names={TOOL_NAMES}
            value={setup.tool}
            onChange={(tool) => change({ tool })}
          />
        </li>
        <li>
          <Picture
            name="first-words"
            label={quick('first-words')}
            setup={setup}
          />
          <h4>
            <span className={css.number}>3</span>贴上这段话，按回车
          </h4>
          <p>它会从头带到尾，每一步都检查。要你动手的，它会告诉你。</p>
          <div className={css.buttons}>
            <Copy text={FIRST_WORDS} main>
              复制给智能体
            </Copy>
          </div>
        </li>
      </ol>

      <h3>没有智能体，或者没用过：照图一步一步来</h3>
      <p>
        从看一眼电脑开始，一步一张图。哪一步卡住了，都能复制一段话去问智能体。
      </p>
      <p className={css.needs}>
        <b>手边要有：</b>
        一台电脑，一台安卓手机，读卡器，充电头和充电线，还有
        <Jump to="list">零件表</Jump>里的单板电脑和存储卡。
      </p>
      <div className={css.buttons}>
        <Jump
          to={begun ? idOf(next.chapter, next.i) : 'a1'}
          className={css.main}
        >
          {begun
            ? `接着做 ${numberOf(next.chapter, next.i)}：${pick(next.step.title, setup)}`
            : '从 A1 开始'}
        </Jump>
      </div>
      <ol className={css.chapters}>
        {CHAPTERS.map((chapter) => {
          const steps = chapter.steps.filter((step) => isFor(step, setup.os))
          const ready = steps.filter(({ key }) => done.includes(key)).length
          return (
            <li key={chapter.id}>
              <Jump to={chapter.id}>
                <span className={css.number}>{chapter.letter}</span>
                <span>{chapter.title}</span>
                <span className={css.time}>{chapter.time}</span>
                <span
                  className={css.bar}
                  style={{ '--part': ready / steps.length } as CSSProperties}
                  role="img"
                  aria-label={`${steps.length} 步里做好了 ${ready} 步`}
                />
                <span className={css.time}>
                  {ready}/{steps.length}
                </span>
              </Jump>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
