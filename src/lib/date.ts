/**
 * 日期工具。
 *
 * 一天的起点是凌晨 4 点：4:00 到次日 4:00 算同一天。
 * 凌晨还在复习的人不会被零点踢进新的一天。
 */

/** 日界线所在的钟点 */
export const DAY_START_HOUR = 4

const pad = (n: number) => String(n).padStart(2, '0')

export function toDayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 当前所处的「学习日」 */
export function dayKeyOf(now: Date): string {
  const d = new Date(now.getTime())
  d.setHours(d.getHours() - DAY_START_HOUR)
  return toDayKey(d)
}

export function todayKey(): string {
  return dayKeyOf(new Date())
}

export function parseDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(key: string, days: number): string {
  const d = parseDayKey(key)
  d.setDate(d.getDate() + days)
  return toDayKey(d)
}

/** 两个学习日之间相差的天数 */
export function diffDays(from: string, to: string): number {
  const a = parseDayKey(from).getTime()
  const b = parseDayKey(to).getTime()
  return Math.round((b - a) / 86400000)
}

/** 用于展示的中文日期，例如 12 月 3 日 */
export function formatDay(key: string): string {
  const d = parseDayKey(key)
  return `${d.getMonth() + 1} 月 ${d.getDate()} 日`
}

export function weekdayName(key: string): string {
  return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][parseDayKey(key).getDay()]
}

/** 距离下次复习的自然语言描述 */
export function relativeDue(due: string, today: string): string {
  const n = diffDays(today, due)
  if (n < 0) return `已逾期 ${-n} 天`
  if (n === 0) return '今天'
  if (n === 1) return '明天'
  if (n < 7) return `${n} 天后`
  if (n < 30) return `${Math.round(n / 7)} 周后`
  return `${Math.round(n / 30)} 个月后`
}

/** 距离下一个 4 点的毫秒数，用于界面上提示「今天还剩多久」 */
export function msUntilNextDay(now: Date = new Date()): number {
  const next = new Date(now.getTime())
  next.setHours(DAY_START_HOUR, 0, 0, 0)
  if (next.getTime() <= now.getTime()) next.setDate(next.getDate() + 1)
  return next.getTime() - now.getTime()
}
