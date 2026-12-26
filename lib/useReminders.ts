import { useEffect, useMemo, useRef, useState } from 'react';

import { closeAllExcept, notify, ring, unlockSound } from '../services/alerts';
import { Reminder } from '../types';
import { alertKey, currentDose, Dose, keepRecentKeys, shouldRing, SNOOZE_MIN } from './reminders';

const STORE = 'mm_reminder_alerts';
const TICK_MS = 5_000;

interface Saved {
  /** Alerts already sent, so a reload doesn't send them again. */
  sent: string[];
  snoozed: Record<string, number>;
}

const load = (): Saved => {
  try {
    return { sent: [], snoozed: {}, ...JSON.parse(localStorage.getItem(STORE) ?? '{}') };
  } catch {
    return { sent: [], snoozed: {} };
  }
};

const save = (s: Saved) => {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    // Works for this visit only.
  }
};

/** Part of a reset: the demo reuses the same reminders, so old snoozes would hide them. */
export const clearReminderAlerts = () => {
  try {
    localStorage.removeItem(STORE);
  } catch {
    // Nothing was stored.
  }
};

export interface DueReminder extends Reminder {
  /** The day the dose was planned for, which is yesterday just after midnight. */
  doseDate: string;
}

const NONE: Reminder[] = [];

/** Watches the clock while the app is open, and rings and notifies when a reminder is due. */
export const useReminders = (loaded: Reminder[] | undefined) => {
  const medications = loaded ?? NONE;
  const [now, setNow] = useState(() => new Date());
  const [saved, setSaved] = useState(load);
  const lastRing = useRef(0);
  const dueKeys = useRef<string[]>([]);
  const sending = useRef(new Set<string>());

  useEffect(() => {
    const tick = () => setNow(new Date());
    // Another tab snoozed or sent something.
    const sync = (e: StorageEvent) => { if (e.key === STORE) setSaved(load()); };
    const timer = setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('storage', sync);
    const gestures = ['pointerdown', 'keydown'] as const;
    gestures.forEach(g => document.addEventListener(g, unlockSound, { once: true }));
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('storage', sync);
      gestures.forEach(g => document.removeEventListener(g, unlockSound));
    };
  }, []);

  /** Starts from what is stored, so this tab doesn't undo another tab's change. */
  const update = (change: (s: Saved) => Saved) => {
    const next = change(load());
    save(next);
    setSaved(next);
  };

  const doses = useMemo<Record<string, Dose>>(
    () => Object.fromEntries(medications.map(m => [m.id, currentDose(m, now, saved.snoozed[m.id])])),
    [medications, now, saved]
  );
  const due = useMemo<DueReminder[]>(
    () => medications.filter(m => doses[m.id].state === 'due').map(m => ({ ...m, doseDate: doses[m.id].date })),
    [medications, doses]
  );
  const dueIds = due.map(m => m.id).join('|');

  useEffect(() => {
    // Before the data loads nothing looks due, but a notification may still be needed.
    if (loaded) void closeAllExcept(due.map(m => m.id));
  }, [dueIds, !loaded]);

  useEffect(() => {
    dueKeys.current = due.map(m => alertKey(m, now, saved.snoozed[m.id]));
    due.forEach((m, i) => {
      const key = dueKeys.current[i];
      if (saved.sent.includes(key) || sending.current.has(key)) return;
      sending.current.add(key);
      void notify(`Time for ${m.name}`, m.instructions ?? `Planned for ${m.time}`, m.id, () => dueKeys.current.includes(key))
        .then(shown => {
          if (shown) update(s => ({ ...s, sent: keepRecentKeys([...s.sent, key], Date.now()) }));
          // Marked while it was being shown.
          if (shown && !dueKeys.current.includes(key)) void closeAllExcept(dueKeys.current.map(k => k.split('|')[0]));
        })
        .finally(() => sending.current.delete(key));
    });
    if (due.some(m => shouldRing(doses[m.id].start, now.getTime(), lastRing.current))) {
      lastRing.current = now.getTime();
      ring();
    }
  }, [due, now, saved]);

  const snooze = (id: string) => {
    update(s => ({ ...s, snoozed: { ...s.snoozed, [id]: Date.now() + SNOOZE_MIN * 60_000 } }));
    setNow(new Date());
  };

  return { now, due, doses, snooze };
};
