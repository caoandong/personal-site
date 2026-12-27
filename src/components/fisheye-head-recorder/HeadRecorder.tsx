'use client'

import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import Link from 'next/link'
import { useTheme } from 'next-themes'
import { Stagger } from '@/components/AnimateIn'
import { BackButton } from '@/components/BackButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { BEFORE, DONE, GROUPS, STEPS, TOOLS, TOUR, type Work } from './copy'
import motion from './data/motion.json'
import parts from './data/parts.json'
import {
  Camera,
  Plug,
  PlugBoard,
  Ports,
  SystemFlow,
  Wiring,
} from './drawings'
import css from './head-recorder.module.css'
import type { Player } from './player'
import { SoftwareGuide } from './SoftwareGuide'

const FILES = '/writing/fisheye-head-recorder/files'

const yuan = (value: number, digits = 0): string =>
  `¥${value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`

/** a line may end after a comma or a space, and before a bracket */
const PHRASES = /（?[^ \u200b，。、；：？！（）]*[，。、；：？！）]*[ \u200b]*/g

/** Keeps every phrase on one line. Safari's own keep-all also splits after a bracket and before a comma.
 *  Key sizes stand between stars in the text */
const rich = (text: string): ReactNode =>
  [...text.matchAll(PHRASES)].map(({ 0: found, index }) => {
    const phrase = found.replace(/[ \u200b]+$/, '')
    if (!phrase) return null
    const stars = text.slice(0, index).split('*').length - 1
    return (
      <Fragment key={index}>
        <span className={phrase.length > 12 ? css.long : css.keep}>
          {phrase
            .split('*')
            .map((piece, i) =>
              (stars + i) % 2 ? <strong key={i}>{piece}</strong> : piece
            )}
        </span>
        {found.endsWith(' ') ? ' ' : <wbr />}
      </Fragment>
    )
  })

function Words({ work }: { readonly work: Work }) {
  const { do: lines, table, care, note } = work
  return (
    <>
      {lines.map((line) => (
        <p key={line}>{rich(line)}</p>
      ))}
      {table && (
        <table className={css.wires}>
          <thead>
            <tr>
              {table.head.map((cell) => (
                <th key={cell} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row) => (
              <tr key={row.join()}>
                {row.map((cell) => (
                  <td key={cell}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {care && <p className={css.care}>{rich(care)}</p>}
      {note && <p className={css.note}>{rich(note)}</p>}
    </>
  )
}

/** beside the four things to do before the first step */
const FIGURES = [
  <Camera key="camera" />,
  <PlugBoard key="plug board" />,
  <Plug key="plug" />,
  <Ports key="ports" />,
]

/** how far the page scrolls while a step plays */
const length = (seconds: number): CSSProperties =>
  ({
    '--play': `${Math.min(90, Math.max(45, 38 + 4 * seconds))}vh`,
  }) as CSSProperties

export function HeadRecorder() {
  const { resolvedTheme } = useTheme()
  const tour = useRef<HTMLElement>(null)
  const build = useRef<HTMLElement>(null)
  const [player, setPlayer] = useState<Player>()

  // the text comes first, the 3D program follows
  useEffect(() => {
    let gone = false
    let made: Player | undefined
    import('./player')
      .then(({ play }) => {
        if (gone || !tour.current || !build.current) return
        made = play(tour.current, build.current)
        setPlayer(made)
      })
      .catch(console.error)
    return () => {
      gone = true
      made?.stop()
    }
  }, [])
  useLayoutEffect(
    () => player?.night(resolvedTheme === 'dark'),
    [player, resolvedTheme]
  )

  return (
    <article className={css.page} lang="zh-CN">
      <header className={css.bar}>
        <BackButton fallback="/" className="text-grey-1">
          <span>←</span>
          <span>返回</span>
        </BackButton>
        <nav className={css.jumpNav} aria-label="章节跳转">
          <a href="#parts">物料</a>
          <a href="#before">准备</a>
          <a href="#step-1">29 步装配</a>
          <a href="#firmware">写固件</a>
          <a href="#mobile-app">手机 App</a>
          <a href="#verify">联机验收</a>
        </nav>
        <ThemeToggle />
      </header>

      <section ref={tour} className={css.stage}>
        <div
          className={css.view}
          data-view=""
          role="img"
          aria-label="头戴记录仪的三维模型，可以拖动旋转"
        >
          <div className={css.still} />
        </div>
        <div className={css.story} data-story="">
          <div className={`${css.beat} ${css.opening}`} data-beat="">
            <Stagger>
              <h1>
                四鱼眼<span className={css.keep}>头戴记录仪</span>
              </h1>
              <p>
                戴在头上，用四个鱼眼镜头
                <wbr />
                录下双手干活的画面。
              </p>
              <p className={css.note}>
                DS52M56 完整版：含三维硬件装配、一键写固件、Android / iPhone
                App 与蓝牙 Wi-Fi 端到端验收。
              </p>
            </Stagger>
          </div>
          {TOUR.map(({ title, text, note }) => (
            <div key={title} className={css.beat} data-beat="">
              <div>
                <h2>{title}</h2>
                <p>{rich(text)}</p>
                {note && <p className={css.note}>{rich(note)}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={css.overviewBand}>
        <div className={css.softHeader}>
          <h2>整机怎么一起工作</h2>
          <p>
            前面四个摄像头通过一根 505&nbsp;mm USB-C 线接到后脑的单板电脑，充电宝负责供电；手机只用蓝牙发启停指令，用记录仪自带的{' '}
            5&nbsp;GHz Wi-Fi 看画面和拷视频。
          </p>
        </div>
        <SystemFlow />
      </section>

      <section id="parts" className={css.list}>
        <div>
          <h2>物料清单</h2>
          <p>{`一台 ${yuan(parts.total)}（DS52M56 完整版）。`}</p>
          <p className={css.note}>
            {rich(
              `价格按实际用量计算，2026\u00a0年 12\u00a0月 26\u00a0日核对，不含运费。螺丝和耗材按整包卖，第一台共需 ${yuan(parts.first)}，运费约 ${yuan(parts.shipping[0])} 到 ${yuan(parts.shipping[1])}。`
            )}
          </p>
          <p className={css.note}>
            {rich(
              '摄像头（迪视安 DS52M56）、ZH 1.5\u00a0mm 端子线与四个打印外壳已经完全对齐，可以直接成套下单与制作。'
            )}
          </p>
          <p className={css.note}>
            <a href={`${FILES}/shopping-list.csv`} download="采购清单.csv">
              完整清单
            </a>
            {rich(
              '里有厂家全名、详细规格和搜索词。松紧带、日字扣和海绵不指定批发店铺，用搜索词找零售店即可。'
            )}
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">零件</th>
              <th scope="col">规格</th>
              <th scope="col">数量</th>
              <th scope="col">金额</th>
            </tr>
          </thead>
          <tbody>
            {parts.rows.map((row) => (
              <tr key={row.name}>
                <th scope="row">
                  {row.link ? (
                    <a href={row.link} target="_blank" rel="noreferrer">
                      {row.name}
                    </a>
                  ) : (
                    row.name
                  )}
                </th>
                <td className={css.spec}>{row.spec}</td>
                <td className={css.count}>{row.count}</td>
                <td className={css.price}>{yuan(row.yuan, 2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                合计
              </th>
              <td className={css.price}>{yuan(parts.total, 2)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <section id="before" className={css.before}>
        <h2>开始之前</h2>
        {BEFORE.map((work, i) => (
          <div key={work.title} className={css.pair}>
            <div className={css.words}>
              <h3>{work.title}</h3>
              <Words work={work} />
            </div>
            {FIGURES[i]}
          </div>
        ))}
        <div className={css.pair}>
          <div className={css.words}>
            <h3>打印</h3>
            <p>
              <a
                href={`${FILES}/drawings.zip`}
                download="四鱼眼头戴记录仪_图纸.zip"
              >
                图纸包
              </a>
              里有 STL、STEP 和源文件，直接配套迪视安 DS52M56 摄像头。
            </p>
            <p>
              {rich(
                `自行打印用 PETG，平的一面朝下，不用支撑。层高 0.2\u00a0mm，墙 4\u00a0圈，填充 100%，一共约 ${parts.print.hours}\u00a0小时。`
              )}
            </p>
            <p>
              {rich(
                '打好以后，每个 M3 螺丝孔试插一颗螺丝，每个螺母槽试放一个螺母。螺丝插不进，就手拿 3\u00a0mm 钻头转着扩一下。'
              )}
            </p>
            <p>{rich('固定电路板的小孔不要扩，扩大了螺丝就咬不住。')}</p>
            <p className={css.note}>
              {rich(
                '要天天戴，改用白色 PA12 尼龙更结实（托架和后底座染黑），找打印店做一套约 ¥186 到 ¥340。'
              )}
            </p>
          </div>
          <table>
            <thead>
              <tr>
                <th scope="col">零件</th>
                <th scope="col">颜色</th>
                <th scope="col">尺寸</th>
              </tr>
            </thead>
            <tbody>
              {parts.print.rows.map(({ name, colour, size }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  <td className={css.spec}>{colour}</td>
                  <td className={css.price}>{size}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={css.pair}>
          <div className={css.words}>
            <h3>接线</h3>
            <p>
              {rich(
                '四个摄像头和指示灯都接到集线器小板，再用一根 505\u00a0mm 数据线接到后面的单板电脑。充电宝经转接板供电。'
              )}
            </p>
            <p>
              {rich('同名的焊在一起。买来的线颜色不统一，只认板子上印的字母。')}
            </p>
          </div>
          <Wiring />
        </div>
      </section>

      <section ref={build} className={css.stage}>
        <div
          className={css.view}
          data-view=""
          role="img"
          aria-label="装配动画，可以拖动旋转"
        />
        <div className={css.story} data-story="">
          <div className={css.beat} data-beat="">
            <div className={css.words}>
              <h2>装配</h2>
              <p>
                {'先做'}
                {GROUPS.map(({ title, first }, i) => (
                  <Fragment key={title}>
                    {i > 0 && (i === GROUPS.length - 1 ? '，最后装' : '，再装')}
                    {/* no entry in the history, so that 返回 still leaves the page */}
                    <Link href={`#step-${first}`} replace prefetch={false}>
                      {title}
                    </Link>
                  </Fragment>
                ))}
                {'，一共 29 步。'}
              </p>
              <p>
                {rich(
                  '新装的零件是彩色的，螺丝和螺母是橙色的。左右都以佩戴者为准。第 17 步插卡前，请先跳到下方完成写固件。'
                )}
              </p>
              <p className={css.note}>{rich(`需要${TOOLS.join('、')}。`)}</p>
            </div>
          </div>
          <ol>
            {STEPS.map((work, i) => (
              <li
                key={work.title}
                id={`step-${i + 1}`}
                className={css.beat}
                data-beat=""
                style={length(motion.steps[i].seconds)}
              >
                <div className={css.words}>
                  <h3>
                    <span className={css.number}>{i + 1}</span>
                    {work.title}
                  </h3>
                  {work.need && <p className={css.need}>{rich(work.need)}</p>}
                  <Words work={work} />
                  {i === 16 && (
                    <p className={css.inlineJump}>
                      <a href="#firmware">→ 先跳去完成“写入系统与录像固件”</a>
                    </p>
                  )}
                  {i === 27 && (
                    <p className={css.inlineJump}>
                      <a href="#mobile-app">
                        → 接着装手机 App 并完成蓝牙 / Wi-Fi 联机验收
                      </a>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <div className={css.beat} data-beat="">
            <div className={css.words}>
              <h3>{DONE.title}</h3>
              <Words work={DONE} />
            </div>
          </div>
        </div>
      </section>

      <SoftwareGuide />

      <footer className={css.foot}>
        <p>
          DS52M56 完整版（2026 年 12 月 26 日更新）：固件与手机 App 已在仿真与虚拟
          Linux 下验证，待真机首测。
        </p>
        <a href="/writing/fisheye-head-recorder/licenses.txt">开源许可</a>
      </footer>
    </article>
  )
}
