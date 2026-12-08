import { getDb } from '../utils/db'

type Month = { month: string; income: number; expense: number }
type Totals = { income: number | null; expense: number | null }

export default defineEventHandler((event) => {
  const q = getQuery(event)
  const db = getDb()

  const months = db
    .prepare(
      `select substr(date, 1, 7) as month,
              sum(case when amount > 0 then amount else 0 end) as income,
              sum(case when amount < 0 then -amount else 0 end) as expense
       from tx where transfer = 0 group by month order by month desc limit 24`,
    )
    .all() as Month[]

  const month = (q.month as string) || months[0]?.month || new Date().toISOString().slice(0, 7)

  const totals = (db
    .prepare(
      `select sum(case when amount > 0 then amount else 0 end) as income,
              sum(case when amount < 0 then -amount else 0 end) as expense
       from tx where transfer = 0 and substr(date, 1, 7) = ?`,
    )
    .get(month) as Totals) ?? { income: 0, expense: 0 }

  const categories = db
    .prepare(
      `select case when category = '' then '未分類' else category end as label,
              sum(-amount) as amount
       from tx
       where transfer = 0 and amount < 0 and substr(date, 1, 7) = ?
       group by label order by amount desc limit 8`,
    )
    .all(month) as { label: string; amount: number }[]

  const recent = db
    .prepare(
      `select date, title, amount, category, method from tx
       where transfer = 0 and substr(date, 1, 7) = ?
       order by date desc, rowid desc limit 6`,
    )
    .all(month) as { date: string; title: string; amount: number; category: string; method: string }[]

  const span = db
    .prepare(
      `select count(*) as count, min(date) as first, max(date) as last
       from tx where transfer = 0 and substr(date, 1, 7) = ?`,
    )
    .get(month) as { count: number; first: string | null; last: string | null }

  return {
    month,
    months: months.map(m => m.month),
    income: totals.income ?? 0,
    expense: totals.expense ?? 0,
    count: span.count,
    first: span.first,
    last: span.last,
    categories,
    recent,
  }
})
