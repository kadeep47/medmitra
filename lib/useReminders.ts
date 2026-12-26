import { useEffect, useMemo, useRef, useState } from 'react';

import { notify, ring, unlockSound } from '../services/alerts';
import { Reminder } from '../types';
import { alertKey, alertStart, DoseState, doseState, shouldRing, SNOOZE_MIN } from './reminders';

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

/** Watches the clock while the app is open, and rings and notifies when a reminder is due. */
export const useReminders = (medications: Reminder[]) => {
  const [now, setNow] = useState(() => new Date());
  const [saved, setSaved] = useState(load);
  const lastRing = useRef(0);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const timer = setInterval(tick, TICK_MS);
    document.addEventListener('visibilitychange', tick);
    document.addEventListener('pointerdown', unlockSound, { once: true });
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
      document.removeEventListener('pointerdown', unlockSound);
    };
  }, []);

  const doseStates = useMemo<Record<string, DoseState>>(
    () => Object.fromEntries(medications.map(m => [m.id, doseState(m, now, saved.snoozed[m.id])])),
    [medications, now, saved]
  );
  const due = medications.filter(m => doseStates[m.id] === 'due');

  useEffect(() => {
    const fresh = due.filter(m => !saved.sent.includes(alertKey(m, now, saved.snoozed[m.id])));
    fresh.forEach(m => void notify(`Time for ${m.name}`, m.instructions ?? `Planned for ${m.time}`, m.id));
    if (fresh.length) {
      const next = { ...saved, sent: [...saved.sent, ...fresh.map(m => alertKey(m, now, saved.snoozed[m.id]))].slice(-200) };
      save(next);
      setSaved(next);
    }
    if (due.some(m => shouldRing(alertStart(m, now, saved.snoozed[m.id]), now.getTime(), lastRing.current))) {
      lastRing.current = now.getTime();
      ring();
    }
  }, [due, now, saved]);

  const snooze = (id: string) => {
    const next = { ...saved, snoozed: { ...saved.snoozed, [id]: Date.now() + SNOOZE_MIN * 60_000 } };
    save(next);
    setSaved(next);
    setNow(new Date());
  };

  return { now, due, doseStates, snooze };
};
