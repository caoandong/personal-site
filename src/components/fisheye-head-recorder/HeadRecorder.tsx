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
import { Camera, Plug, PlugBoard, Ports, Wiring } from './drawings'
import css from './head-recorder.module.css'
import type { Player } from './player'

const FILES = '/writing/fisheye-head-recorder/files'

const yuan = (value: number, digits = 0): string =>
  `¥${value.toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })}`

/** key sizes stand between stars in the text */
const rich = (text: string): ReactNode =>
  text
    .split('*')
    .map((piece, i) =>
      i % 2 ? (
        <strong key={i}>{piece}</strong>
      ) : (
        <Fragment key={i}>{piece}</Fragment>
      )
    )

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
            </Stagger>
          </div>
          {TOUR.map(({ title, text, note }) => (
            <div key={title} className={css.beat} data-beat="">
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
                {note && <p className={css.note}>{note}</p>}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={css.list}>
        <div>
          <h2>物料清单</h2>
          <p>{`一台 ${yuan(parts.total)}。`}</p>
          <p className={css.note}>
            {`价格按实际用量计算，2026\u00a0年 12\u00a0月 23\u00a0日查到，不含运费。螺丝和耗材按整包卖，第一台共需 ${yuan(parts.first)}，运费约 ${yuan(parts.shipping[0])} 到 ${yuan(parts.shipping[1])}。`}
          </p>
          <p className={css.note}>
            摄像头的价格是估计的，还没有问到。先只买一个摄像头和一个镜头，试过、量过，再买其余的。
          </p>
          <p className={css.note}>
            <a href={`${FILES}/shopping-list.csv`} download="采购清单.csv">
              完整清单
            </a>
            里有每样东西的厂家全名、详细规格和搜索词。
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

      <section className={css.before}>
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
              量过、试过以后再打印。
              <a
                href={`${FILES}/drawings.zip`}
                download="四鱼眼头戴记录仪_图纸.zip"
              >
                图纸包
              </a>
              里有 STL、STEP 和源文件。
            </p>
            <p>
              四个零件都用 PETG，平的一面朝下，不用支撑。层高 0.2&nbsp;mm，墙 4
              圈，填充 100%，一共约 {parts.print.hours} 小时。
            </p>
            <p>
              打好以后，每个 M3
              螺丝孔试插一颗螺丝，每个螺母槽试放一个螺母。螺丝插不进，就手拿
              3&nbsp;mm 钻头转着扩一下。
            </p>
            <p>固定电路板的小孔不要扩，扩大了螺丝就咬不住。</p>
            <p className={css.note}>
              要天天戴，改用 PA12 尼龙更结实，找打印店做一套估计 ¥340。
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
              四个摄像头和指示灯都接到集线器小板，再用一根数据线接到后面的单板电脑。充电宝经转接板供电。
            </p>
            <p>同名的焊在一起。买来的线颜色不统一，只认板子上印的字母。</p>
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
                新装的零件是彩色的，螺丝和螺母是橙色的。左右都以佩戴者为准。
              </p>
              <p className={css.note}>{`需要${TOOLS.join('、')}。`}</p>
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
                  {work.need && <p className={css.need}>{work.need}</p>}
                  <Words work={work} />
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

      <footer className={css.foot}>
        <p>目前只完成了设计和仿真，还没有打印和实测。</p>
        <a href="/writing/fisheye-head-recorder/licenses.txt">开源许可</a>
      </footer>
    </article>
  )
}
