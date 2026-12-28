import { Jump } from '@/components/software-guide/Jump'
import { SoftwareDownload } from '@/components/software-guide/SoftwareGuide'
import css from './bar.module.css'

const PLACES = [
  ['software', '装软件'],
  ['parts', '零件'],
  ['step-1', '组装'],
  ['verify', '验收'],
  ['use', '使用'],
  ['develop', '改程序'],
] as const

/** What the bar holds between back and light or dark: ways to the main parts, and the file for an agent */
export const Bar = () => (
  <>
    <nav className={css.places} aria-label="章节跳转">
      {PLACES.map(([id, name]) => (
        <Jump key={id} to={id}>
          {name}
        </Jump>
      ))}
    </nav>
    <div className={css.file}>
      <SoftwareDownload />
    </div>
  </>
)
