import { Reminder } from '../types';
import { alertDays, isValidTime } from './reminders';

const BYDAY = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const pad = (n: number) => String(n).padStart(2, '0');

const escapeText = (s: string) =>
  s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n');

/** RFC 5545 allows 75 bytes a line; longer lines continue after a space. */
const fold = (line: string): string => {
  const encoder = new TextEncoder();
  let out = '';
  let bytes = 0;
  for (const ch of line) {
    const size = encoder.encode(ch).length;
    if (bytes + size > 75) {
      out += '\r\n ';
      bytes = 1;
    }
    out += ch;
    bytes += size;
  }
  return out;
};

const localStamp = (d: Date) =>
  `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

/** An .ics file with a repeating alarm for each reminder, so the phone's calendar can ring when the app is closed. */
export const buildCalendar = (medications: Reminder[], now: Date): { text: string; count: number } => {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//MediMitra//Reminders//EN'];
  let count = 0;

  for (const r of medications) {
    const days = alertDays(r.frequency);
    if (!days || !isValidTime(r.time)) continue;
    const [h, m] = r.time.split(':').map(Number);
    // Built afresh for each day, so a clock change on one day can't shift the time on the next.
    const onDay = (offset: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset, h, m);
    let offset = 0;
    while (onDay(offset) <= now || !days.includes(onDay(offset).getDay())) offset++;
    const first = onDay(offset);

    lines.push(
      'BEGIN:VEVENT',
      `UID:${escapeText(r.id)}@medimitra`,
      `DTSTAMP:${now.toISOString().replace(/[-:]|\.\d{3}/g, '')}`,
      `DTSTART:${localStamp(first)}`,
      'DURATION:PT10M',
      days.length === 7 ? 'RRULE:FREQ=DAILY' : `RRULE:FREQ=WEEKLY;BYDAY=${days.map(d => BYDAY[d]).join(',')}`,
      `SUMMARY:${escapeText(r.name)}`,
      ...(r.instructions ? [`DESCRIPTION:${escapeText(r.instructions)}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escapeText(r.name)}`, 'TRIGGER:PT0S', 'END:VALARM',
      'END:VEVENT'
    );
    count++;
  }

  lines.push('END:VCALENDAR');
  return { text: lines.map(fold).join('\r\n') + '\r\n', count };
};
