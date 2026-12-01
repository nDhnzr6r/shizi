/**
 * 拼音：由 pinyin-pro 自动生成，多音字在添加时可以手动修改。
 */
import { pinyin } from 'pinyin-pro'

/** 单字读音，取词语中的实际读音更准，所以优先从词语上下文里取 */
export function charPinyinOf(char: string): string {
  const arr = pinyin(char, { type: 'array', toneType: 'symbol' })
  return arr[0] ?? ''
}

export function wordPinyinOf(word: string): string {
  return pinyin(word, { toneType: 'symbol', type: 'string' }).replace(/\s+/g, ' ')
}

export function wordPinyinList(word: string): string[] {
  return pinyin(word, { type: 'array', toneType: 'symbol' })
}

/**
 * 词语中目标字的位置。用于把提示词里的目标字挖空。
 * 同一个词里出现多次时全部标出。
 */
export function targetIndexes(word: string, char: string): number[] {
  const out: number[] = []
  for (let i = 0; i < word.length; i++) {
    if (word[i] === char) out.push(i)
  }
  return out
}

/** 词语拼音中对准目标字的那一段 */
export function targetPinyin(word: string, char: string): string {
  const idx = targetIndexes(word, char)
  const list = wordPinyinList(word)
  if (idx.length === 0 || list.length !== word.length) return charPinyinOf(char)
  return list[idx[0]]
}
