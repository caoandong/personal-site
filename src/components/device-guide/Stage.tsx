import type { StaticImageData } from 'next/image'
import type { CSSProperties, ReactNode } from 'react'
import { Blocks, Text } from './Chapters'
import type { Chapter, Step } from './guide'
import guide from './guide.module.css'
import { html } from './html'
import css from './stage.module.css'

/** What stands there until the 3D model is loaded, for the light and the dark page. The model fills the middle of these pictures: 12 % of its size are left free on every side */
export interface Still {
  readonly day: StaticImageData
  readonly night: StaticImageData
}

/** A 3D picture that stays in the window while its texts pass. The program that draws it finds both by their data attributes */
export function Stage({
  name,
  label,
  still,
  children,
}: {
  name: string
  /** what the picture shows, for people who cannot see it */
  label: string
  still?: Still
  /** Beat and Steps */
  children: ReactNode
}) {
  return (
    <section className={css.stage} data-stage={name}>
      <div className={css.view} data-view="" role="img" aria-label={label}>
        {still && (
          <div
            className={css.still}
            style={
              {
                '--day': `url(${still.day.src})`,
                '--night': `url(${still.night.src})`,
              } as CSSProperties
            }
          />
        )}
      </div>
      <div className={css.story} data-story="">
        {children}
      </div>
    </section>
  )
}

/** One text beside the picture. While it stands there, the picture plays one scene */
export function Beat({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <div id={id} className={css.beat} data-beat="">
      <div>{children}</div>
    </div>
  )
}

/** The numbered steps of a guide, each with a scene of its own. The words look as they do in the chapters, and a line drawing stands below them.
 *  The finished picture of a step stands large in the place of the model, which shows nothing in this scene.
 *  What the guide says between two steps follows the words of the first one.
 *  If the steps belong to several chapters, the first step of each one carries its title and its address */
export function Steps({
  chapters,
  steps,
  of,
  drawn = [],
}: {
  /** the chapters that these steps belong to (divide(guide).assembly) */
  chapters: readonly Chapter[]
  steps: readonly Step[]
  /** only for this device, if the page shows several */
  of?: string
  /** numbers of the steps whose drawing says more than a model: it stands in the place of the model, like a picture */
  drawn?: readonly number[]
}) {
  const own = (id: string): string => (of ? `${id}-${of}` : id)
  const startOf = (number: number): Chapter | undefined =>
    chapters.length > 1
      ? chapters.find((chapter) => chapter.steps?.[0] === number)
      : undefined
  return (
    <ol className={css.steps} data-of={of}>
      {steps.map((step) => {
        const { number, title, html: words, drawing, picture, more } = step
        const chapter = startOf(number)
        const large = picture ?? (drawn.includes(number) ? drawing : undefined)
        const below = large === drawing ? '' : (drawing ?? '')
        return (
          <li
            key={number}
            id={own(`step-${number}`)}
            className={large ? `${css.beat} ${css.drawn}` : css.beat}
            data-beat=""
          >
            {chapter && <span id={own(chapter.id)} className={css.anchor} />}
            {large && <figure className={guide.text} {...html(large)} />}
            <div>
              {chapter && (
                <div className={css.chapter}>
                  <h2>{chapter.title}</h2>
                  <div className={guide.text}>
                    <Blocks blocks={chapter.blocks} />
                  </div>
                </div>
              )}
              <h3>
                <span className={guide.number}>{number}</span>
                <span {...html(title)} />
              </h3>
              <div
                className={`${guide.words} ${guide.text}`}
                {...html(words + below)}
              />
              {more && <Text blocks={more} />}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
