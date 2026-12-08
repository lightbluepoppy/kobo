import { describe, expect, it } from 'vitest'
import { parseCsv } from '../server/utils/csv'

const HEADER = '計算対象,日付,内容,金額（円）,保有金融機関,大項目,中項目,メモ,振替,ID'

describe('parseCsv（マネーフォワード ME 形式）', () => {
  it('BOM・スラッシュ日付・引用符内カンマをそのまま読む', () => {
    const text = [
      `\uFEFF${HEADER}`,
      '1,2026/12/06,"海外利用 1 OPENROUTER, INC",-140,三井住友カード,未分類,,,0,abc123',
    ].join('\n')
    const { rows, skipped } = parseCsv(text)
    expect(skipped).toBe(0)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({
      date: '2026-12-06',
      amount: -140,
      title: '海外利用 1 OPENROUTER, INC',
      category: '未分類',
      transfer: 0,
    })
  })

  it('ID 列があれば主キーに使う（同日同額の別取引を潰さない）', () => {
    const text = [
      HEADER,
      '1,2026/11/30,物販,-140,楽天カード,未分類,,,0,x1',
      '1,2026/12/06,物販,-140,楽天カード,未分類,,,0,x2',
    ].join('\n')
    const { rows } = parseCsv(text)
    expect(rows.map(r => r.id)).toEqual(['mf:x1', 'mf:x2'])
  })

  it('ID が無ければ日付・金額・内容・機関から作る（同じ行は同じ ID）', () => {
    const h = '日付,内容,金額（円）,保有金融機関'
    const text = [h, '2026/11/30,物販,-140,楽天カード', '2026/11/30,物販,-140,楽天カード'].join('\n')
    const { rows } = parseCsv(text)
    expect(rows[0]!.id).toBe(rows[1]!.id)
    expect(rows[0]!.id).toMatch(/^[0-9a-f]{16}$/)
  })

  it('計算対象=0 は取り込まない', () => {
    const text = [HEADER, '0,2026/12/06,口座振替,-10000,ゆうちょ,振替,,,1,z1'].join('\n')
    const { rows, skipped } = parseCsv(text)
    expect(rows).toHaveLength(0)
    expect(skipped).toBe(1)
  })

  it('日付か金額が読めない行は捨てる', () => {
    const text = [HEADER, '1,なにか,-140,a,b,,,0,y1', '1,2026/12/01,テスト,abc,a,b,,,0,y2'].join('\n')
    const { rows, skipped } = parseCsv(text)
    expect(rows).toHaveLength(0)
    expect(skipped).toBe(2)
  })

  it('日付と金額が無いヘッダは空で返す', () => {
    const { rows, skipped, columns } = parseCsv('foo,bar\n1,2')
    expect(rows).toHaveLength(0)
    expect(skipped).toBe(1)
    expect(columns).toEqual(['foo', 'bar'])
  })
})
