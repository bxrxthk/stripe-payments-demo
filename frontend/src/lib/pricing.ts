/** Demo sales tax shown in the bag before checkout; the server computes the real figure. */
export const TAX_RATE_BPS = 800

export function estimateTax(subtotal: number, rateBps = TAX_RATE_BPS): number {
  return Math.round((subtotal * rateBps) / 10_000)
}
