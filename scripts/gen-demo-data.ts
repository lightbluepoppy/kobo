#!/usr/bin/env bun
/**
 * ダミー明細を作る（ポートフォリオ用）。実データには触らない。
 *
 *   bun scripts/gen-demo-data.ts                 # 2022-01 〜 2026-12 を ~/.kurashi/demo.db に
 *   bun scripts/gen-demo-data.ts --from 2024-01 --to 2026-12 --out /tmp/x.db
 *
 * 同じ引数なら同じ結果になるよう、乱数はシード固定。
 */
import Database from 'better-sqlite3'
import { mkdirSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve, dirname } from 'node:path'

// ---- 引数 ----
const argv = process.argv.slice(2)
const argOf = (name: string, fallback: string) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 && argv[i + 1] ? argv[i + 1]! : fallback
}
const FROM = argOf('from', '2022-01')
const TO = argOf('to', '2026-12')
const OUT = argOf('out', resolve(homedir(), '.kurashi', 'demo.db'))
const SEED = Number(argOf('seed', '20261208'))

// ---- 決定的な乱数 ----
function mulberry32(a: number) {
  return () => {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rnd = mulberry32(SEED)
const int = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min
const pick = <T>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)]!
/** 山と谷のある金額（季節係数） */
const around = (base: number, spread: number) => Math.round((base * (1 + (rnd() - 0.5) * spread)) / 10) * 10

// ---- 期間 ----
const [fy, fm] = FROM.split('-').map(Number) as [number, number]
const [ty, tm] = TO.split('-').map(Number) as [number, number]
const months: string[] = []
for (let y = fy, m = fm; y < ty || (y === ty && m <= tm); m === 12 ? (y++, (m = 1)) : m++) {
  months.push(`${y}-${String(m).padStart(2, '0')}`)
}
if (months.length > 240) throw new Error('期間が長すぎます')

// ---- 明細の作り ----
type Row = {
  id: string
  date: string
  title: string
  amount: number
  category: string
  subcategory: string
  method: string
  memo: string
  transfer: number
}
const rows: Row[] = []
let seq = 0
/** 今日より先の日付は作らない（進行中の月が未来の明細で埋まらないように） */
const TODAY = new Date().toISOString().slice(0, 10)
const push = (month: string, day: number, title: string, amount: number, category: string, method: string, transfer = 0, sub = '') => {
  const last = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()
  const d = Math.min(Math.max(day, 1), last)
  const date = `${month}-${String(d).padStart(2, '0')}`
  if (date > TODAY) return
  seq += 1
  rows.push({
    id: `demo-${String(seq).padStart(6, '0')}`,
    date,
    title,
    amount,
    category,
    subcategory: sub,
    method,
    memo: '',
    transfer,
  })
}

const SHOPS = ['スーパーマルエツ', 'セブン-イレブン', 'まいばすけっと', 'ライフ', 'ドラッグストア', '業務スーパー', '成城石井']
const CAFES = ['スターバックス', 'ドトール', 'タリーズ', 'コメダ珈琲']
const TRAINS = ['JR東日本', '東京メトロ', '小田急線', '京王線']
const DINING = ['サイゼリヤ', '吉野家', '大戸屋', '回転寿司', 'ラーメン店', '居酒屋']
const SUBS = [
  { title: 'NETFLIX.COM', amount: -1490, cat: '趣味・娯楽', day: 12 },
  { title: 'Spotify', amount: -1080, cat: '趣味・娯楽', day: 8 },
  { title: 'Amazon Prime', amount: -600, cat: '趣味・娯楽', day: 20 },
  { title: 'iCloud+', amount: -400, cat: '通信費', day: 5 },
  { title: 'OpenAI, ChatGPT Plus', amount: -3000, cat: '教養・教育', day: 3 },
]

const SALARY_BASE = 268_000

for (const month of months) {
  const m = Number(month.slice(5, 7))
  const year = Number(month.slice(0, 4))
  const isWinter = [12, 1, 2].includes(m)
  const isSummer = [7, 8, 9].includes(m)
  const raise = year >= 2025 ? 1.04 : 1 // 昇給を1回だけ入れる

  // 収入
  push(month, 25, '給与 カ)サンプル商事', Math.round((SALARY_BASE * raise) / 10) * 10, '給与', 'みずほ銀行')
  if ([6, 12].includes(m)) {
    push(month, 10, '賞与 カ)サンプル商事', Math.round((SALARY_BASE * 1.6 * raise) / 100) * 100, '給与', 'みずほ銀行')
  }

  // 固定費
  push(month, 27, '家賃', -78_000, '住まい', 'みずほ銀行')
  push(month, 27, '管理費', -8_000, '住まい', 'みずほ銀行')
  push(month, isWinter ? 15 : 20, '東京電力', -(isWinter ? around(9_200, 0.35) : isSummer ? around(6_400, 0.3) : around(4_100, 0.2)), '水道・光熱費', 'みずほ銀行')
  push(month, 12, '東京ガス', -(isWinter ? around(5_800, 0.35) : around(2_600, 0.25)), '水道・光熱費', 'みずほ銀行')
  push(month, 8, '東京水道局', -around(3_400, 0.15), '水道・光熱費', 'みずほ銀行')
  push(month, 26, 'NTTドコモ', -7_480, '通信費', '三井住友カード')
  push(month, 26, 'NURO 光', -5_200, '通信費', '三井住友カード')
  push(month, 27, 'NHK', -1_395, '通信費', 'みずほ銀行')

  // サブスク
  for (const s of SUBS) push(month, s.day, s.title, s.amount, s.cat, '三井住友カード')

  // 食費（週3〜5回）
  for (let w = 0; w < 4; w++) {
    const times = int(3, 5)
    for (let i = 0; i < times; i++) {
      push(month, 1 + w * 7 + int(0, 6), pick(SHOPS), -around(isWinter ? 2_800 : 2_400, 0.6), '食費', '三井住友カード')
    }
  }
  for (let i = 0; i < int(2, 6); i++) push(month, int(1, 28), pick(CAFES), -int(380, 780), '食費', '楽天カード')
  for (let i = 0; i < int(1, 4); i++) push(month, int(1, 28), pick(DINING), -around(1_900, 0.7), '食費', '楽天カード')

  // 日用品・交通・交際
  for (let i = 0; i < int(2, 4); i++) push(month, int(1, 28), 'マツモトキヨシ', -around(1_600, 0.7), '日用品', '楽天カード')
  for (let i = 0; i < int(12, 20); i++) push(month, int(1, 28), pick(TRAINS), -int(140, 420), '交通費', 'PASMO')
  if (rnd() < 0.8) push(month, int(5, 25), '定期券', -12_400, '交通費', 'みずほ銀行')
  for (let i = 0; i < int(0, 2); i++) push(month, int(1, 28), '飲み会', -around(4_500, 0.6), '交際費', '三井住友カード')

  // 衣服・趣味・教育
  if ([3, 4, 9, 10, 12].includes(m) || rnd() < 0.2) {
    push(month, int(1, 28), pick(['ユニクロ', '無印良品', 'ABCマート', 'ZOZOTOWN']), -around(6_800, 0.8), '衣服・美容', '楽天カード')
  }
  if (rnd() < 0.35) push(month, int(1, 28), pick(['Amazon', 'ヨドバシカメラ', '楽天市場']), -around(7_500, 1.2), '趣味・娯楽', '楽天カード')
  if (rnd() < 0.25) push(month, int(1, 28), pick(['書籍', 'Kindle', 'Udemy']), -around(2_600, 0.9), '教養・教育', '楽天カード')

  // 医療（まれに）
  if (rnd() < 0.22) push(month, int(1, 28), pick(['クリニック', '歯科', '薬局']), -around(3_200, 0.9), '健康・医療', '三井住友カード')

  // 特別な支出（旅行・家電）
  if ([8, 12].includes(m)) {
    push(month, int(10, 20), pick(['JTB', 'じゃらん', 'エクスペディア']), -around(42_000, 0.6), '特別な支出', '三井住友カード')
  }
  if (rnd() < 0.12) push(month, int(1, 28), pick(['ビックカメラ', 'ヨドバシカメラ']), -around(28_000, 0.8), '特別な支出', '三井住友カード')

  // 振替（集計から外れる行。カード引き落としの実体）
  push(month, 27, 'カード引き落とし', -around(120_000, 0.4), '振替', 'みずほ銀行', 1)
  push(month, 10, 'ATM 出金', -30_000, '振替', 'みずほ銀行', 1)
}

// ---- 出力 ----
mkdirSync(dirname(OUT), { recursive: true })
rmSync(OUT, { force: true })
const db = new Database(OUT)
db.exec(`
  create table if not exists tx (
    id text primary key,
    date text not null,
    title text not null,
    amount integer not null,
    category text,
    subcategory text,
    method text,
    memo text,
    transfer integer default 0
  );
  create index if not exists tx_date on tx(date);
`)
const insert = db.prepare('insert or replace into tx (id,date,title,amount,category,subcategory,method,memo,transfer) values (@id,@date,@title,@amount,@category,@subcategory,@method,@memo,@transfer)')
const insertMany = db.transaction((items: Row[]) => { for (const r of items) insert.run(r) })
insertMany(rows)

const stat = db.prepare(`select count(*) as n, sum(transfer=1) as transfers, min(date) as first, max(date) as last from tx`).get() as { n: number; transfers: number; first: string; last: string }
const monthsCount = db.prepare(`select count(distinct substr(date,1,7)) as m from tx`).get() as { m: number }
db.close()

console.log(`${OUT}`)
console.log(`  ${stat.n} 件 / ${monthsCount.m} か月 / ${stat.first} 〜 ${stat.last}`)
console.log(`  うち振替 ${stat.transfers} 件（集計対象外）`)
console.log(`  シード ${SEED}（同じ引数なら同じ結果）`)
