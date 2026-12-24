export const clamp = (v: number, low = 0, high = 1): number =>
  Math.min(high, Math.max(low, v))
export const smooth = (v: number): number => {
  const x = clamp(v)
  return x * x * (3 - 2 * x)
}
export const mix = (a: number, b: number, amount: number): number =>
  a + (b - a) * amount
/** 0 to 1 while v goes from a to b */
export const span = (v: number, a: number, b: number): number =>
  clamp((v - a) / (b - a))
