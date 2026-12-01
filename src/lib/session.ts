/**
 * 今日会话的状态推进。全部是纯函数，方便单独测试。
 *
 * 流程：
 *   1. 复习考试（到期字逐个考）
 *   2. 新字学习（逐个展示汉字、词语、拼音，用户在纸上写）
 *   3. 新字考试（挖空词语 + 拼音，让用户默写）
 *   4. 重学轮：未通过的字重新学习 → 重新考试，直到全部通过
 */
import type { Card } from './db'
import type { Grade } from './srs'
import { needsRelearn } from './srs'

export type Step = 'review-quiz' | 'new-learn' | 'new-quiz' | 'relearn-learn' | 'relearn-quiz' | 'complete'

export interface SessionState {
  step: Step
  /** 当前步骤要处理的卡片 */
  queue: Card[]
  index: number
  /** 是否已揭晓答案 */
  revealed: boolean
  /** 待学的新字，复习阶段结束后接着用 */
  pendingNew: Card[]
  /** 复习考试中未通过的字 */
  failedReview: Card[]
  /** 新字考试中未通过的字 */
  failedNew: Card[]
  /** 当前重学轮里未通过、进入下一轮的字 */
  nextRelearn: Card[]
  /** 第几轮重学，从 1 开始 */
  round: number
  /** 本轮判定过的总次数 */
  answered: number
  stats: Record<Grade, number>
}

export interface LoadResult {
  newCards: Card[]
  reviewCards: Card[]
}

/** 开始今天的会话 */
export function buildSession(load: LoadResult): SessionState {
  const base: SessionState = {
    step: 'complete',
    queue: [],
    index: 0,
    revealed: false,
    pendingNew: [],
    failedReview: [],
    failedNew: [],
    nextRelearn: [],
    round: 0,
    answered: 0,
    stats: { again: 0, unsure: 0, hard: 0, good: 0 },
  }

  if (load.reviewCards.length > 0) {
    return { ...base, step: 'review-quiz', queue: load.reviewCards, pendingNew: load.newCards }
  }
  if (load.newCards.length > 0) {
    return { ...base, step: 'new-learn', queue: load.newCards, pendingNew: load.newCards }
  }
  return base
}

export function currentCard(state: SessionState): Card | null {
  return state.queue[state.index] ?? null
}

export function stepProgress(state: SessionState): { index: number; total: number } {
  return { index: Math.min(state.index, state.queue.length), total: state.queue.length }
}

function enter(state: SessionState, step: Step, queue: Card[]): SessionState {
  return { ...state, step, queue, index: 0, revealed: false }
}

/** 所有正式阶段结束，把未通过的字并成重学队列 */
function beginRelearn(state: SessionState): SessionState {
  const all = [...state.failedReview, ...state.failedNew]
  if (all.length === 0) {
    return { ...state, step: 'complete', queue: [], index: 0, revealed: false }
  }
  return {
    ...state,
    step: 'relearn-learn',
    queue: all,
    index: 0,
    revealed: false,
    nextRelearn: [],
    round: state.round + 1,
  }
}

/** 学习阶段点「写完了，下一个」 */
export function advanceLearn(state: SessionState): SessionState {
  if (state.index + 1 < state.queue.length) {
    return { ...state, index: state.index + 1 }
  }
  if (state.step === 'new-learn') {
    return enter(state, 'new-quiz', state.queue)
  }
  if (state.step === 'relearn-learn') {
    return enter(state, 'relearn-quiz', state.queue)
  }
  return state
}

/** 考试阶段揭晓答案 */
export function reveal(state: SessionState): SessionState {
  return { ...state, revealed: true }
}

/** 记录一次判定，决定这张卡是否进入重学队列 */
export function gradeCurrent(state: SessionState, grade: Grade): SessionState {
  const card = currentCard(state)
  if (!card) return state

  const stats = { ...state.stats, [grade]: state.stats[grade] + 1 }
  const failed = needsRelearn(grade)

  let failedReview = state.failedReview
  let failedNew = state.failedNew
  let nextRelearn = state.nextRelearn

  if (failed) {
    if (state.step === 'review-quiz') failedReview = [...failedReview, card]
    else if (state.step === 'new-quiz') failedNew = [...failedNew, card]
    else if (state.step === 'relearn-quiz') nextRelearn = [...nextRelearn, card]
  }

  return { ...state, stats, answered: state.answered + 1, failedReview, failedNew, nextRelearn }
}

/** 判定后推进到下一张，或切换到下一个阶段 */
export function advanceQuiz(state: SessionState): SessionState {
  const cleared = { ...state, revealed: false }

  if (cleared.index + 1 < cleared.queue.length) {
    return { ...cleared, index: cleared.index + 1 }
  }

  switch (cleared.step) {
    case 'review-quiz':
      if (cleared.pendingNew.length > 0) {
        return enter(cleared, 'new-learn', cleared.pendingNew)
      }
      return beginRelearn(cleared)

    case 'new-quiz':
      return beginRelearn(cleared)

    case 'relearn-quiz':
      if (cleared.nextRelearn.length === 0) {
        return { ...cleared, step: 'complete', queue: [], index: 0 }
      }
      return {
        ...enter(cleared, 'relearn-learn', cleared.nextRelearn),
        nextRelearn: [],
        round: cleared.round + 1,
      }

    default:
      return cleared
  }
}

/** 当前阶段的中文名称 */
export function stepLabel(step: Step, round: number): string {
  switch (step) {
    case 'review-quiz':
      return '复习'
    case 'new-learn':
      return '学习新字'
    case 'new-quiz':
      return '默写新字'
    case 'relearn-learn':
      return `重学第 ${round} 轮`
    case 'relearn-quiz':
      return `重考第 ${round} 轮`
    case 'complete':
      return '今日完成'
  }
}
