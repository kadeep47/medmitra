import { expect, it } from 'vitest';
import { Reminder } from '../types';
import { todaySummary } from './familyMessage';

const med = (over: Partial<Reminder>): Reminder => ({ id: 'a', name: 'A', time: '09:00', frequency: 'Daily', type: 'medicine', history: [], ...over });
const summary = (meds: Reminder[], now = new Date(2026, 11, 28, 12, 0)) => todaySummary(meds, now);

it('says only what is known about each medicine', () => {
  expect(summary([
    med({ id: 'a', name: 'A', history: [{ date: '2026-12-28', status: 'taken' }] }),
    med({ id: 'b', name: 'B', history: [{ date: '2026-12-28', status: 'skipped' }] }),
    med({ id: 'c', name: 'C' }),
    med({ id: 'd', name: 'D', time: '20:00' }),
    med({ id: 'e', name: 'Walk', type: 'lifestyle' }),
    med({ id: 'f', name: 'F', frequency: 'Tuesday' })
  ])).toBe('My medicines today:\n- A, 09:00: taken\n- B, 09:00: skipped\n- C, 09:00: not marked yet\n- D, 20:00: planned for later');
});

it('never leaves out a medicine without saying so', () => {
  expect(summary([
    med({ id: 'a', name: 'A', frequency: 'Every 2 days' }),
    med({ id: 'b', name: 'B', createdAt: new Date(2026, 11, 28, 11, 0).getTime() })
  ])).toBe('My medicines today:\n- A, 09:00 (Every 2 days): no alarm set\n- B, 09:00: added today, after this time');
});

it('handles a day with none', () => expect(summary([])).toContain('no medicines planned'));

it("just after midnight, does not call last night's dose today's", () => {
  const night = med({ time: '23:55', history: [{ date: '2026-12-27', status: 'taken' }] });
  expect(summary([night], new Date(2026, 11, 28, 0, 10))).toBe('My medicines today:\n- A, 23:55: planned for later');
});
