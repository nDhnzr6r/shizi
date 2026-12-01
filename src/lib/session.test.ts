import { describe, expect, it } from 'vitest'
import { buildSession, advanceLearn, advanceQuiz, gradeCurrent, reveal, currentCard } from './session'
import type { Card } from './db'

function card(id: number, char: string): Card {
  return {
    id,
    char,
    word: char + '词',
    charPinyin: 'x',
    wordPinyin: 'x',
    createdAt: '2026-12-01',
    firstLearnedOn: null,
    state: 'new',
    ease: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    dueDate: '',
    lastReviewAt: null,
    lastGrade: null,
    totalReviews: 0,
  }
}

const A = card(1, '狐')
const B = card(2, '狸')
const C = card(3, '龋')

describe('今日会话', () => {
  it('没有任务时直接完成', () => {
    const s = buildSession({ newCards: [], reviewCards: [] })
    expect(s.step).toBe('complete')
  })

  it('有复习先进复习，有新课则先学后考', () => {
    const s = buildSession({ newCards: [A, B], reviewCards: [C] })
    expect(s.step).toBe('review-quiz')
    expect(currentCard(s)?.char).toBe('龋')

    // 复习全过，进入新字学习
    let t = gradeCurrent(s, 'good')
    t = advanceQuiz(t)
    expect(t.step).toBe('new-learn')
    expect(currentCard(t)?.char).toBe('狐')
  })

  it('新字先全部学完再考', () => {
    let s = buildSession({ newCards: [A, B], reviewCards: [] })
    expect(s.step).toBe('new-learn')

    s = advanceLearn(s)
    expect(currentCard(s)?.char).toBe('狸')
    expect(s.step).toBe('new-learn')

    s = advanceLearn(s)
    expect(s.step).toBe('new-quiz')
    expect(currentCard(s)?.char).toBe('狐')
  })

  it('考试答不会，进入重学轮', () => {
    let s = buildSession({ newCards: [A], reviewCards: [] })
    s = advanceLearn(s) // 学完，进入考试
    expect(s.step).toBe('new-quiz')

    s = reveal(s)
    s = gradeCurrent(s, 'again')
    s = advanceQuiz(s)
    expect(s.step).toBe('relearn-learn')
    expect(s.round).toBe(1)
    expect(currentCard(s)?.char).toBe('狐')
  })

  it('重学后考过了才算完成', () => {
    let s = buildSession({ newCards: [A], reviewCards: [] })
    s = advanceLearn(s)
    s = advanceQuiz(gradeCurrent(reveal(s), 'again'))
    expect(s.step).toBe('relearn-learn')

    s = advanceLearn(s) // 重学完，进入重考
    expect(s.step).toBe('relearn-quiz')

    s = advanceQuiz(gradeCurrent(reveal(s), 'good'))
    expect(s.step).toBe('complete')
  })

  it('重学后仍然不会，进入下一轮', () => {
    let s = buildSession({ newCards: [A, B], reviewCards: [] })
    s = advanceLearn(s)
    s = advanceLearn(s)
    s = advanceQuiz(gradeCurrent(reveal(s), 'again'))
    s = advanceQuiz(gradeCurrent(reveal(s), 'again'))
    expect(s.step).toBe('relearn-learn')
    expect(s.queue).toHaveLength(2)

    s = advanceLearn(s)
    s = advanceLearn(s)
    expect(s.step).toBe('relearn-quiz')

    // 第一张答不确定，第二张答会了
    s = advanceQuiz(gradeCurrent(reveal(s), 'unsure'))
    s = advanceQuiz(gradeCurrent(reveal(s), 'good'))
    expect(s.step).toBe('relearn-learn')
    expect(s.round).toBe(2)
    expect(s.queue).toHaveLength(1)
    expect(currentCard(s)?.char).toBe('狐')
  })

  it('答不确定也要重学', () => {
    let s = buildSession({ newCards: [A], reviewCards: [] })
    s = advanceLearn(s)
    s = advanceQuiz(gradeCurrent(reveal(s), 'unsure'))
    expect(s.step).toBe('relearn-learn')
  })

  it('统计每次判定', () => {
    let s = buildSession({ newCards: [A, B], reviewCards: [] })
    s = advanceLearn(s)
    s = advanceLearn(s)
    s = advanceQuiz(gradeCurrent(reveal(s), 'good'))
    s = advanceQuiz(gradeCurrent(reveal(s), 'hard'))
    expect(s.stats.good).toBe(1)
    expect(s.stats.hard).toBe(1)
    expect(s.answered).toBe(2)
  })
})
