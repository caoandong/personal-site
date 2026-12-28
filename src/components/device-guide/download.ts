import { statSync } from 'node:fs'
import { join } from 'node:path'
import type { Download } from './Contents'

/** Looks up the size of a file of public/ while the page is built. Only for server components */
export const download = (href: string): Download => ({
  href,
  size: statSync(join(process.cwd(), 'public', href), {
    throwIfNoEntry: false,
  })?.size,
})
