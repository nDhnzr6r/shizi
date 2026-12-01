/**
 * 复习调度算法
 *
 * 以 SM-2（Anki 早期采用的间隔重复算法）为骨架：
 * - EF 难度因子随作答质量增减，下限 1.3，上限 3.0
 * - 首次通过的间隔为 1 天，第二次为 6 天，之后按 EF 增长
 * - 答「不会」视为遗忘，间隔回到 1 天并累计 lapse
 *
 * 四档作答在 SM-2 的基础上细分了增长速度：
 * 「不确定」放慢、「会但生疏」介于两者之间、「会了」使用完整 EF。
 */

export type Grade = 'again' | 'unsure' | 'hard' | 'good'

export const GRADES: Grade[] = ['again', 'unsure', 'hard', 'good']

/** 换算成 SM-2 的作答质量分 */
const QUALITY: Record<Grade, number> = {
  again: 1,
  unsure: 3,
  hard: 4,
  good: 5,
}

export const GRADE_LABEL: Record<Grade, string> = {
  again: '不会',
  unsure: '不确定',
  hard: '会但生疏',
  good: '会了',
}

export const GRADE_HINT: Record<Grade, string> = {
  again: '写不出来或写错了，重新学一遍',
  unsure: '写出来了但没把握，明天再来',
  hard: '写对了，但想了一会儿',
  good: '一眼就能写出来',
}

/** 需要重新学习的档位 */
export function needsRelearn(grade: Grade): boolean {
  return grade === 'again' || grade === 'unsure'
}

export interface SrsState {
  ease: number
  intervalDays: number
  repetitions: number
  lapses: number
}

export interface SrsResult extends SrsState {
  /** 距离下次复习的天数 */
  interval: number
}

export function initSrs(): SrsState {
  return { ease: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 }
}

/** 8 位小数取整，避免浮点误差累积 */
function round1(n: number): number {
  return Math.round(n * 10) / 10
}

export function schedule(prev: SrsState, grade: Grade): SrsResult {
  const q = QUALITY[grade]
  const ease = Math.min(3.0, Math.max(1.3, round1(prev.ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)))))

  if (grade === 'again') {
    return { ease, intervalDays: 1, repetitions: 0, lapses: prev.lapses + 1, interval: 1 }
  }

  const repetitions = prev.repetitions + 1
  const prevInterval = prev.intervalDays

  let interval: number
  if (grade === 'unsure') {
    // 没把握：小幅推进，且封顶 4 天，保证很快再见
    interval = prevInterval <= 0 ? 1 : Math.min(4, Math.max(1, Math.round(prevInterval * 1.3)))
  } else if (grade === 'hard') {
    interval = prevInterval <= 0 ? 1 : Math.max(2, Math.round(prevInterval * 2))
  } else {
    // 会了：走 SM-2 的 1 / 6 / 间隔×EF 序列
    if (prev.repetitions === 0) interval = 1
    else if (prev.repetitions === 1) interval = 6
    else interval = Math.round(prevInterval * ease)
  }

  interval = Math.max(1, Math.min(3650, interval))
  return { ease, intervalDays: interval, repetitions, lapses: prev.lapses, interval }
}

/** 根据间隔给出可读的进度描述 */
export function intervalText(days: number): string {
  if (days <= 0) return '待首次学习'
  if (days === 1) return '明天'
  if (days < 30) return `${days} 天后`
  if (days < 365) return `${Math.round(days / 30)} 个月后`
  return `${(days / 365).toFixed(1)} 年后`
}
