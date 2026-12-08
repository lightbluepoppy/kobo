/**
 * CSV → 正規化。マネーフォワード ME の書き出しを主対象にし、
 * 列名が見つからない場合は「日付・金額・内容」だけで読めるようにする。
 */
import { createHash } from 'node:crypto'

export type Row = {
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

export function decodeCsv(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(bytes)
  // 文字化け（置換文字）が多いときは Shift_JIS として読み直す
  const broken = (utf8.match(/\uFFFD/g) || []).length
  if (broken > 3) return new TextDecoder('shift_jis').decode(bytes)
  return utf8
}

function splitLine(line: string): string[] {
  const out: string[] = []
  let cur = ''
  let q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) {
      if (c === '"' && line[i + 1] === '"') { cur += '"'; i++ }
      else if (c === '"') q = false
      else cur += c
    } else if (c === '"') q = true
    else if (c === ',') { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out
}

function toIso(raw: string, yearHint?: number): string | null {
  const s = raw.trim().replace(/"/g, '')
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/)
  if (m) return `${m[1]}-${m[2]!.padStart(2, '0')}-${m[3]!.padStart(2, '0')}`
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/)
  if (m) return `${m[3]}-${m[1]!.padStart(2, '0')}-${m[2]!.padStart(2, '0')}`
  m = s.match(/^(\d{1,2})[-/](\d{1,2})$/)
  if (m && yearHint) return `${yearHint}-${m[1]!.padStart(2, '0')}-${m[2]!.padStart(2, '0')}`
  return null
}

function yen(raw: string): number | null {
  const s = raw.replace(/[¥,\s円"]/g, '').replace(/−/g, '-')
  if (!s || s === '-' || s === '0') return s === '0' ? 0 : null
  const n = Number(s)
  return Number.isFinite(n) ? Math.round(n) : null
}

function hashId(parts: (string | number)[]): string {
  return createHash('sha1').update(parts.join('|')).digest('hex').slice(0, 16)
}

const findCol = (header: string[], names: string[]) =>
  header.findIndex(h => names.some(n => h.trim().includes(n)))

export function parseCsv(text: string): { rows: Row[]; skipped: number; columns: string[] } {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0)
  if (lines.length < 2) return { rows: [], skipped: 0, columns: [] }

  const header = splitLine(lines[0] ?? '').map(h => h.replace(/^\uFEFF/, '').trim())
  const cDate = findCol(header, ['日付', '取引日', '日'])
  const cAmount = findCol(header, ['金額（円）', '金額(円)', '金額', '出金', 'amount'])
  const cTitle = findCol(header, ['内容', '摘要', '品目', 'memo', 'description'])
  const cCat = findCol(header, ['大項目', 'カテゴリ', 'category'])
  const cSub = findCol(header, ['中項目', 'サブカテゴリ'])
  const cMethod = findCol(header, ['保有金融機関', '金融機関', '支払方法', '口座'])
  const cMemo = findCol(header, ['メモ'])
  const cTransfer = findCol(header, ['振替'])
  const cTarget = findCol(header, ['計算対象'])
  const cId = header.findIndex(h => h.trim().toUpperCase() === 'ID')

  if (cDate < 0 || cAmount < 0) return { rows: [], skipped: lines.length - 1, columns: header }

  const rows: Row[] = []
  let skipped = 0
  const yearHint = new Date().getFullYear()

  for (const line of lines.slice(1)) {
    const cells = splitLine(line)
    const date = toIso(cells[cDate] ?? '', yearHint)
    const amount = yen(cells[cAmount] ?? '')
    const title = (cells[cTitle] ?? '').trim()
    if (!date || amount === null || !title) { skipped++; continue }

    const transfer = cTransfer >= 0 && /^1$/.test((cells[cTransfer] ?? '').trim()) ? 1 : 0
    const countedOut = cTarget >= 0 && /^0$/.test((cells[cTarget] ?? '').trim())
    if (countedOut) { skipped++; continue }

    const method = cMethod >= 0 ? (cells[cMethod] ?? '').trim() : ''
    // 明細の ID があればそれを主キーにする（同日・同額の別取引を潰さないため）
    const externalId = cId >= 0 ? (cells[cId] ?? '').trim() : ''
    rows.push({
      id: externalId ? `mf:${externalId}` : hashId([date, amount, title, method]),
      date,
      title,
      amount,
      category: cCat >= 0 ? (cells[cCat] ?? '').trim() : '',
      subcategory: cSub >= 0 ? (cells[cSub] ?? '').trim() : '',
      method,
      memo: cMemo >= 0 ? (cells[cMemo] ?? '').trim() : '',
      transfer,
    })
  }
  return { rows, skipped, columns: header }
}
