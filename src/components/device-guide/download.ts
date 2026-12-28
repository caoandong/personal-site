import type { Download } from './Contents'
import SIZES from './data/files.json'

/** A file of public/ to download. Its size comes with the texts, so that a page doesn't have to read files */
export const download = (href: keyof typeof SIZES): Download => ({
  href,
  size: SIZES[href],
})
