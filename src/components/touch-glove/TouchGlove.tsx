'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTheme } from 'next-themes'
import { Stagger } from '@/components/AnimateIn'
import { BackButton } from '@/components/BackButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { STEPS, TOUR } from './copy'
import parts from './data/parts.json'
import type { Player } from './player'
import css from './touch-glove.module.css'

const yuan = (value: number, digits = 0): string => `¥${value.toFixed(digits)}`

export function TouchGlove() {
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
        <BackButton fallback="/">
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
          aria-label="手套的三维模型，可以拖动旋转"
        >
          <div className={css.still} />
        </div>
        <div className={css.story} data-story="">
          <div className={css.beat} data-beat="">
            <Stagger>
              <h1>触觉手套</h1>
              <p>记录手碰到了哪里，用了多大的力。</p>
            </Stagger>
          </div>
          {TOUR.map(({ title, text }) => (
            <div key={title} className={css.beat} data-beat="">
              <div>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={css.list}>
        <div>
          <h2>物料清单</h2>
          <p>{`一只约 ${yuan(parts.total)}。`}</p>
          <p className={css.note}>
            {
              '价格是 2026\u00a0年 12\u00a0月 23\u00a0日和 24\u00a0日查的，按能买到的最少数量计算。三种电路板用嘉立创的免费打样券，没有券要多付 ¥350。打印件按每克 ¥0.2\u00a0的标价估算，还没有询价。'
            }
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
            {parts.rows.map(({ name, spec, qty, yuan: pay, link }) => (
              <tr key={`${name} ${spec}`}>
                <th scope="row">
                  {link ? (
                    <a href={link} target="_blank" rel="noreferrer">
                      {name}
                    </a>
                  ) : (
                    name
                  )}
                </th>
                <td className={css.spec}>{spec}</td>
                <td className={css.count}>{qty}</td>
                <td className={css.price}>{yuan(pay, 2)}</td>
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

      <section ref={build} className={css.stage}>
        <div
          className={css.view}
          data-view=""
          role="img"
          aria-label="装配动画，可以拖动旋转"
        />
        <div className={css.story} data-story="">
          <div className={css.beat} data-beat="">
            <div>
              <h2>装配</h2>
              <p>需要电烙铁、焊锡、助焊剂、镊子、剪刀、直尺和针线。</p>
            </div>
          </div>
          <ol>
            {STEPS.map(({ title, text }) => (
              <li key={title} className={css.beat} data-beat="">
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <footer className={css.foot}>
        <p>
          目前只完成了设计和仿真，还没有制作和实测，电路板的程序也还没有写。
        </p>
      </footer>
    </article>
  )
}
