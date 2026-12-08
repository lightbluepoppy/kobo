import { describe, expect, it } from 'vitest'
import { formatYen } from '~/utils/money'

describe('formatYen', () => {
  it('3桁区切りにする', () => {
    expect(formatYen(1234567)).toBe('¥1,234,567')
  })

  it('符号なしが既定', () => {
    expect(formatYen(-140)).toBe('¥140')
  })

  it('signed のときだけ符号を付ける', () => {
    expect(formatYen(20105, { signed: true })).toBe('+¥20,105')
    // マイナスは ASCII のハイフンではなく U+2212（表示の揃いを優先）
    expect(formatYen(-20105, { signed: true })).toBe('−¥20,105')
  })

  it('0 は符号を付けない', () => {
    expect(formatYen(0, { signed: true })).toBe('¥0')
  })
})
