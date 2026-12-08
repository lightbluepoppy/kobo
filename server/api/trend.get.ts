import { getDb } from '../utils/db'

type Row = { month: string; amount: number }

export default defineEventHandler(() => {
  const db = getDb()
  const rows = db
    .prepare(
      `select substr(date, 1, 7) as month, sum(-amount) as amount
       from tx where transfer = 0 and amount < 0
       group by month order by month`,
    )
    .all() as Row[]

  if (!rows.length) return []

  // 取引の無い月を 0 で埋めて、月を連続させる（グラフを滑らかにスクロールさせるため）
  const byMonth = new Map(rows.map(r => [r.month, r.amount ?? 0]))
  const [sy, sm] = rows[0]!.month.split('-').map(Number) as [number, number]
  const [ey, em] = rows[rows.length - 1]!.month.split('-').map(Number) as [number, number]

  const months: string[] = []
  let y = sy
  let m = sm
  for (let guard = 0; guard < 480; guard++) {
    months.push(`${y}-${String(m).padStart(2, '0')}`)
    if (y === ey && m === em) break
    m += 1
    if (m > 12) {
      m = 1
      y += 1
    }
  }

  return months.map(month => ({
    month,
    label: `${Number(month.slice(5, 7))}月`,
    amount: byMonth.get(month) ?? 0,
  }))
})
