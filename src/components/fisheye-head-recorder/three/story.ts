import { clamp } from './ease'

/** A story is a row of scenes. Scene i plays while q runs from 2i to 2i + 1, and turns into the next one until 2i + 2. */
export interface Story {
  readonly scenes: number
  /** puts everything where it belongs. True: the picture keeps moving on its own */
  readonly show: (q: number, seconds: number) => boolean
  readonly stop?: () => void
}

/** progress inside scene i */
export const playing = (q: number, i: number): number => clamp(q - 2 * i)

/** the scene that q lies in and how far it has turned into the next one */
export const place = (
  q: number,
  scenes: number
): { readonly scene: number; readonly next: number; readonly pass: number } => {
  const scene = clamp(Math.floor(q / 2), 0, scenes - 1)
  const next = Math.min(scenes - 1, scene + 1)
  return { scene, next, pass: next === scene ? 0 : clamp(q - 2 * scene - 1) }
}
