import { library, example } from './library.ts'

export const british = (word: string) => word.trim().toLowerCase().replace(/^(re)?color(?=ful$|$)/, '$1colour').replace(/^watercolor$/, 'watercolour')
export function matchingLessons(word: string) {
  const key = british(word)
  return library.filter(
    row =>
      row.word === key || (key === 'station' && row.scene === '去车站') || (key === 'recolour' && row.word === 'colour')
  )
}

type History = Record<string, { last_review?: string | number | Date; reps?: number }>
export function recommendations(cards: History, familiar: string[], now = new Date()) {
  const today = new Set<string>()
  const seen = new Set(familiar.map(british))
  for (const [word, card] of Object.entries(cards)) {
    if (!card?.last_review && !card?.reps) continue
    seen.add(british(word))
    if (card.last_review && new Date(card.last_review).toDateString() === now.toDateString()) today.add(british(word))
  }
  const basic = new Set('i we my the a to at every day is this our in on for'.split(' '))
  return library
    .filter(row => row.scene !== '会议沟通')
    .flatMap(row => {
      const keys = [row.word]
      if (row.scene === '去车站') keys.push('station')
      if (!keys.some(key => seen.has(key))) return []
      const extra = new Set(
        example(row)
          .toLowerCase()
          .match(/[a-z]+/g)
          ?.filter(w => !basic.has(w) && !seen.has(w))
      )
      if (extra.size > 1) return []
      return [{ row, today: keys.some(key => today.has(key)), extra: [...extra] }]
    })
    .sort((a, b) => Number(b.today) - Number(a.today) || a.extra.length - b.extra.length)
}
