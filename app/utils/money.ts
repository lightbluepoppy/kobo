/** 金額は円の整数で扱う（浮動小数にしない）。 */
export function formatYen(value: number, opts: { signed?: boolean } = {}): string {
  const n = Math.abs(Math.round(value))
  const body = `¥${new Intl.NumberFormat('ja-JP').format(n)}`
  if (!opts.signed || n === 0) return body
  return `${value < 0 ? '−' : '+'}${body}`
}

/** 大きい金額を「12.4万」のように短く出す（グラフの軸ラベル用）。 */
export function formatCompact(value: number): string {
  const n = Math.abs(value)
  if (n >= 10000) {
    const man = value / 10000
    return `${Number.isInteger(man) ? man : man.toFixed(1)}万`
  }
  return new Intl.NumberFormat('ja-JP').format(Math.round(value))
}

/** "2026-11-03" / "2026/11/03" → "11/03" */
export function shortDate(iso: string): string {
  const m = iso.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (!m) return iso
  return `${Number(m[2])}/${Number(m[3])}`
}
