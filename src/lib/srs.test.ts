import { describe, expect, it } from 'vitest'
import { initSrs, schedule } from './srs'

describe('复习调度', () => {
  it('新卡答会了，间隔 1 天', () => {
    const r = schedule(initSrs(), 'good')
    expect(r.interval).toBe(1)
    expect(r.repetitions).toBe(1)
    expect(r.ease).toBeCloseTo(2.6, 1)
  })

  it('第二次答会了，间隔 6 天', () => {
    const first = schedule(initSrs(), 'good')
    const second = schedule(first, 'good')
    expect(second.interval).toBe(6)
    expect(second.repetitions).toBe(2)
  })

  it('第三次之后按难度因子增长', () => {
    let s = initSrs()
    s = schedule(s, 'good')
    s = schedule(s, 'good')
    const third = schedule(s, 'good')
    expect(third.interval).toBe(Math.round(6 * third.ease))
    expect(third.interval).toBeGreaterThan(6)
  })

  it('答不会，间隔回到 1 天并累计遗忘次数', () => {
    let s = initSrs()
    s = schedule(s, 'good')
    s = schedule(s, 'good')
    const failed = schedule(s, 'again')
    expect(failed.interval).toBe(1)
    expect(failed.repetitions).toBe(0)
    expect(failed.lapses).toBe(1)
    expect(failed.ease).toBeLessThan(s.ease)
  })

  it('答不确定，间隔最多 4 天', () => {
    let s = { ...initSrs(), intervalDays: 30, repetitions: 4, ease: 2.5 }
    const r = schedule(s, 'unsure')
    expect(r.interval).toBeLessThanOrEqual(4)
    expect(r.interval).toBeGreaterThanOrEqual(1)
  })

  it('答会但生疏，间隔翻倍', () => {
    const s = { ...initSrs(), intervalDays: 10, repetitions: 3, ease: 2.5 }
    expect(schedule(s, 'hard').interval).toBe(20)
  })

  it('难度因子不低于 1.3', () => {
    let s = initSrs()
    for (let i = 0; i < 12; i++) s = schedule(s, 'again')
    expect(s.ease).toBe(1.3)
  })

  it('难度因子不高于 3.0', () => {
    let s = initSrs()
    for (let i = 0; i < 20; i++) s = schedule(s, 'good')
    expect(s.ease).toBeLessThanOrEqual(3.0)
  })
})
