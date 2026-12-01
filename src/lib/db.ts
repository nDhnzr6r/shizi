/**
 * 本地数据库：IndexedDB（Dexie）
 * 卡片、复习记录、设置三张表。全部数据留在浏览器本地。
 */
import Dexie, { type EntityTable } from 'dexie'
import type { Grade } from './srs'
import { initSrs, needsRelearn, schedule } from './srs'
import { addDays, todayKey } from './date'

export type CardState = 'new' | 'review'

export interface Card {
  id: number
  /** 目标汉字 */
  char: string
  /** 用于提示的词语 */
  word: string
  /** 汉字的拼音 */
  charPinyin: string
  /** 词语的拼音 */
  wordPinyin: string
  createdAt: string
  /** 首次学完的日期，用于统计每天新学的数量 */
  firstLearnedOn: string | null
  state: CardState
  ease: number
  intervalDays: number
  repetitions: number
  lapses: number
  /** YYYY-MM-DD；新卡为空字符串 */
  dueDate: string
  lastReviewAt: string | null
  lastGrade: Grade | null
  totalReviews: number
}

export interface ReviewLog {
  id: number
  cardId: number
  char: string
  grade: Grade
  at: string
  day: string
}

export interface Setting {
  key: string
  value: unknown
}

const db = new Dexie('hanzi-srs') as Dexie & {
  cards: EntityTable<Card, 'id'>
  reviews: EntityTable<ReviewLog, 'id'>
  settings: EntityTable<Setting, 'key'>
}

db.version(1).stores({
  cards: '++id, &char, state, dueDate, createdAt',
  reviews: '++id, cardId, day, at',
  settings: 'key',
})

export { db }

/** 新建卡片的初始状态 */
export function newCard(char: string, word: string, charPinyin: string, wordPinyin: string): Omit<Card, 'id'> {
  return {
    char,
    word,
    charPinyin,
    wordPinyin,
    createdAt: todayKey(),
    firstLearnedOn: null,
    state: 'new',
    ...initSrs(),
    dueDate: '',
    lastReviewAt: null,
    lastGrade: null,
    totalReviews: 0,
  }
}

/**
 * 记录一次作答并更新调度。
 *
 * 每次都从数据库里读当前状态再算，同一张卡在一次会话里重复作答
 * （例如答「不会」之后重学再考）才不会用到过期快照。
 *
 * 答「不会」「不确定」时到期日回落到今天，字会一直留在待复习队列里，
 * 直到答出「会但生疏」「会了」才按间隔往后推。
 */
export async function applyAnswer(cardId: number, grade: Grade): Promise<{ dueDate: string; interval: number } | null> {
  const today = todayKey()
  const fresh = await db.cards.get(cardId)
  if (!fresh) return null

  const next = schedule(fresh, grade)
  const dueDate = needsRelearn(grade) ? today : addDays(today, next.interval)

  await db.transaction('rw', db.cards, db.reviews, async () => {
    await db.cards.update(cardId, {
      state: 'review',
      ease: next.ease,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      lapses: next.lapses,
      dueDate,
      lastReviewAt: today,
      firstLearnedOn: fresh.firstLearnedOn ?? today,
      lastGrade: grade,
      totalReviews: fresh.totalReviews + 1,
    })
    await db.reviews.add({ cardId, char: fresh.char, grade, at: new Date().toISOString(), day: today } as ReviewLog)
  })

  return { dueDate, interval: next.interval }
}

/** 设置项的读取与写入 */
export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const row = await db.settings.get(key)
  return row === undefined ? fallback : (row.value as T)
}

export async function setSetting(key: string, value: unknown): Promise<void> {
  await db.settings.put({ key, value })
}
