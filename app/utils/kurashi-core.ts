/**
 * 暮らしのお金（kurashi）のコマンド定義。**唯一の実装**。
 *
 * - サーバー: SQLite から読んだ明細を渡す（server/utils/kurashi.ts）
 * - ブラウザの静的デモ: 書き出した JSON を渡す（app/composables/useDemoConsole.ts）
 *
 * どちらも同じ関数を通るので、画面のデモと実物で出力がずれない。
 */
import { formatYen, shortDate } from './money'

export type Tx = {
  date: string
  title: string
  amount: number
  category?: string | null
  memo?: string | null
  transfer?: number | null
}

export type Command = {
  name: string
  usage: string
  summary: string
  /** 引数の補完候補（index は 0 始まり） */
  complete?: (index: number) => string[]
  run: (args: string[]) => string
}

const yen = (n: number) => formatYen(n)

/** 日本語は2桁ぶんの幅なので、見た目の桁数で揃える */
const widthOf = (s: string) =>
  [...s].reduce((w, ch) => w + (/[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6]/.test(ch) ? 2 : 1), 0)

const pad = (s: string, n: number) => (widthOf(s) >= n ? s : s + ' '.repeat(n - widthOf(s)))

export function commandsFor(getTx: () => Tx[]): Command[] {
  const live = () => getTx().filter(t => !t.transfer)

  const months = () => [...new Set(live().map(t => t.date.slice(0, 7)))].sort()

  const resolveMonth = (arg?: string): string => {
    const all = months()
    const latest = all[all.length - 1] ?? ''
    if (!arg) return latest
    if (/^\d{4}-\d{2}$/.test(arg)) return arg
    const num = Number(arg.replace(/[^\d]/g, '').slice(-2))
    const hit = all.filter(m => Number(m.slice(5, 7)) === num).pop()
    return hit ?? latest
  }

  const categoriesOf = (month: string, limit?: number) => {
    const acc = new Map<string, { amount: number; n: number }>()
    for (const t of live()) {
      if (t.amount >= 0 || t.date.slice(0, 7) !== month) continue
      const key = t.category || '未分類'
      const cur = acc.get(key) ?? { amount: 0, n: 0 }
      cur.amount += -t.amount
      cur.n += 1
      acc.set(key, cur)
    }
    const rows = [...acc.entries()]
      .map(([label, v]) => ({ label, ...v }))
      .sort((a, b) => b.amount - a.amount)
    return limit ? rows.slice(0, limit) : rows
  }

  const list: Command[] = [
    {
      name: 'help',
      usage: 'help',
      summary: 'コマンド一覧を出す',
      run: () => [
        'kurashi — 暮らしのお金を端末から見る',
        '',
        ...list.map(c => `  ${pad(c.usage, 26)} ${c.summary}`),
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
        const rows = live().filter(t => t.date.slice(0, 7) === month)
        if (!rows.length) return `${month}: データがありません`
        const income = rows.filter(r => r.amount > 0).reduce((s, r) => s + r.amount, 0)
        const expense = rows.filter(r => r.amount < 0).reduce((s, r) => s - r.amount, 0)
        const dates = rows.map(r => r.date).sort()
        const balance = income - expense
        return [
          `${month}（${shortDate(dates[0] ?? '')}–${shortDate(dates[dates.length - 1] ?? '')} / ${rows.length}件）`,
          `  収入  ${yen(income)}`,
          `  支出  ${yen(expense)}`,
          `  収支  ${balance < 0 ? '−' : '+'}${yen(Math.abs(balance))}`,
        ].join('\n')
      },
    },
    {
      name: 'top',
      usage: 'top [件数] [月]',
      summary: '支出の多いカテゴリ',
      complete: i => (i === 0 ? ['3', '5', '10'] : months().slice(-12).reverse()),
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
        const acc = new Map<string, number>()
        for (const t of live()) {
          if (t.amount >= 0) continue
          const m = t.date.slice(0, 7)
          acc.set(m, (acc.get(m) ?? 0) - t.amount)
        }
        const all = [...acc.entries()].sort((a, b) => a[0].localeCompare(b[0]))
        const rows = all.slice(-n)
        if (!rows.length) return 'データがありません'
        const max = Math.max(...rows.map(r => r[1]))
        const width = 20
        return rows
          .map(([month, amount]) => {
            const filled = Math.max(1, Math.round((amount / max) * width))
            return `  ${month}  ${'█'.repeat(filled)}  ${yen(amount)}`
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
        const rows = live()
          .filter(t => t.date.slice(0, 7) === month)
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 20)
        if (!rows.length) return `${month}: 明細がありません`
        return [
          `${month} 明細（新しい20件）`,
          ...rows.map(r =>
            `  ${shortDate(r.date)}  ${pad(r.title.slice(0, 22), 22)}  ${pad(r.category ?? '', 8)} ${r.amount < 0 ? '-' : '+'}${yen(Math.abs(r.amount))}`),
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
        const rows = live()
          .filter(t => (t.title ?? '').includes(q) || (t.memo ?? '').includes(q))
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 20)
        if (!rows.length) return `「${q}」に一致する明細はありません`
        return [
          `「${q}」${rows.length}件`,
          ...rows.map(r => `  ${shortDate(r.date)}  ${pad(r.title.slice(0, 24), 24)} ${r.amount < 0 ? '-' : '+'}${yen(Math.abs(r.amount))}`),
        ].join('\n')
      },
    },
  ]
  return list
}
