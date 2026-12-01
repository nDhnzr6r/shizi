import type { Card } from '../lib/db'
import { targetIndexes } from '../lib/pinyin'

interface Props {
  card: Card
  mode: 'learn' | 'quiz'
  revealed: boolean
}

/** 词语里的目标字用朱红标出 */
function WordLine({ word, char }: { word: string; char: string }) {
  const idx = new Set(targetIndexes(word, char))
  const chars = Array.from(word)
  return (
    <div className="hanzi text-[26px] leading-[32px]">
      {chars.map((c, i) => (
        <span key={i} className={idx.has(i) ? 'text-seal' : 'text-ink'}>
          {c}
        </span>
      ))}
    </div>
  )
}

/** 考试时把词语中的目标字挖空 */
function MaskedWord({ word, char }: { word: string; char: string }) {
  const idx = new Set(targetIndexes(word, char))
  const chars = Array.from(word)
  return (
    <div className="hanzi text-[26px] leading-[32px]">
      {chars.map((c, i) =>
        idx.has(i) ? (
          <span
            key={i}
            className="mx-[2px] inline-block h-[30px] w-[26px] align-bottom rounded-[3px] border border-dashed border-line-strong bg-sunk/40"
          />
        ) : (
          <span key={i} className="text-ink">
            {c}
          </span>
        ),
      )}
    </div>
  )
}

export default function HanziCard({ card, mode, revealed }: Props) {
  const showChar = mode === 'learn' || revealed
  const quizzing = mode === 'quiz' && !revealed

  return (
    <div className="flex flex-col items-center">
      <div
        className={`relative flex h-[176px] w-[176px] items-center justify-center rounded-lg transition-colors duration-200 ${
          showChar
            ? 'border-[1.5px] border-line-strong bg-surface'
            : 'border-[1.5px] border-dashed border-line-strong'
        }`}
      >
        {showChar ? (
          <span key={card.char} className="hanzi card-in text-[108px] leading-none text-ink">
            {card.char}
          </span>
        ) : (
          <span className="text-[11px] tracking-[0.2em] text-ink3/50">在纸上写</span>
        )}
      </div>

      <div className="mt-6 h-6 text-[17px] leading-6 tracking-[0.08em] text-ink2">
        {quizzing ? card.wordPinyin : card.charPinyin}
      </div>

      <div className="mt-1.5 h-8">
        {quizzing ? (
          <MaskedWord word={card.word} char={card.char} />
        ) : (
          <WordLine word={card.word} char={card.char} />
        )}
      </div>
    </div>
  )
}
