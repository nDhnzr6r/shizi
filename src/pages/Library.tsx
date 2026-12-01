import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import Button from '../components/Button'
import { db, newCard } from '../lib/db'
import { todayKey, relativeDue } from '../lib/date'
import { charPinyinOf, targetIndexes, wordPinyinOf, targetPinyin } from '../lib/pinyin'

type Filter = 'all' | 'new' | 'review'

/** 允许的汉字：基本区与扩展区，单个字 */
const HAN = /^\p{Script=Han}$/u

export default function Library() {
  const today = todayKey()
  const cards = useLiveQuery(() => db.cards.orderBy('id').reverse().toArray(), [])

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [adding, setAdding] = useState(false)
  const [batch, setBatch] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)

  const list = useMemo(() => {
    if (!cards) return []
    const q = query.trim()
    return cards.filter((c) => {
      if (filter === 'new' && c.state !== 'new') return false
      if (filter === 'review' && c.state !== 'review') return false
      if (q && !c.char.includes(q) && !c.word.includes(q) && !c.charPinyin.includes(q) && !c.wordPinyin.includes(q))
        return false
      return true
    })
  }, [cards, query, filter])

  const counts = useMemo(() => {
    const all = cards?.length ?? 0
    const fresh = cards?.filter((c) => c.state === 'new').length ?? 0
    return { all, fresh, review: all - fresh }
  }, [cards])

  if (!cards) return <div className="h-full" />

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="flex shrink-0 items-end justify-between px-10 pt-9 pb-5">
        <div>
          <h1 className="text-[22px] font-medium leading-tight text-ink">字库</h1>
          <p className="mt-1 tabular text-[13px] text-ink3">
            {counts.all} 个字 · 未学 {counts.fresh}
          </p>
        </div>
        <Button
          variant={adding ? 'secondary' : 'primary'}
          onClick={() => setAdding((v) => !v)}
          className="min-w-[92px]"
        >
          {adding ? '收起' : '添加汉字'}
        </Button>
      </header>

      {adding && (
        <div className="mx-10 shrink-0 rounded-lg border border-line bg-surface p-5">
          <div className="mb-4 flex items-center gap-4 text-[13px]">
            <button
              type="button"
              onClick={() => setBatch(false)}
              className={batch ? 'text-ink3 hover:text-ink' : 'font-medium text-ink'}
            >
              单个添加
            </button>
            <button
              type="button"
              onClick={() => setBatch(true)}
              className={batch ? 'font-medium text-ink' : 'text-ink3 hover:text-ink'}
            >
              批量添加
            </button>
          </div>
          {batch ? <BatchForm onDone={() => setAdding(false)} /> : <SingleForm onDone={() => setAdding(false)} />}
        </div>
      )}

      <div className="flex shrink-0 items-center gap-4 px-10 py-4">
        <div className="flex items-center gap-1">
          {(
            [
              ['all', '全部'],
              ['new', '未学'],
              ['review', '复习中'],
            ] as [Filter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`h-7 rounded px-2.5 text-[13px] transition-colors ${
                filter === key ? 'bg-sunk font-medium text-ink' : 'text-ink2 hover:bg-sunk/60'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="ml-auto">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索汉字、词语或拼音"
            className="h-8 w-[220px] rounded-md border border-line bg-surface px-3 text-[13px] outline-none transition-colors placeholder:text-ink3/70 focus:border-line-strong"
          />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-10 pb-12">
        {list.length === 0 ? (
          <div className="pt-14 text-center text-[13px] text-ink3">
            {counts.all === 0 ? '字库是空的，先添加几个写不出来的字。' : '没有符合条件的字。'}
          </div>
        ) : (
          <table className="w-full table-fixed border-collapse text-left">
            <colgroup>
              <col className="w-[64px]" />
              <col className="w-[26%]" />
              <col className="w-[22%]" />
              <col className="w-[16%]" />
              <col />
            </colgroup>
            <thead>
              <tr className="border-b border-line text-[11px] tracking-wide text-ink3">
                <th className="pb-2 font-normal">字</th>
                <th className="pb-2 font-normal">词语</th>
                <th className="pb-2 font-normal">读音</th>
                <th className="pb-2 font-normal">下次复习</th>
                <th className="pb-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <>
                  <tr key={c.id} className="group border-b border-line/70">
                    <td className="py-3">
                      <span className="hanzi text-[26px] leading-none text-ink">{c.char}</span>
                    </td>
                    <td className="py-3 pr-4">
                      <div className="hanzi truncate text-[15px] text-ink2">{c.word}</div>
                    </td>
                    <td className="py-3 pr-4 text-[12px] text-ink3">
                      <div className="truncate">{c.charPinyin}</div>
                      <div className="truncate text-ink3/70">{c.wordPinyin}</div>
                    </td>
                    <td className="py-3 pr-4 text-[12px]">
                      {c.state === 'new' ? (
                        <span className="text-ink3">未学</span>
                      ) : (
                        <span
                          className={
                            c.dueDate <= today
                              ? 'text-seal'
                              : c.repetitions >= 3
                                ? 'text-jade'
                                : 'text-ink2'
                          }
                        >
                          {relativeDue(c.dueDate, today)}
                        </span>
                      )}
                    </td>
                    <td className="py-3 text-right">
                      <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                        <button
                          type="button"
                          onClick={() => setEditing(editing === c.id ? null : c.id)}
                          className="h-7 rounded px-2 text-[12px] text-ink2 hover:bg-raise hover:text-ink"
                        >
                          改
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`删除「${c.char}」？复习记录会一起删掉。`)) void db.cards.delete(c.id)
                          }}
                          className="h-7 rounded px-2 text-[12px] text-ink2 hover:bg-seal-soft hover:text-seal"
                        >
                          删
                        </button>
                      </div>
                    </td>
                  </tr>
                  {editing === c.id && (
                    <tr key={`${c.id}-edit`} className="border-b border-line/70 bg-raise/60">
                      <td colSpan={5} className="px-1 py-3">
                        <EditForm card={c} onDone={() => setEditing(null)} />
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

/* ────────────────────────── 表单 ────────────────────────── */

function SingleForm({ onDone }: { onDone: () => void }) {
  const [char, setChar] = useState('')
  const [word, setWord] = useState('')
  const [error, setError] = useState('')
  const [flash, setFlash] = useState('')

  const ch = char.trim()
  const wd = word.trim()
  const hasChar = HAN.test(ch)
  const wordHas = wd.includes(ch) && ch !== ''
  const charPinyin = ch ? (wordHas ? targetPinyin(wd, ch) : charPinyinOf(ch)) : ''
  const wordPinyin = wd ? wordPinyinOf(wd) : ''

  async function submit() {
    setError('')
    if (!hasChar) {
      setError('先填一个汉字')
      return
    }
    if (!wd) {
      setError('再配一个词语，复习时用来提示')
      return
    }
    if (!wordHas) {
      setError(`词语「${wd}」里没有「${ch}」，换一个包含它的词`)
      return
    }
    const exists = await db.cards.where('char').equals(ch).first()
    if (exists) {
      setError(`「${ch}」已经在字库里了`)
      return
    }
    await db.cards.add(
      newCard(ch, wd, charPinyin || charPinyinOf(ch), wordPinyin) as Parameters<typeof db.cards.add>[0],
    )
    setFlash(`已添加「${ch}」`)
    setChar('')
    setWord('')
    window.setTimeout(() => setFlash(''), 1600)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <div className="flex max-w-[760px] items-end gap-3">
        <label className="block">
          <span className="mb-1.5 block text-[12px] text-ink3">汉字</span>
          <input
            autoFocus
            value={char}
            onChange={(e) => setChar(e.target.value)}
            placeholder="狐"
            maxLength={2}
            className="h-10 w-[88px] rounded-md border border-line bg-paper px-3 text-center text-[18px] outline-none transition-colors placeholder:text-ink3/50 focus:border-line-strong"
          />
        </label>
        <label className="block flex-1">
          <span className="mb-1.5 block text-[12px] text-ink3">提示词语（要包含上面这个字）</span>
          <input
            value={word}
            onChange={(e) => setWord(e.target.value)}
            placeholder="狐狸"
            className="h-10 w-full rounded-md border border-line bg-paper px-3 text-[15px] outline-none transition-colors placeholder:text-ink3/50 focus:border-line-strong"
          />
        </label>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={onDone}>
            关闭
          </Button>
          <Button variant="primary" type="submit">
            添加
          </Button>
        </div>
      </div>

      <div className="mt-3 flex min-h-[20px] items-center gap-4 text-[12px]">
        {ch && (
          <span className="text-ink3">
            读音 <span className="text-ink2">{charPinyin || '—'}</span>
            {wd && (
              <>
                <span className="mx-2 text-ink3/40">|</span>
                词语读音 <span className="text-ink2">{wordPinyin || '—'}</span>
              </>
            )}
          </span>
        )}
        {error && <span className="text-seal">{error}</span>}
        {!error && flash && <span className="text-jade">{flash}</span>}
      </div>
      <p className="mt-1 text-[12px] text-ink3/80">拼音自动生成，多音字可以在字库里改。</p>
    </form>
  )
}

function BatchForm({ onDone }: { onDone: () => void }) {
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')

  const preview = useMemo(() => {
    const rows: { char: string; word: string }[] = []
    for (const raw of text.split('\n')) {
      const line = raw.trim()
      if (!line) continue
      const parts = line.split(/[\s,，\t]+/).filter(Boolean)
      if (parts.length < 2) continue
      rows.push({ char: parts[0], word: parts.slice(1).join('') })
    }
    return rows
  }, [text])

  async function submit() {
    const existing = new Set((await db.cards.toArray()).map((c) => c.char))
    const toAdd = preview.filter((r) => HAN.test(r.char) && r.word.includes(r.char) && !existing.has(r.char))
    if (toAdd.length === 0) {
      setMsg('没有可添加的行，检查格式：每行「字 词语」')
      return
    }
    await db.cards.bulkAdd(
      toAdd.map((r) => newCard(r.char, r.word, targetPinyin(r.word, r.char), wordPinyinOf(r.word))) as Parameters<
        typeof db.cards.bulkAdd
      >[0],
    )
    const skipped = preview.length - toAdd.length
    setMsg(`添加 ${toAdd.length} 个${skipped > 0 ? `，跳过 ${skipped} 行` : ''}`)
    setText('')
    window.setTimeout(() => {
      setMsg('')
      onDone()
    }, 900)
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        void submit()
      }}
    >
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
        placeholder={'每行一个：字 词语\n狐 狐狸\n觊 觊觎\n龋 龋齿'}
        className="w-full resize-y rounded-md border border-line bg-paper px-3 py-2.5 text-[14px] leading-7 outline-none transition-colors placeholder:text-ink3/50 focus:border-line-strong"
      />
      <div className="mt-3 flex items-center gap-3">
        <Button variant="primary" type="submit">
          添加 {preview.length > 0 ? `${preview.length} 个` : ''}
        </Button>
        <Button variant="secondary" onClick={onDone}>
          关闭
        </Button>
        <span className="text-[12px] text-ink3">拼音自动生成</span>
        {msg && <span className="text-[12px] text-jade">{msg}</span>}
      </div>
    </form>
  )
}

function EditForm({ card, onDone }: { card: { id: number; char: string; word: string; charPinyin: string; wordPinyin: string }; onDone: () => void }) {
  const [word, setWord] = useState(card.word)
  const [pinyin, setPinyin] = useState(card.charPinyin)
  const [error, setError] = useState('')

  const wd = word.trim()
  const auto = wd.includes(card.char) ? targetPinyin(wd, card.char) : charPinyinOf(card.char)

  async function save() {
    if (!wd) {
      setError('词语不能为空')
      return
    }
    if (!wd.includes(card.char)) {
      setError(`词语里没有「${card.char}」`)
      return
    }
    await db.cards.update(card.id, {
      word: wd,
      charPinyin: pinyin.trim() || auto,
      wordPinyin: wordPinyinOf(wd),
    })
    onDone()
  }

  return (
    <div className="flex items-end gap-3 px-1">
      <label className="block">
        <span className="mb-1.5 block text-[12px] text-ink3">词语</span>
        <input
          autoFocus
          value={word}
          onChange={(e) => setWord(e.target.value)}
          className="h-9 w-[220px] rounded-md border border-line bg-surface px-3 text-[14px] outline-none focus:border-line-strong"
        />
      </label>
      <label className="block">
        <span className="mb-1.5 block text-[12px] text-ink3">读音</span>
        <input
          value={pinyin}
          onChange={(e) => setPinyin(e.target.value)}
          className="h-9 w-[120px] rounded-md border border-line bg-surface px-3 text-[14px] outline-none focus:border-line-strong"
        />
      </label>
      <span className="pb-2.5 text-[12px] text-ink3">
        {targetIndexes(wd, card.char).length > 0 ? `自动：${auto}` : '词语里没有这个字'}
      </span>
      <div className="ml-auto flex items-end gap-2 pb-[1px]">
        <Button variant="secondary" size="sm" onClick={onDone}>
          取消
        </Button>
        <Button variant="primary" size="sm" onClick={() => void save()}>
          保存
        </Button>
      </div>
      {error && <span className="pb-2.5 text-[12px] text-seal">{error}</span>}
    </div>
  )
}
