import { describe, expect, it } from 'vitest'
import { tokenize } from '../server/utils/tools'

describe('tokenize', () => {
  it('空白で分ける', () => {
    expect(tokenize('top 5 2026-11')).toEqual(['top', '5', '2026-11'])
  })

  it('連続した空白をひとつとみなす', () => {
    expect(tokenize('  summary   11  ')).toEqual(['summary', '11'])
  })

  it('引用符の中の空白は分けない', () => {
    expect(tokenize('search "楽天 市場"')).toEqual(['search', '楽天 市場'])
    expect(tokenize("search 'a b'")).toEqual(['search', 'a b'])
  })

  it('空行は空配列', () => {
    expect(tokenize('   ')).toEqual([])
  })
})
