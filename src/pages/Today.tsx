import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import Button from '../components/Button'
import HanziCard from '../components/HanziCard'
import GradeRow from '../components/GradeRow'
import { useTodayPlan, type TodayPlan } from '../hooks'
import { applyAnswer } from '../lib/db'
import type { Grade } from '../lib/srs'
import { formatDay, relativeDue, weekdayName } from '../lib/date'
import {
  advanceLearn,
  advanceQuiz,
  buildSession,
  currentCard,
  gradeCurrent,
  reveal,
  stepLabel,
  type SessionState,
} from '../lib/session'

export default function Today() {
  const plan = useTodayPlan()
  const [session, setSession] = useState<SessionState | null>(null)
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState<SessionState | null>(null)
  const grading = useRef(false)

  const start = useCallback(() => {
    if (!plan) return
    setFinished(null)
    setSession(buildSession({ newCards: plan.newCards, reviewCards: plan.reviewCards }))
  }, [plan])

  const goNext = useCallback(() => setSession((s) => (s ? advanceLearn(s) : s)), [])
  const doReveal = useCallback(() => setSession((s) => (s ? reveal(s) : s)), [])

  const doGrade = useCallback(
    async (g: Grade) => {
      if (!session || grading.current) return
      const card = currentCard(session)
      if (!card) return
      grading.current = true
      setBusy(true)
      try {
        await applyAnswer(card.id, g)
        setSession((s) => (s ? advanceQuiz(gradeCurrent(s, g)) : s))
      } finally {
        grading.current = false
        setBusy(false)
      }
    },
    [session],
  )

  // 键盘：空格继续，1-4 评分
  useEffect(() => {
    if (!session || session.step === 'complete' || busy) return
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

      const quizzing = session.step.endsWith('quiz')
      if (!quizzing) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault()
          goNext()
        }
        return
      }
      if (!session.revealed) {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'NumpadEnter') {
          e.preventDefault()
          doReveal()
        }
        return
      }
      const map: Record<string, Grade> = { '1': 'again', '2': 'unsure', '3': 'hard', '4': 'good' }
      const g = map[e.key]
      if (g) {
        e.preventDefault()
        void doGrade(g)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [session, busy, goNext, doReveal, doGrade])

  // 会话走完，留一份快照给完成页。放在绘制前，避免闪一帧空白
  useLayoutEffect(() => {
    if (session?.step === 'complete') {
      setFinished(session)
      setSession(null)
    }
  }, [session])

  if (!plan) return <div className="h-full" />

  if (session && session.step !== 'complete') {
    return (
      <Session
        session={session}
        busy={busy}
        onNext={goNext}
        onReveal={doReveal}
        onGrade={doGrade}
        onQuit={() => setSession(null)}
      />
    )
  }

  return (
    <Overview
      plan={plan}
      finished={finished}
      onStart={start}
      onDismiss={() => setFinished(null)}
    />
  )
}

/* ────────────────────────── 概览 ────────────────────────── */

function Overview({
  plan,
  finished,
  onStart,
  onDismiss,
}: {
  plan: TodayPlan
  finished: SessionState | null
  onStart: () => void
  onDismiss: () => void
}) {
  const haveTask = plan.reviewCards.length > 0 || plan.newCards.length > 0
  const total = plan.reviewCards.length + plan.newCards.length
  const minutes = Math.max(1, Math.round((plan.newCards.length * 45 + plan.reviewCards.length * 15) / 60))

  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="mx-auto w-full max-w-[560px] px-10 pt-[15vh] pb-16">
        <div className="flex items-baseline gap-2.5 text-[13px] text-ink3">
          <span>{formatDay(plan.today)}</span>
          <span className="text-ink3/50">·</span>
          <span>{weekdayName(plan.today)}</span>
        </div>

        {plan.totalCards === 0 ? (
          <EmptyLibrary />
        ) : finished ? (
          <Finished plan={plan} session={finished} onDismiss={onDismiss} />
        ) : haveTask ? (
          <>
            <h1 className="mt-4 text-[26px] font-medium leading-snug text-ink">
              今天要练 {total} 个字
            </h1>
            <p className="mt-2 text-[13px] text-ink3">预计 {minutes} 分钟，在纸上写</p>

            <div className="mt-9 border-t border-line">
              {plan.reviewCards.length > 0 && (
                <Row label="复习" value={`${plan.reviewCards.length} 个字`} />
              )}
              {plan.newCards.length > 0 && (
                <Row label="学新字" value={`${plan.newCards.length} 个字`} />
              )}
              {plan.learnedToday > 0 && <Row label="今天已学" value={`${plan.learnedToday} 个字`} muted />}
              {plan.totalNew > plan.newCards.length && (
                <Row label="字库未学" value={`${plan.totalNew - plan.newCards.length} 个字`} muted />
              )}
            </div>

            <div className="mt-10">
              <Button variant="primary" size="lg" onClick={onStart}>
                开始今天的练习
              </Button>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-[26px] font-medium leading-snug text-ink">今天的字练完了</h1>
            <p className="mt-2 text-[13px] text-ink3">
              {plan.nextDue
                ? `下次复习：${relativeDue(plan.nextDue, plan.today)}，${plan.nextDueCount} 个字`
                : '暂时没有安排复习'}
            </p>

            {plan.totalNew > 0 && (
              <p className="mt-6 text-[13px] leading-6 text-ink2">
                字库里还有 {plan.totalNew} 个字没学。今天的新字额度已经用完，明天继续。
              </p>
            )}

            <div className="mt-10 flex items-center gap-3">
              <Button variant="secondary" onClick={() => (location.hash = '#library')}>
                打开字库
              </Button>
              <a
                href="#settings"
                className="text-[13px] text-ink3 underline-offset-4 hover:text-ink hover:underline"
              >
                调整每天的新字数量
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, muted }: { label: string; value: string; muted?: boolean }) {
  return (
    <div className="flex items-baseline justify-between border-b border-line py-3.5">
      <span className={`text-[13px] ${muted ? 'text-ink3' : 'text-ink2'}`}>{label}</span>
      <span className={`tabular text-[13px] ${muted ? 'text-ink3' : 'text-ink'}`}>{value}</span>
    </div>
  )
}

function EmptyLibrary() {
  return (
    <>
      <h1 className="mt-4 text-[26px] font-medium leading-snug text-ink">还没有要练的字</h1>
      <p className="mt-2 max-w-[420px] text-[13px] leading-6 text-ink2">
        把平时写不出来的字加进来，给它配一个词语。复习时先看词语和拼音默写，写不出来的会重新学一遍。
      </p>
      <div className="mt-9">
        <Button variant="primary" size="lg" onClick={() => (location.hash = '#library')}>
          添加第一个字
        </Button>
      </div>
    </>
  )
}

function Finished({ plan, session, onDismiss }: { plan: TodayPlan; session: SessionState; onDismiss: () => void }) {
  const correct = session.stats.hard + session.stats.good
  const total = session.answered

  return (
    <>
      <h1 className="mt-4 text-[26px] font-medium leading-snug text-ink">今天的字都练完了</h1>
      <p className="mt-2 text-[13px] text-ink3">
        判定 {total} 次，通过 {correct} 次
        {session.round > 1 && ` · 重学 ${session.round} 轮`}
      </p>

      <div className="mt-9 border-t border-line">
        <Row label="不会" value={`${session.stats.again} 次`} muted />
        <Row label="不确定" value={`${session.stats.unsure} 次`} muted />
        <Row label="会但生疏" value={`${session.stats.hard} 次`} muted />
        <Row label="会了" value={`${session.stats.good} 次`} muted />
      </div>

      <p className="mt-6 text-[13px] leading-6 text-ink2">
        {plan.nextDue
          ? `下次复习：${relativeDue(plan.nextDue, plan.today)}，${plan.nextDueCount} 个字。`
          : '暂时没有安排复习。'}
      </p>

      <div className="mt-9 flex items-center gap-3">
        <Button variant="secondary" onClick={onDismiss}>
          回到今天
        </Button>
      </div>
    </>
  )
}

/* ────────────────────────── 会话 ────────────────────────── */

function Session({
  session,
  busy,
  onNext,
  onReveal,
  onGrade,
  onQuit,
}: {
  session: SessionState
  busy: boolean
  onNext: () => void
  onReveal: () => void
  onGrade: (g: Grade) => void
  onQuit: () => void
}) {
  const card = currentCard(session)
  if (!card) return null

  const quizzing = session.step.endsWith('quiz')
  const learnMode = session.step.endsWith('learn') ? 'learn' : 'quiz'
  const total = session.queue.length
  const index = Math.min(session.index + 1, total)
  const pct = total > 0 ? Math.round(((index - (quizzing && !session.revealed ? 1 : 0)) / total) * 100) : 0

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between px-10 pt-7">
        <div className="flex items-baseline gap-3">
          <span className="text-[13px] font-medium tracking-wide text-ink">
            {stepLabel(session.step, session.round)}
          </span>
          <span className="tabular text-[13px] text-ink3">
            {index} / {total}
          </span>
        </div>
        <button
          type="button"
          onClick={onQuit}
          className="rounded px-2 py-1 text-[13px] text-ink3 transition-colors hover:bg-raise hover:text-ink"
        >
          结束
        </button>
      </header>

      <div className="mx-10 mt-3.5 h-[3px] shrink-0 overflow-hidden rounded-full bg-sunk">
        <div
          className="h-full rounded-full bg-ink transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-10 py-8">
        <div key={`${session.step}-${card.id}-${session.revealed ? 'r' : 'q'}`} className="fade-in">
          <HanziCard card={card} mode={learnMode} revealed={session.revealed} />
        </div>

        <div className="mt-14 flex flex-col items-center">
          {learnMode === 'learn' ? (
            <>
              <Button variant="primary" size="lg" onClick={onNext} className="min-w-[168px]">
                写完了
              </Button>
              <p className="mt-3 text-[12px] text-ink3">在纸上把字写几遍，然后按空格继续</p>
            </>
          ) : !session.revealed ? (
            <>
              <Button variant="primary" size="lg" onClick={onReveal} className="min-w-[168px]">
                看答案
              </Button>
              <p className="mt-3 text-[12px] text-ink3">照着词语和拼音在纸上默写，写完再看答案</p>
            </>
          ) : (
            <>
              <p className="mb-3.5 text-[13px] text-ink2">写得出来吗？</p>
              <GradeRow onGrade={onGrade} disabled={busy} />
              <p className="mt-3 text-[12px] text-ink3">按 1 到 4 直接选择</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
