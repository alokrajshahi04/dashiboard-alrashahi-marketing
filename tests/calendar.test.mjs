import test from 'node:test';
import assert from 'node:assert/strict';
import { createCalendar, validDate } from '../lib/calendar.ts';
const generated = new Date('2026-06-03T12:34:56Z');
const item = { id: 'test-1', date: '2027-01-07', headline: 'Big news', channel: 'LinkedIn', stage: 'Ready', body: 'Private caption' };

test('exports a transparent all-day event with no caption', () => {
  const out = createCalendar([item], generated);
  assert.match(out, /UID:test-1@marketmate\.invalid\r\nDTSTAMP:20260603T123456Z/);
  assert.match(out, /DTSTART;VALUE=DATE:20270107\r\nTRANSP:TRANSPARENT/);
  assert.match(out, /SUMMARY:LinkedIn: Big news/);
  assert.doesNotMatch(out, /Private caption/);
});

test('escapes delimiters and folds unicode without inserting event lines', () => {
  const out = createCalendar([{ ...item, headline: 'x\r\nEND:VEVENT!,;\\' + '🪻漢'.repeat(100) }], generated);
  assert.equal((out.match(/^END:VEVENT\r?$/gm) ?? []).length, 1);
  assert.match(out, /x\\nEND:VEVENT!\\,\\;\\\\/);
  assert.ok(out.split('\r\n').every(row => Buffer.byteLength(row) <= 75));
  assert.ok(out.includes('\r\n '));
});

test('rejects impossible dates and invalid event IDs', () => {
  assert.ok(validDate('2028-02-29'));
  assert.ok(!validDate('2027-02-29'));
  assert.throws(() => createCalendar([{ ...item, id: 'wrong\nUID' }], generated));
});
