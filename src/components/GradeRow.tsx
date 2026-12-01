import type { Grade } from '../lib/srs'
import { GRADES, GRADE_HINT, GRADE_LABEL } from '../lib/srs'

const STYLE: Record<Grade, { ring: string; text: string; fill: string }> = {
  again: {
    ring: 'border-seal/35 hover:border-seal',
    text: 'text-seal',
    fill: 'hover:bg-seal-soft',
  },
  unsure: {
    ring: 'border-ochre/35 hover:border-ochre',
    text: 'text-ochre',
    fill: 'hover:bg-ochre-soft',
  },
  hard: {
    ring: 'border-slate/35 hover:border-slate',
    text: 'text-slate',
    fill: 'hover:bg-slate-soft',
  },
  good: {
    ring: 'border-jade/35 hover:border-jade',
    text: 'text-jade',
    fill: 'hover:bg-jade-soft',
  },
}

export default function GradeRow({
  onGrade,
  disabled,
}: {
  onGrade: (g: Grade) => void
  disabled?: boolean
}) {
  return (
    <div className="grid w-full max-w-[620px] grid-cols-4 gap-2.5">
      {GRADES.map((g, i) => {
        const s = STYLE[g]
        return (
          <button
            key={g}
            type="button"
            disabled={disabled}
            onClick={() => onGrade(g)}
            title={GRADE_HINT[g]}
            className={`group flex h-[58px] flex-col items-center justify-center rounded-md border bg-surface transition-colors duration-150 disabled:opacity-40 ${s.ring} ${s.fill}`}
          >
            <span className={`text-[14px] font-medium ${s.text}`}>{GRADE_LABEL[g]}</span>
            <span className="mt-0.5 text-[11px] tabular text-ink3">{i + 1}</span>
          </button>
        )
      })}
    </div>
  )
}
