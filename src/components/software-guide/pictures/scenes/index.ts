import type { Scene } from '../kit'
import { app } from './app'
import { card } from './card'
import { check } from './check'
import { computer } from './computer'
import { develop } from './develop'
import { firstStart } from './first-start'
import { install } from './install'
import { later } from './later'

/** the picture of every step, by the key of the step */
export const SCENES: Readonly<Record<string, Scene>> = {
  ...computer,
  ...card,
  ...firstStart,
  ...install,
  ...app,
  ...check,
  ...later,
  ...develop,
}
