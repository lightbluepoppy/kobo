/**
 * 端末（CLI）とブラウザのコンソールが共有するコマンド定義。
 * ここが唯一の実装で、CLI は直接 DB を、Web は /api/exec 経由で同じものを呼ぶ。
 * シェルは介さない（受け付けるのはこの一覧だけ）。
 */
import { getDb } from './db'
import { formatYen, shortDate } from '../../app/utils/money'

export type Command = {
  name: string
  usage: string
  summary: string
  /** 引数の補完候補（index は 0 始まり） */
  complete?: (index: number) => string[]
  run: (args: string[]) => string
}

const yen = (n: number) => formatYen(n)

function months(): string[] {
  const rows = getDb()
    .prepare(`select distinct substr(date,1,7) as m from tx order by m`)
    .all() as { m: string }[]
  return rows.map(r => r.m)
}

function resolveMonth(arg?: string): string {
  const all = months()
  const latest = all[all.length - 1] ?? ''
  if (!arg) return latest
  if (/^\d{4}-\d{2}$/.test(arg)) return arg
  // 「11」「2026/11」も受ける
  const num = Number(arg.replace(/[^\d]/g, '').slice(-2))
  const hit = all.filter(m => Number(m.slice(5, 7)) === num).pop()
  return hit ?? latest
}

/** 日本語は2桁ぶんの幅なので、見た目の桁数で揃える */
const widthOf = (s: string) =>
  [...s].reduce((w, ch) => w + (/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(ch) ? 2 : 1), 0)

const pad = (s: string, n: number) => (widthOf(s) >= n ? s : s + ' '.repeat(n - widthOf(s)))

function categoriesOf(month: string, limit?: number) {
  const rows = getDb()
    .prepare(
      `select coalesce(category,'未分類') as label, sum(-amount) as amount, count(*) as n
       from tx where transfer = 0 and amount < 0 and substr(date,1,7) = ?
       group by label order by amount desc`,
    )
    .all(month) as { label: string; amount: number; n: number }[]
  return limit ? rows.slice(0, limit) : rows
}

export const kurashiCommands: Command[] = [
  {
    name: 'help',
    usage: 'help',
    summary: 'コマンド一覧を出す',
    run: () => [
      'kurashi — 暮らしのお金を端末から見る',
      '',
      ...kurashiCommands.map(c => `  ${pad(c.usage, 26)} ${c.summary}`),
      '',
      '  金額は円の整数。振替（カード引き落とし等）は集計から除く。',
    ].join('\n'),
  },
  {
    name: 'summary',
    usage: 'summary [月]',
    summary: 'その月の収入・支出・収支',
    complete: () => months().slice(-12).reverse(),
    run: (args) => {
      const month = resolveMonth(args[0])
      const rows = getDb()
        .prepare(
          `select sum(case when amount > 0 then amount else 0 end) as income,
                  sum(case when amount < 0 then -amount else 0 end) as expense,
                  count(*) as n, min(date) as first, max(date) as last
           from tx where transfer = 0 and substr(date,1,7) = ?`,
        )
        .get(month) as { income: number; expense: number; n: number; first: string | null; last: string | null }

      if (!rows?.n) return `${month}: データがありません`
      const balance = (rows.income ?? 0) - (rows.expense ?? 0)
      return [
        `${month}（${shortDate(rows.first ?? '')}–${shortDate(rows.last ?? '')} / ${rows.n}件）`,
        `  収入  ${yen(rows.income ?? 0)}`,
        `  支出  ${yen(rows.expense ?? 0)}`,
        `  収支  ${balance < 0 ? '−' : '+'}${yen(Math.abs(balance))}`,
      ].join('\n')
    },
  },
  {
    name: 'top',
    usage: 'top [件数] [月]',
    summary: '支出の多いカテゴリ',
    complete: (i) => (i === 0 ? ['3', '5', '10'] : months().slice(-12).reverse()),
    run: (args) => {
      const n = Number(args[0]) || 5
      const month = resolveMonth(args[1])
      const rows = categoriesOf(month, n)
      if (!rows.length) return `${month}: 支出がありません`
      const width = Math.max(...rows.map(r => r.label.length))
      return [`${month} 支出の多い順`, ...rows.map(r => `  ${pad(r.label, width)}  ${yen(r.amount)}  (${r.n}件)`)].join('\n')
    },
  },
  {
    name: 'trend',
    usage: 'trend [本数]',
    summary: '月ごとの支出（棒グラフ）',
    complete: () => ['6', '12'],
    run: (args) => {
      const n = Number(args[0]) || 12
      const rows = getDb()
        .prepare(
          `select substr(date,1,7) as month, sum(-amount) as amount
           from tx where transfer = 0 and amount < 0
           group by month order by month desc limit ?`,
        )
        .all(n) as { month: string; amount: number }[]
      if (!rows.length) return 'データがありません'
      const max = Math.max(...rows.map(r => r.amount ?? 0))
      const width = 20
      return rows
        .reverse()
        .map((r) => {
          const filled = Math.max(1, Math.round(((r.amount ?? 0) / max) * width))
          return `  ${r.month}  ${'█'.repeat(filled)}  ${yen(r.amount ?? 0)}`
        })
        .join('\n')
    },
  },
  {
    name: 'list',
    usage: 'list [月]',
    summary: 'その月の明細（新しい順）',
    complete: () => months().slice(-12).reverse(),
    run: (args) => {
      const month = resolveMonth(args[0])
      const rows = getDb()
        .prepare(
          `select date, title, amount, coalesce(category,'') as category
           from tx where transfer = 0 and substr(date,1,7) = ?
           order by date desc, id desc limit 20`,
        )
        .all(month) as { date: string; title: string; amount: number; category: string }[]
      if (!rows.length) return `${month}: 明細がありません`
      return [
        `${month} 明細（新しい20件）`,
        ...rows.map(r =>
          `  ${shortDate(r.date)}  ${pad(r.title.slice(0, 22), 22)}  ${pad(r.category, 8)} ${r.amount < 0 ? '-' : '+'}${yen(Math.abs(r.amount))}`),
      ].join('\n')
    },
  },
  {
    name: 'search',
    usage: 'search <語>',
    summary: '内容に語を含む明細を探す',
    run: (args) => {
      const q = args.join(' ').trim()
      if (!q) return 'search <語> — 探したい語を入れてください'
      const rows = getDb()
        .prepare(
          `select date, title, amount from tx
           where transfer = 0 and (title like ? or memo like ?)
           order by date desc limit 20`,
        )
        .all(`%${q}%`, `%${q}%`) as { date: string; title: string; amount: number }[]
      if (!rows.length) return `「${q}」に一致する明細はありません`
      return [
        `「${q}」${rows.length}件`,
        ...rows.map(r => `  ${shortDate(r.date)}  ${pad(r.title.slice(0, 24), 24)} ${r.amount < 0 ? '-' : '+'}${yen(Math.abs(r.amount))}`),
      ].join('\n')
    },
  },
]

export function commandNames(): { name: string; usage: string; summary: string }[] {
  return kurashiCommands.map(c => ({ name: c.name, usage: c.usage, summary: c.summary }))
}

export function completeFor(name: string, index: number): string[] {
  return kurashiCommands.find(c => c.name === name)?.complete?.(index) ?? []
}
