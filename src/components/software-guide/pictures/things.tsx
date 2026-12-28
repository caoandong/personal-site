// Pictures of the real things. They are drawn from the 3D model of the recorder, by day and by night, 800 x 600 like the pictures.
import { Photo } from './kit'
import antenna from './antenna.webp'
import antennaNight from './antenna-night.webp'
import bank from './bank.webp'
import bankNight from './bank-night.webp'
import bankout from './bankout.webp'
import bankoutNight from './bankout-night.webp'
import board from './board.webp'
import boardNight from './board-night.webp'
import charge from './charge.webp'
import finger from './finger.webp'
import fingerNight from './finger-night.webp'
import firstStart from './first.webp'
import laptop from './laptop.webp'
import laptopNight from './laptop-night.webp'
import light from './light.webp'
import lightNight from './light-night.webp'
import off from './off.webp'
import reader from './reader.webp'
import readerNight from './reader-night.webp'
import slot from './slot.webp'
import slotNight from './slot-night.webp'

// what lies on the wooden table looks the same by day and by night
const THINGS = {
  antenna: [antenna, antennaNight],
  bank: [bank, bankNight],
  bankout: [bankout, bankoutNight],
  board: [board, boardNight],
  charge: [charge, charge],
  finger: [finger, fingerNight],
  first: [firstStart, firstStart],
  laptop: [laptop, laptopNight],
  light: [light, lightNight],
  off: [off, off],
  reader: [reader, readerNight],
  slot: [slot, slotNight],
} as const

export const Thing = ({
  name,
  dark,
  ...place
}: {
  readonly name: keyof typeof THINGS
  readonly dark: boolean
} & Omit<Parameters<typeof Photo>[0], 'src'>) => (
  <Photo src={THINGS[name][dark ? 1 : 0].src} {...place} />
)
