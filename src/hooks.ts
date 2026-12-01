import { useLiveQuery } from 'dexie-react-hooks'
import { db, getSetting, type Card } from './lib/db'
import { todayKey } from './lib/date'

export interface Prefs {
  /** 每天新学的字数 */
  dailyNew: number
}

export const DEFAULT_PREFS: Prefs = { dailyNew: 5 }

export async function loadPrefs(): Promise<Prefs> {
  return getSetting<Prefs>('prefs', DEFAULT_PREFS)
}

export function usePrefs(): Prefs {
  return useLiveQuery(() => loadPrefs(), [], DEFAULT_PREFS)
}

export interface TodayPlan {
  today: string
  dailyNew: number
  /** 今天已经学过的字数 */
  learnedToday: number
  /** 今天还能学几个新字 */
  newRemaining: number
  /** 今天要新学的字 */
  newCards: Card[]
  /** 今天到期的复习字 */
  reviewCards: Card[]
  /** 字库里还没学过的总数 */
  totalNew: number
  /** 下一次有字到期的日期，用于空档期提示 */
  nextDue: string | null
  /** 下一次要复习的字数 */
  nextDueCount: number
  /** 字库总字数 */
  totalCards: number
}

export function useTodayPlan(): TodayPlan | undefined {
  return useLiveQuery(async () => {
    const today = todayKey()
    const prefs = await loadPrefs()

    const all = await db.cards.toArray()
    const learnedToday = all.filter((c) => c.firstLearnedOn === today).length
    const newRemaining = Math.max(0, prefs.dailyNew - learnedToday)

    const fresh = all.filter((c) => c.state === 'new').sort((a, b) => a.id - b.id)
    const due = all
      .filter((c) => c.state === 'review' && c.dueDate <= today && c.firstLearnedOn !== today)
      .sort((a, b) => (a.dueDate === b.dueDate ? a.id - b.id : a.dueDate < b.dueDate ? -1 : 1))

    const upcoming = all
      .filter((c) => c.state === 'review' && c.dueDate > today)
      .map((c) => c.dueDate)
      .sort()
    const nextDue = upcoming[0] ?? null
    const nextDueCount = nextDue ? upcoming.filter((d) => d === nextDue).length : 0

    return {
      today,
      dailyNew: prefs.dailyNew,
      learnedToday,
      newRemaining,
      newCards: fresh.slice(0, newRemaining),
      reviewCards: due,
      totalNew: fresh.length,
      nextDue,
      nextDueCount,
      totalCards: all.length,
    }
  }, [])
}
