// TypeWords Studio · 2026-12-13 · GPL-3.0
import { isWholePracticeInputCorrect } from '../../core/composables/practice-words/visible-word-typing.ts'

export const modeLabels = { copy: '跟打', listen: '听写', recall: '默写' } as const
export type Mode = keyof typeof modeLabels
export type Target = 'phrase' | 'sentence'
export interface Exercise {
  id: string
  target: Target
  mode: Mode
}
export interface Result extends Exercise {
  correct: number
  mistakes: number
  review: boolean
}
export type Progress = Record<string, Result>
export const exerciseKey = (item: Exercise) => [item.id, item.target, item.mode].join('/')

export function grade(answer: string, expected: string) {
  const normalize = (text: string) => text.trim().replace(/\s+/g, ' ').replace(/[‘’]/g, "'")
  return isWholePracticeInputCorrect(normalize(answer), normalize(expected), true)
}

export function record(progress: Progress, item: Exercise, correct: boolean, cleanReview: boolean): Progress {
  const key = exerciseKey(item)
  const previous = progress[key]
  return {
    ...progress,
    [key]: {
      ...item,
      correct: (previous?.correct ?? 0) + Number(correct),
      mistakes: (previous?.mistakes ?? 0) + Number(!correct),
      review: !correct || (!!previous?.review && !cleanReview),
    },
  }
}
