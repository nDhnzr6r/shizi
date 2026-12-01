import { useRef, useState } from 'react'
import Button from '../components/Button'
import { db, setSetting } from '../lib/db'
import { DEFAULT_PREFS, usePrefs } from '../hooks'
import { DAY_START_HOUR, todayKey } from '../lib/date'

export default function Settings() {
  const prefs = usePrefs()
  const fileRef = useRef<HTMLInputElement>(null)
  const [note, setNote] = useState('')

  async function setDailyNew(n: number) {
    const value = Math.max(1, Math.min(100, Math.round(n)))
    await setSetting('prefs', { ...DEFAULT_PREFS, ...prefs, dailyNew: value })
  }

  async function exportData() {
    const [cards, reviews, settings] = await Promise.all([
      db.cards.toArray(),
      db.reviews.toArray(),
      db.settings.toArray(),
    ])
    const payload = { app: 'hanzi-srs', version: 1, exportedAt: new Date().toISOString(), cards, reviews, settings }
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `汉字默写-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
    setNote(`已导出 ${cards.length} 个字`)
  }

  async function importData(file: File) {
    try {
      const data = JSON.parse(await file.text())
      if (!Array.isArray(data?.cards)) throw new Error('文件格式不对')
      await db.transaction('rw', db.cards, db.reviews, db.settings, async () => {
        await db.cards.clear()
        await db.reviews.clear()
        await db.settings.clear()
        if (data.cards.length > 0) await db.cards.bulkAdd(data.cards)
        if (Array.isArray(data.reviews) && data.reviews.length > 0) await db.reviews.bulkAdd(data.reviews)
        if (Array.isArray(data.settings) && data.settings.length > 0) await db.settings.bulkAdd(data.settings)
      })
      setNote(`已导入 ${data.cards.length} 个字`)
    } catch (e) {
      setNote(e instanceof Error ? `导入失败：${e.message}` : '导入失败')
    }
  }

  async function clearAll() {
    if (!confirm('清空所有汉字和复习记录？这个操作不能撤销。')) return
    await db.cards.clear()
    await db.reviews.clear()
    setNote('已清空')
  }

  if (!prefs) return <div className="h-full" />

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[620px] px-10 pt-9 pb-20">
        <h1 className="text-[22px] font-medium leading-tight text-ink">设置</h1>

        <Section title="每天学几个新字" desc="新字按字库里的添加顺序出现，学完当天就要默写一遍。">
          <div className="flex items-center gap-4">
            <div className="flex items-center rounded-md border border-line bg-surface">
              <button
                type="button"
                onClick={() => void setDailyNew(prefs.dailyNew - 1)}
                disabled={prefs.dailyNew <= 1}
                className="h-10 w-10 text-[16px] text-ink2 transition-colors hover:bg-raise disabled:opacity-30 disabled:hover:bg-transparent"
                aria-label="减少"
              >
                −
              </button>
              <div className="tabular w-12 text-center text-[16px] text-ink">{prefs.dailyNew}</div>
              <button
                type="button"
                onClick={() => void setDailyNew(prefs.dailyNew + 1)}
                disabled={prefs.dailyNew >= 100}
                className="h-10 w-10 text-[16px] text-ink2 transition-colors hover:bg-raise disabled:opacity-30 disabled:hover:bg-transparent"
                aria-label="增加"
              >
                +
              </button>
            </div>
            <span className="text-[13px] text-ink3">个 / 天</span>
          </div>
        </Section>

        <Section title="一天的分界线" desc="凌晨 4 点换一天。4 点之前都算前一天，熬夜复习不会把进度算到新的一天。">
          <div className="flex items-baseline gap-2 text-[15px] text-ink">
            {String(DAY_START_HOUR).padStart(2, '0')}:00
            <span className="text-[13px] text-ink3">到次日 {String(DAY_START_HOUR).padStart(2, '0')}:00</span>
          </div>
        </Section>

        <Section title="复习安排" desc="答「会了」的间隔依次是 1 天、6 天，之后按掌握的牢固程度逐步拉长；答「会但生疏」翻倍延长；答「不确定」最多隔 4 天；答「不会」回到 1 天，当天重学到写对为止。">
          <p className="max-w-[520px] text-[13px] leading-6 text-ink3">
            间隔按 SM-2 算法计算，难度因子越低，间隔拉得越慢。
          </p>
        </Section>

        <Section title="数据" desc="所有内容存在这个浏览器里，不联网。换浏览器、换电脑或清理浏览器数据都会丢，建议定期导出备份。">
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={() => void exportData()}>
              导出备份
            </Button>
            <Button variant="secondary" onClick={() => fileRef.current?.click()}>
              导入备份
            </Button>
            <Button variant="danger" onClick={() => void clearAll()}>
              清空所有数据
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void importData(f)
                e.target.value = ''
              }}
            />
          </div>
          <p className="mt-3 min-h-[18px] text-[12px] text-ink3">导入会覆盖现有的全部数据。</p>
          {note && <p className="text-[12px] text-jade">{note}</p>}
        </Section>
      </div>
    </div>
  )
}

function Section({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-line pt-7 pb-9">
      <h2 className="text-[15px] font-medium text-ink">{title}</h2>
      <p className="mt-1.5 mb-4 max-w-[520px] text-[13px] leading-6 text-ink3">{desc}</p>
      {children}
    </section>
  )
}
