import test from 'node:test'
import assert from 'node:assert/strict'
import { moveDay, weekStart, weekDays, editChanged, pendingEdition } from '../lib/editor.ts'

test('week stays on established calendar dates across DST, month, and year boundaries', () => {
  assert.equal(weekStart('2026-03-08'), '2026-03-02')
  assert.equal(moveDay('2026-03-08', 1), '2026-03-09')
  assert.deepEqual(weekDays('2027-01-01'), ['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03'])
})
test('unsaved editor round trips incomplete text without treating a corrupted value as work', () => {
  const original = {id:'', headline:'', body:'', channel:'LinkedIn', stage:'Draft', date:'2026-12-17'}
  const value = {...original, headline:'Creator update', date:''}
  assert.equal(editChanged(value, original), true)
  assert.equal(editChanged(original, original), false)
  assert.deepEqual(pendingEdition(JSON.stringify({value, original}), ['LinkedIn']), {value, original})
  assert.throws(() => pendingEdition(JSON.stringify({value:{...value, date:'2026-02-31'}, original}), ['LinkedIn']))
  assert.throws(() => pendingEdition(JSON.stringify({value:{...value, id:'other'}, original}), ['LinkedIn']))
})
