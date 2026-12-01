import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../lib/db'
import type { View } from '../App'

const NAV: { key: View; label: string }[] = [
  { key: 'today', label: '今日' },
  { key: 'library', label: '字库' },
  { key: 'settings', label: '设置' },
]

export default function Sidebar({ view }: { view: View }) {
  const counts = useLiveQuery(async () => {
    const total = await db.cards.count()
    const learning = await db.cards.where('state').equals('new').count()
    return { total, learning }
  }, [])

  return (
    <aside className="flex w-[212px] shrink-0 flex-col border-r border-line bg-raise">
      <div className="px-5 pt-6 pb-7">
        <div className="hanzi text-[19px] leading-none text-ink">汉字默写</div>
        <div className="mt-2 text-[11px] tracking-wide text-ink3">每天 4:00 换一天</div>
      </div>

      <nav className="flex flex-col gap-0.5 px-3">
        {NAV.map((item) => {
          const active = view === item.key
          return (
            <a
              key={item.key}
              href={`#${item.key}`}
              className={`flex h-9 items-center rounded-md px-3 text-sm transition-colors duration-150 ${
                active
                  ? 'bg-sunk font-medium text-ink'
                  : 'text-ink2 hover:bg-sunk/60 hover:text-ink'
              }`}
            >
              {item.label}
            </a>
          )
        })}
      </nav>

      <div className="mt-auto px-5 pb-6 pt-8 text-[11px] leading-5 text-ink3">
        {counts ? (
          <>
            <div className="tabular">共 {counts.total} 个字</div>
            {counts.learning > 0 && <div className="tabular">待学 {counts.learning} 个</div>}
          </>
        ) : (
          <div className="h-10" />
        )}
      </div>
    </aside>
  )
}
