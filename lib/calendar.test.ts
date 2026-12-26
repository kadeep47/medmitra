import { describe, expect, it } from 'vitest';

import { Reminder } from '../types';
import { buildCalendar } from './calendar';

const now = new Date('2026-12-28T12:00:00'); // a Monday
const med = (over: Partial<Reminder> = {}): Reminder => ({
  id: 'r1', name: 'BP tablet', time: '09:00', frequency: 'Daily', type: 'medicine', history: [], ...over
});

describe('buildCalendar', () => {
  it('writes a repeating event with an alarm, in local time', () => {
    const { text, count } = buildCalendar([med()], now);
    expect(count).toBe(1);
    expect(text).toContain('RRULE:FREQ=DAILY\r\n');
    expect(text).toContain('DTSTART:20261229T090000\r\n'); // 09:00 today has passed
    expect(text).toContain('BEGIN:VALARM\r\n');
    expect(text.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(text.endsWith('END:VCALENDAR\r\n')).toBe(true);
  });

  it('starts on the right weekday', () => {
    const { text } = buildCalendar([med({ frequency: 'Wed and Fri' })], now);
    expect(text).toContain('RRULE:FREQ=WEEKLY;BYDAY=WE,FR\r\n');
    expect(text).toContain('DTSTART:20261230T090000\r\n');
  });

  it('leaves out reminders it does not understand', () => {
    expect(buildCalendar([med({ frequency: 'Weekly' }), med({ time: 'x' })], now).count).toBe(0);
  });

  it('escapes text so a name cannot add calendar fields', () => {
    const { text } = buildCalendar([med({ name: 'A; B, C\r\nATTENDEE:x' })], now);
    expect(text).toContain('SUMMARY:A\\; B\\, C\\nATTENDEE:x\r\n');
    expect(text).not.toMatch(/^ATTENDEE/m);
  });

  it('folds long lines to 75 bytes, including Hindi', () => {
    const { text } = buildCalendar([med({ name: 'दवा '.repeat(40) })], now);
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
  });
});
