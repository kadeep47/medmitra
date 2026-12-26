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

const DAY_MS = 86_400_000;

/** One dose on one day. `start` is when its alert began: the planned time, or the end of a snooze. */
export interface Dose {
  state: DoseState;
  date: string;
  start: number;
}

const doseOn = (r: Reminder, day: Date, now: Date, snoozedUntil: number): Dose => {
  const date = toLocalDateString(day);
  const [h, m] = isValidTime(r.time) ? r.time.split(':').map(Number) : [0, 0];
  const planned = new Date(day.getFullYear(), day.getMonth(), day.getDate(), h, m).getTime();
  // A snooze belongs to the dose it follows, even when it ends after midnight.
  const snoozed = snoozedUntil > planned && snoozedUntil < planned + DAY_MS;
  const start = snoozed ? snoozedUntil : planned;
  const as = (state: DoseState): Dose => ({ state, date, start });

  if (r.lastActionDate === date || r.history.some(e => e.date === date)) return as('done');
  if (!isValidTime(r.time) || !alertDays(r.frequency)?.includes(day.getDay())) return as('none');
  // Added after that day's time (compared to the minute): start from the next dose.
  if (r.createdAt && planned < Math.floor(r.createdAt / 60_000) * 60_000) return as('none');
  if (now.getTime() < planned) return as('upcoming');
  if (now.getTime() < start) return as('snoozed');
  return as(now.getTime() < start + ALERT_WINDOW_MIN * 60_000 ? 'due' : 'late');
};

/**
 * The dose to show now: last night's while its alert would still be running after midnight,
 * otherwise today's. A marked one stays too, or a second tap would be saved for tonight,
 * but it never hides one that is due.
 */
export const currentDose = (r: Reminder, now: Date, snoozedUntil = 0): Dose => {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const last = doseOn(r, yesterday, now, snoozedUntil);
  const today = doseOn(r, now, now, snoozedUntil);
  const justDone = last.state === 'done' && (today.state === 'upcoming' || today.state === 'none') && now.getTime() < last.start + ALERT_WINDOW_MIN * 60_000;
  return last.state === 'due' || last.state === 'snoozed' || justDone ? last : today;
};

/** Today's dose by the calendar, even if last night's is still on screen. */
export const doseToday = (r: Reminder, now: Date): Dose => doseOn(r, now, now, 0);

export const doseState = (r: Reminder, now: Date, snoozedUntil = 0): DoseState => currentDose(r, now, snoozedUntil).state;

/** Records an action against the day the dose was planned for, which may be yesterday. */
export const recordAction = (r: Reminder, action: 'taken' | 'skipped', date: string): Reminder => ({
  ...r,
  ...(r.lastActionDate && r.lastActionDate > date ? {} : { lastActionDate: date, lastActionStatus: action }),
  history: [...r.history.filter(e => e.date !== date), { date, status: action }]
});

/** Removes the action for one day only. */
export const undoAction = (r: Reminder, date: string): Reminder => ({
  ...r,
  ...(r.lastActionDate === date ? { lastActionDate: undefined, lastActionStatus: undefined } : {}),
  history: r.history.filter(e => e.date !== date)
});

/** Identifies one alert, so that it isn't sent twice. */
export const alertKey = (r: Reminder, now: Date, snoozedUntil = 0): string =>
  `${r.id}|${r.time}|${currentDose(r, now, snoozedUntil).start}`;

export const keepRecentKeys = (keys: string[], now: number): string[] =>
  keys.filter(k => now - Number(k.split('|').pop()) < 2 * DAY_MS);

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
