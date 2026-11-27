/**
 * The index `step` places away from `index` among `total`, wrapping around at
 * both ends: after the last photo comes the first (spec 007, T5).
 */
export function stepIndex(index: number, step: number, total: number): number {
  return (((index + step) % total) + total) % total;
}
