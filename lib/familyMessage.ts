import { Reminder } from '../types';
import { alertDays, Dose } from './reminders';

/**
 * Today's medicines in plain words. Only says "taken" for doses the user marked. Habits are left out.
 * A medicine is skipped only when its named days don't include today.
 */
export const todaySummary = (medications: Reminder[], doses: Record<string, Dose>): string => {
  const lines = medications.flatMap(r => {
    const dose = doses[r.id];
    if (r.type !== 'medicine' || !dose) return [];
    if (dose.state === 'none') {
      const days = alertDays(r.frequency);
      if (!days) return [`- ${r.name}, ${r.time} (${r.frequency}): no alarm set`];
      return days.includes(new Date(`${dose.date}T12:00`).getDay()) ? [`- ${r.name}, ${r.time}: added today, after this time`] : [];
    }
    const status =
      dose.state === 'done' ? r.history.find(h => h.date === dose.date)?.status ?? 'marked'
        : dose.state === 'upcoming' ? 'planned for later'
        : 'not marked yet';
    return [`- ${r.name}, ${r.time}: ${status}`];
  });
  return lines.length ? `My medicines today:\n${lines.join('\n')}` : 'I have no medicines planned today.';
};
