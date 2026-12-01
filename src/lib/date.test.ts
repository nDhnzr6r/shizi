import { describe, expect, it } from 'vitest'
import { addDays, dayKeyOf, diffDays, relativeDue } from './date'

describe('学习日', () => {
  it('凌晨 3 点还算前一天', () => {
    const d = new Date(2026, 11, 2, 3, 30)
    expect(dayKeyOf(d)).toBe('2026-12-01')
  })

  it('凌晨 4 点整开始新的一天', () => {
    const d = new Date(2026, 11, 2, 4, 0)
    expect(dayKeyOf(d)).toBe('2026-12-02')
  })

  it('晚上 23 点属于当天', () => {
    const d = new Date(2026, 11, 2, 23, 59)
    expect(dayKeyOf(d)).toBe('2026-12-02')
  })

  it('跨月加减天数', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('计算间隔', () => {
    expect(diffDays('2026-12-01', '2026-12-06')).toBe(5)
    expect(diffDays('2026-12-06', '2026-12-01')).toBe(-5)
  })

  it('复习时间的说法', () => {
    expect(relativeDue('2026-12-05', '2026-12-01')).toBe('4 天后')
    expect(relativeDue('2026-11-29', '2026-12-01')).toBe('已逾期 2 天')
    expect(relativeDue('2026-12-01', '2026-12-01')).toBe('今天')
  })
})
