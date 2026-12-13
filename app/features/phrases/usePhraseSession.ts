// TypeWords Studio · 2026-12-13 · GPL-3.0
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { get, update } from 'idb-keyval'
import { example, library } from './library'
import {
  exerciseKey,
  grade,
  modeLabels,
  record,
  type Exercise,
  type Mode,
  type Progress,
  type Target,
} from './progress'

const progressKey = 'typewords-studio:phrases:progress:v1'
const cursorKey = 'typewords-studio:phrases:cursor:v1'

export function usePhraseSession(cloud?: {
  signedIn: { value: boolean }
  progress: { value: Progress }
  add: (exercise: Exercise, correct: boolean, cleanReview: boolean) => Promise<void>
}) {
  const current = ref<Exercise>({ id: library[0].id, target: 'sentence', mode: 'copy' })
  const item = computed(() => library.find(entry => entry.id === current.value.id)!)
  const expected = computed(() => (current.value.target === 'sentence' ? example(item.value) : item.value.phrase))
  const progress = ref<Progress>({})
  const saved = computed(() => Object.values(cloud?.signedIn.value ? cloud.progress.value : progress.value))
  const completed = computed(() => new Set(saved.value.filter(row => row.correct > 0).map(row => row.id)))
  const mistakes = computed(() => saved.value.filter(row => row.review && library.some(entry => entry.id === row.id)))
  const review = ref<Exercise[] | null>(null)
  const queue = computed<Exercise[]>(
    () =>
      review.value ??
      library.filter(entry => entry.scene === item.value.scene).map(entry => ({ ...current.value, id: entry.id }))
  )
  const position = computed(() => queue.value.findIndex(row => exerciseKey(row) === exerciseKey(current.value)))
  const answer = ref('')
  const result = ref<'right' | 'wrong' | null>(null)
  const hadError = ref(false)
  const ready = ref(false)
  const busy = ref(false)
  const warning = ref('')
  const field = ref<HTMLInputElement>()
  const hasAnswer = computed(() => current.value.mode === 'copy' || result.value === 'right')
  let storageAvailable = true

  function select(exercise: Exercise) {
    current.value = { id: exercise.id, mode: exercise.mode, target: exercise.target }
    answer.value = ''
    result.value = null
    hadError.value = false
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel()
  }

  function study(id: string, mode: Mode = current.value.mode, target: Target = current.value.target) {
    review.value = null
    select({ id, target, mode })
  }

  function beginReview() {
    if (!mistakes.value.length) return
    review.value = mistakes.value.map(({ id, mode, target }) => ({ id, mode, target }))
    select(review.value[0])
  }

  function move(offset: number) {
    const dest = queue.value[position.value + offset]
    if (dest) select(dest)
  }

  function focusField() {
    nextTick(() => field.value?.focus({ preventScroll: true }))
  }

  async function submit() {
    if (busy.value || !ready.value || !answer.value.trim() || result.value === 'right') return
    const exercise = { ...current.value }
    const right = grade(answer.value, expected.value)
    const cleanReview = right && !!review.value && !hadError.value
    const apply = (value: Progress = {}) => record(value, exercise, right, cleanReview)
    if (!right) hadError.value = true
    result.value = right ? 'right' : 'wrong'
    busy.value = true
    try {
      if (cloud?.signedIn.value) {
        try {
          await cloud.add(exercise, right, cleanReview)
        } catch {
          result.value = null
          warning.value = '无法保存这次作答，请重试。'
        }
        return
      }
      if (storageAvailable) {
        // IndexedDB serializes read-modify-write across tabs.
        let committed: Progress
        await update<Progress>(progressKey, data => (committed = apply(data)))
        progress.value = committed!
      } else {
        progress.value = apply(progress.value)
      }
    } catch {
      storageAvailable = false
      progress.value = apply(progress.value)
      warning.value = '浏览器暂时无法保存进度，本次练习仍可继续。'
    } finally {
      busy.value = false
    }
  }

  onMounted(async () => {
    try {
      const cursor = JSON.parse(localStorage.getItem(cursorKey) || 'null')
      if (
        cursor &&
        library.some(row => row.id === cursor.id) &&
        Object.hasOwn(modeLabels, cursor.mode) &&
        ['phrase', 'sentence'].includes(cursor.target)
      )
        select(cursor)
    } catch {
      /* Start at the first exercise if a saved cursor is unavailable. */
    }
    try {
      progress.value = (await get<Progress>(progressKey)) ?? {}
    } catch {
      storageAvailable = false
      warning.value = '浏览器暂时无法保存进度，本次练习仍可继续。'
    }
    ready.value = true
  })
  watch(current, value => {
    try {
      localStorage.setItem(cursorKey, JSON.stringify(value))
    } catch {
      /* Progress uses IndexedDB separately. */
    }
  })
  return {
    current,
    item,
    expected,
    completed,
    mistakes,
    review,
    queue,
    position,
    answer,
    result,
    field,
    ready,
    busy,
    warning,
    hasAnswer,
    study,
    move,
    beginReview,
    submit,
    focusField,
  }
}
