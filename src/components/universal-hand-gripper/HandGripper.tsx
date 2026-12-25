'use client'

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useTheme } from 'next-themes'
import { Stagger } from '@/components/AnimateIn'
import { BackButton } from '@/components/BackButton'
import { ThemeToggle } from '@/components/ThemeToggle'
import { ARMS, STEPS, TOUR } from './copy'
import parts from './data/parts.json'
import css from './hand-gripper.module.css'
import type { Player } from './player'
import { NAMES, TOOLS, type Tool } from './tools'

/** The chosen arm lives in the address (?arm=yam), so a link or a reload shows the same tool. */
const listeners = new Set<() => void>()
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  window.addEventListener('popstate', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('popstate', listener)
  }
}
const chosen = (): Tool => {
  const asked = new URLSearchParams(window.location.search).get('arm')
  return TOOLS.find((tool) => tool === asked) ?? 'piper'
}
const choose = (tool: Tool): void => {
  const { pathname } = window.location
  window.history.replaceState(
    null,
    '',
    tool === 'piper' ? pathname : `${pathname}?arm=${tool}`
  )
  for (const listener of listeners) listener()
}

const yuan = (value: number, digits = 0): string => `¥${value.toFixed(digits)}`

export function HandGripper() {
  const tool = useSyncExternalStore(subscribe, chosen, (): Tool => 'piper')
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
  useLayoutEffect(() => player?.show(tool), [player, tool])
  useLayoutEffect(
    () => player?.night(resolvedTheme === 'dark'),
    [player, resolvedTheme]
  )

  const list = parts[tool]
  return (
    <article className={css.page} lang="zh-CN">
      <header className={css.bar}>
        <BackButton fallback="/">
          <span>←</span>
          <span>返回</span>
        </BackButton>
        <fieldset className={css.arms}>
          <legend>机械臂型号</legend>
          {TOOLS.map((id) => (
            <label key={id} className={id === tool ? css.chosen : undefined}>
              <input
                type="radio"
                name="arm"
                value={id}
                checked={id === tool}
                onChange={() => choose(id)}
              />
              <span>{NAMES[id]}</span>
            </label>
          ))}
        </fieldset>
        <ThemeToggle />
      </header>

      <section ref={tour} className={css.stage}>
        <div
          className={css.view}
          data-view=""
          role="img"
          aria-label="夹爪的三维模型，可以拖动旋转"
        >
          <div className={css.still} hidden={tool !== 'piper'} />
        </div>
        <div className={css.story} data-story="">
          <div className={css.beat} data-beat="">
            <Stagger>
              <h1>通用手持夹爪</h1>
              <p>
                用手采集机器人的训练数据。
                <span className={css.keep}>换个爪头，</span>就能配另一款机械臂。
              </p>
            </Stagger>
          </div>
          {TOUR.map(({ title, text }) => (
            <div key={title} className={css.beat} data-beat="">
              <div>
                <h2>{title}</h2>
                <p>{text(ARMS[tool])}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className={css.list}>
        <div>
          <h2>物料清单</h2>
          <p>{`一套 ${yuan(list.total)}，含打印费。`}</p>
          <p className={css.note}>
            {`价格按实际用量计算，2026\u00a0年 12\u00a0月 23\u00a0日和 24\u00a0日查自淘宝、天猫和 1688，不含运费。螺丝按整包卖，第一套共需 ${yuan(list.packs)}。`}
          </p>
          <p className={css.note}>
            {
              '塑料件找代打店打印，不用自己买耗材。打印费按每克 0.20\u00a0元的标价估算，还没有店家报价。'
            }
          </p>
          <p className={css.note}>
            {`机械臂上也要装同款相机和夹指，两边读到的力才能对上。另需 ${yuan(list.kit)}。`}
          </p>
          <p className={css.note}>
            {'换成 '}
            <a
              href="https://item.taobao.com/item.htm?id=709972328033"
              target="_blank"
              rel="noreferrer"
            >
              1080p 相机
            </a>
            {`，一套只要 ${yuan(list.cheap)}，但快速移动时画面更模糊。`}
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
            {list.rows.map((row) => (
              <tr key={`${row.name} ${row.spec}`}>
                <th scope="row">
                  <a href={row.link} target="_blank" rel="noreferrer">
                    {row.name}
                  </a>
                </th>
                <td className={css.spec}>{row.spec}</td>
                <td className={css.count}>{row.qty}</td>
                <td className={css.price}>{yuan(row.yuan, 2)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={3}>
                合计
              </th>
              <td className={css.price}>{yuan(list.total, 2)}</td>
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
              <p>
                {
                  '需要 1.5、2、2.5\u00a0mm 内六角扳手，1.8\u00a0mm 钻头，斜口钳，细砂纸，剪刀，以及少量快干胶、硅脂和 50\u00a0cm 白色 1.75\u00a0mm 耗材（请代打店附送）。'
                }
              </p>
            </div>
          </div>
          <ol>
            {STEPS[tool].map(({ title, text }) => (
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
        <p>目前只完成了设计和仿真，还没有打印和实测。</p>
        <a href="/writing/universal-hand-gripper/licenses.txt">开源许可</a>
      </footer>
    </article>
  )
}
