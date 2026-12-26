import { toLocalDateString } from '../data/ram_prasad/adherence';
import { Reminder } from '../types';

/** After this long, a missed dose is shown as late instead of "take it now". */
export const ALERT_WINDOW_MIN = 60;
export const SNOOZE_MIN = 10;
const RING_EVERY_MS = 60_000;
const RING_FOR_MS = 5 * 60_000;

export type DoseState = 'none' | 'upcoming' | 'due' | 'snoozed' | 'late' | 'done';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DAY_NAMES = ['sun(?:day)?', 'mon(?:day)?', 'tue(?:s|sday)?', 'wed(?:nesday)?', 'thu(?:rs?|rsday)?', 'fri(?:day)?', 'sat(?:urday)?'];
const ANY_DAY = `(?:${DAY_NAMES.join('|')})s?`;
const TIMES = '(?:once|twice|thrice|(?:\\d|one|two|three|four) times)';
const DAILY = new RegExp(`^(?:${TIMES} )?(?:daily|a day|per day|every ?day|each day)$|^every (?:morning|afternoon|evening|night)$`);
const WEEKDAYS = new RegExp(`^(?:(?:once a week|weekly) on |every |each |on )?${ANY_DAY}(?:(?:,? and |, ?| & | )${ANY_DAY})*$`);

const normalise = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/\.$/, '');

/**
 * Weekdays (0 = Sunday) on which to alert, or null when the wording isn't
 * clearly daily or a list of named days. It never guesses: ringing every day
 * for a weekly medicine could make someone take a dangerous dose.
 */
export const alertDays = (frequency: string): number[] | null => {
  const f = normalise(frequency);
  if (DAILY.test(f)) return [0, 1, 2, 3, 4, 5, 6];
  if (!WEEKDAYS.test(f)) return null;
  return DAY_NAMES.flatMap((name, i) => (new RegExp(`\\b${name}s?\\b`).test(f) ? [i] : []));
};

/** "Twice daily" has several doses, but a reminder holds one time. */
export const hasSeveralDoses = (frequency: string): boolean =>
  DAILY.test(normalise(frequency)) && /twice|thrice|times/.test(normalise(frequency)) && !/^(1|one) times/.test(normalise(frequency));

export const isValidTime = (time: string): boolean => TIME.test(time);

const scheduledAt = (r: Reminder, now: Date): number => {
  const [h, m] = r.time.split(':').map(Number);
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m).getTime();
};

/** When the current alert began: the dose time, or the end of today's snooze. */
export const alertStart = (r: Reminder, now: Date, snoozedUntil = 0): number => {
  const dose = scheduledAt(r, now);
  const snoozedToday = toLocalDateString(new Date(snoozedUntil)) === toLocalDateString(now);
  return snoozedToday ? Math.max(dose, snoozedUntil) : dose;
};

export const doseState = (r: Reminder, now: Date, snoozedUntil = 0): DoseState => {
  if (r.lastActionDate === toLocalDateString(now)) return 'done';
  if (!isValidTime(r.time) || !alertDays(r.frequency)?.includes(now.getDay())) return 'none';
  const dose = scheduledAt(r, now);
  // Added after today's time (compared to the minute): start from the next dose.
  if (r.createdAt && dose < Math.floor(r.createdAt / 60_000) * 60_000) return 'none';
  if (now.getTime() < dose) return 'upcoming';
  const start = alertStart(r, now, snoozedUntil);
  if (now.getTime() < start) return 'snoozed';
  return now.getTime() < start + ALERT_WINDOW_MIN * 60_000 ? 'due' : 'late';
};

/** Identifies one alert, so that it isn't sent twice. */
export const alertKey = (r: Reminder, now: Date, snoozedUntil = 0): string =>
  `${r.id}|${r.time}|${alertStart(r, now, snoozedUntil)}`;

export const shouldRing = (start: number, now: number, lastRing: number): boolean =>
  now - start <= RING_FOR_MS && now - lastRing >= RING_EVERY_MS;

/** Turns the AI parser's output into reminders. Entries without a real time are rejected, never guessed. */
export const toReminders = (parsed: unknown, now: Date): { reminders: Reminder[]; rejected: string[] } => {
  const reminders: Reminder[] = [];
  const rejected: string[] = [];
  (Array.isArray(parsed) ? parsed : []).forEach((item: any, i) => {
    const name = String(item?.name ?? '').trim() || 'Untitled reminder';
    if (!isValidTime(String(item?.time))) {
      rejected.push(name);
      return;
    }
    reminders.push({
      id: `r_${now.getTime()}_${i}`,
      name,
      time: String(item.time),
      frequency: String(item.frequency ?? '').trim() || 'Not specified',
      instructions: item.instructions ? String(item.instructions) : undefined,
      type: item.type === 'lifestyle' ? 'lifestyle' : 'medicine',
      history: [],
      createdAt: now.getTime()
    });
  });
  return { reminders, rejected };
};
