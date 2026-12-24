export const clamp = (v: number, low = 0, high = 1): number =>
  Math.min(high, Math.max(low, v))
export const smooth = (v: number): number => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
/** arrives gently */
export const settle = (v: number): number => 1 - (1 - clamp(v)) ** 2.4
export const mix = (a: number, b: number, amount: number): number =>
  a + (b - a) * amount
/** 0 to 1 while v goes from a to b */
export const span = (v: number, a: number, b: number): number =>
  clamp((v - a) / (b - a))

/** opening of the jaws while they open and close by themselves, 0 to 1. Starts half open, rests at both ends */
export const breathe = (seconds: number): number => {
  const beat = (seconds / 4.6 + 0.25) % 1
  const wave = beat < 0.5 ? beat * 2 : 2 - beat * 2
  return smooth(span(wave, 0.12, 0.88))
}
