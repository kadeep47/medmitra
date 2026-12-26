import { describe, expect, it } from 'vitest';

import { Reminder } from '../types';
import { alertDays, alertKey, doseState, hasSeveralDoses, shouldRing, toReminders } from './reminders';

const at = (hhmm: string, day = 28) => new Date(`2026-12-${day}T${hhmm}:00`); // 28 Dec 2026 is a Monday
const med = (over: Partial<Reminder> = {}): Reminder => ({
  id: 'r1', name: 'BP tablet', time: '09:00', frequency: 'Daily', type: 'medicine', history: [], ...over
});

describe('alertDays', () => {
  it('understands daily wording', () => {
    for (const f of ['Daily', 'every day', 'Everyday', 'once a day', 'Twice daily', '3 times a day', 'Every morning']) {
      expect(alertDays(f), f).toHaveLength(7);
    }
  });

  it('understands named weekdays', () => {
    expect(alertDays('Every Monday')).toEqual([1]);
    expect(alertDays('Weekly on Sunday')).toEqual([0]);
    expect(alertDays('Mon, Wed and Fri')).toEqual([1, 3, 5]);
  });

  it('never guesses: a wrong daily alarm for a weekly medicine is dangerous', () => {
    for (const f of ['Weekly', 'Once a week', 'Every other day', 'Alternate days', 'Every 2 days', 'As needed',
      'Monthly', 'First Monday of the month', 'Every 8 hours', 'Daily for 5 days', 'Not daily', 'Not specified', '']) {
      expect(alertDays(f), f).toBeNull();
    }
  });
});

describe('hasSeveralDoses', () => {
  it('flags wording that needs more than one alarm time', () => {
    expect(hasSeveralDoses('Twice daily')).toBe(true);
    expect(hasSeveralDoses('3 times a day')).toBe(true);
    expect(hasSeveralDoses('Daily')).toBe(false);
    expect(hasSeveralDoses('Once a day')).toBe(false);
  });
});

describe('doseState', () => {
  it('goes from upcoming to due to late', () => {
    expect(doseState(med(), at('08:59'))).toBe('upcoming');
    expect(doseState(med(), at('09:00'))).toBe('due');
    expect(doseState(med(), at('09:59'))).toBe('due');
    expect(doseState(med(), at('10:00'))).toBe('late');
  });

  it('stops once the dose is marked, and starts again the next day', () => {
    const taken = med({ lastActionDate: '2026-12-28', lastActionStatus: 'taken' });
    expect(doseState(taken, at('09:05'))).toBe('done');
    expect(doseState(taken, at('09:05', 29))).toBe('due');
  });

  it('uses the local date, so an early dose is not counted as yesterday', () => {
    expect(doseState(med({ time: '04:00', lastActionDate: '2026-12-27' }), at('04:00'))).toBe('due');
  });

  it('only alerts on the named day', () => {
    const weekly = med({ frequency: 'Every Monday' });
    expect(doseState(weekly, at('09:00', 28))).toBe('due');
    expect(doseState(weekly, at('09:00', 29))).toBe('none');
  });

  it('gives no alert for wording it does not understand or a broken time', () => {
    expect(doseState(med({ frequency: 'Weekly' }), at('09:00'))).toBe('none');
    expect(doseState(med({ time: '25:99' }), at('09:00'))).toBe('none');
  });

  it('does not alert for a time that had passed when the reminder was added', () => {
    expect(doseState(med({ createdAt: at('09:30').getTime() }), at('09:31'))).toBe('none');
    expect(doseState(med({ createdAt: at('09:00').getTime() + 30000 }), at('09:01'))).toBe('due');
  });

  it('stays quiet while snoozed, then alerts again', () => {
    const until = at('09:20').getTime();
    expect(doseState(med(), at('09:15'), until)).toBe('snoozed');
    expect(doseState(med(), at('09:20'), until)).toBe('due');
  });

  it('a snooze from yesterday does not affect today', () => {
    const old = at('09:20', 27).getTime();
    expect(doseState(med(), at('08:00'), old)).toBe('upcoming');
    expect(doseState(med(), at('09:00'), old)).toBe('due');
  });
});

describe('alertKey', () => {
  it('is the same through one alert and changes after a snooze or a new day', () => {
    const k = alertKey(med(), at('09:00'));
    expect(alertKey(med(), at('09:30'))).toBe(k);
    expect(alertKey(med(), at('09:20'), at('09:20').getTime())).not.toBe(k);
    expect(alertKey(med(), at('09:00', 29))).not.toBe(k);
  });
});

describe('shouldRing', () => {
  it('rings once a minute for the first five minutes', () => {
    const t = at('09:00').getTime();
    expect(shouldRing(t, t, 0)).toBe(true);
    expect(shouldRing(t, t + 15000, t)).toBe(false);
    expect(shouldRing(t, t + 60000, t)).toBe(true);
    expect(shouldRing(t, t + 6 * 60000, t + 5 * 60000)).toBe(false);
  });
});

describe('toReminders', () => {
  it('keeps valid entries', () => {
    const { reminders, rejected } = toReminders([{ name: 'Iron pill', time: '10:00', frequency: 'Daily', type: 'medicine' }], at('08:00'));
    expect(rejected).toEqual([]);
    expect(reminders[0]).toMatchObject({ name: 'Iron pill', time: '10:00', frequency: 'Daily', createdAt: at('08:00').getTime() });
  });

  it('rejects a bad time instead of quietly using 09:00', () => {
    const { reminders, rejected } = toReminders([{ name: 'Iron pill', time: 'morning', type: 'medicine' }, { name: 'X', time: '25:00' }], at('08:00'));
    expect(reminders).toEqual([]);
    expect(rejected).toEqual(['Iron pill', 'X']);
  });

  it('does not assume daily when the frequency is missing', () => {
    const [r] = toReminders([{ name: 'Iron pill', time: '10:00', type: 'medicine' }], at('08:00')).reminders;
    expect(alertDays(r.frequency)).toBeNull();
  });

  it('survives junk', () => {
    expect(toReminders(null, at('08:00'))).toEqual({ reminders: [], rejected: [] });
    expect(toReminders([null], at('08:00')).reminders).toEqual([]);
  });
});
