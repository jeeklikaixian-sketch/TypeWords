import assert from 'node:assert/strict'
import { test } from 'node:test'
import { library, example, scenes } from '../app/features/phrases/library.ts'
import { grade, record, exerciseKey } from '../app/features/phrases/progress.ts'

test('each lesson has a stable key, a collocation inside the example, and a grammar breakdown', () => {
  assert.equal(new Set(library.map(row => row.id)).size, library.length)
  for (const scene of scenes) assert.ok(library.some(row => row.scene === scene))
  for (const row of library) {
    assert.ok(example(row).toLowerCase().includes(row.phrase))
    assert.ok(row.phrase.split(' ').includes(row.word))
    assert.ok(row.parts.length >= 2 && row.parts.every(([role, words]) => role && words))
  }
})
test('the upstream checker handles native text, spacing, case and smart apostrophes', () => {
  assert.ok(grade('  WE take   a break. ', 'We take a break.'))
  assert.ok(grade('I’ll follow up.', "I'll follow up."))
  assert.ok(!grade('I take note.', 'I take notes.'))
  assert.ok(!grade('I take notes', 'I take notes.'))
})
test('mistakes survive a correction until a clean review of the same target and mode', () => {
  const ex = { id: 'take-notes', target: 'sentence', mode: 'listen' }
  const key = exerciseKey(ex)
  let state = record({}, ex, false, false)
  state = record(state, ex, true, false)
  state = record(state, { ...ex, target: 'phrase' }, true, true)
  state = record(state, { ...ex, mode: 'copy' }, true, true)
  assert.equal(state[key].review, true)
  state = record(state, ex, true, true)
  assert.deepEqual(state[key], { ...ex, correct: 2, mistakes: 1, review: false })
})

import { readMailReturn } from '../app/features/phrases/mailReturn.ts'

test('mail return handles complete, partial and expired links only on phrase routes', () => {
  const parse = suffix => readMailReturn(new URL('https://example.org/TypeWords/phrases/' + suffix))
  assert.deepEqual(parse('#access_token=a&refresh_token=b&type=magiclink')?.tokens,
    { access_token: 'a', refresh_token: 'b' })
  assert.equal(parse('#access_token=a')?.error, 'incomplete')
  assert.equal(parse('#error=access_denied&error_code=otp_expired')?.error, 'otp_expired')
  assert.equal(parse('?error_code=otp_expired')?.error, 'otp_expired')
  assert.equal(parse('#lesson'), undefined)
  assert.equal(parse('../words/#access_token=a&refresh_token=b'), undefined)
})

import { matchingLessons, recommendations } from '../app/features/phrases/links.ts'
test('match British word families, preserve existing ids and keep new recommendations simple', () => {
  assert.equal(matchingLessons('Color')[0].id, 'colour-the-door')
  assert.equal(matchingLessons('station').length, 3)
  assert.equal(matchingLessons('GO')[0].id, 'go-to-the-station')
  assert.ok(library.some(row => row.id === 'take-notes'))
  const now = new Date(2026,11,13,12)
  const rows = recommendations({walk:{last_review:now},go:{last_review:new Date(2026,11,12)}},['color','ask'],now)
  assert.equal(rows[0].row.word,'walk')
  assert.equal(rows[0].today,true)
  assert.ok(rows.some(m=>m.row.word==='colour'))
  assert.ok(rows.every(m=>m.extra.length<=1 && m.row.scene!=='会议沟通'))
  assert.ok(!rows.some(m=>m.row.id==='ask-for-directions'))
  assert.deepEqual(recommendations({},[]),[])
})
