import { Reminder } from '../types';
import { Dose } from './reminders';

/** Today's medicines in plain words. Only says "taken" for doses the user marked. Habits are left out. */
export const todaySummary = (medications: Reminder[], doses: Record<string, Dose>): string => {
  const lines = medications.flatMap(r => {
    const dose = doses[r.id];
    if (r.type !== 'medicine' || !dose || dose.state === 'none') return [];
    const status =
      dose.state === 'done' ? r.history.find(h => h.date === dose.date)?.status ?? 'marked'
        : dose.state === 'upcoming' ? 'planned for later'
        : 'not marked yet';
    return [`- ${r.name}, ${r.time}: ${status}`];
  });
  return lines.length ? `My medicines today:\n${lines.join('\n')}` : 'I have no medicines planned today.';
};
