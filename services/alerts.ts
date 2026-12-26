/** Sound and system notifications. Everything here may be missing or blocked, so nothing throws. */

const ENABLED_KEY = 'mm_alerts_enabled';
let audio: AudioContext | null = null;

export type AlertStatus = 'on' | 'off' | 'blocked' | 'sound-only';

const wasEnabled = (): boolean => {
  try {
    return localStorage.getItem(ENABLED_KEY) === '1';
  } catch {
    return false;
  }
};

export const alertStatus = (): AlertStatus => {
  if (!wasEnabled()) return 'off';
  if (!('Notification' in window)) return 'sound-only';
  if (Notification.permission === 'denied') return 'blocked';
  return Notification.permission === 'granted' ? 'on' : 'off';
};

/** Browsers only allow sound after a tap, so call this from a click handler. */
export const unlockSound = () => {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    // No sound on this browser; the on-screen alert still shows.
  }
};

export const ring = () => {
  if (!audio || audio.state !== 'running') return;
  [0, 0.35, 0.7].forEach((offset, i) => {
    const osc = audio!.createOscillator();
    const gain = audio!.createGain();
    const start = audio!.currentTime + offset;
    osc.frequency.value = i === 1 ? 660 : 880;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.4, start + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
    osc.connect(gain).connect(audio!.destination);
    osc.start(start);
    osc.stop(start + 0.32);
  });
};

const worker = async (): Promise<ServiceWorkerRegistration | null> => {
  if (!('serviceWorker' in navigator)) return null;
  try {
    await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
    return await navigator.serviceWorker.ready;
  } catch {
    return null;
  }
};

export const enableAlerts = async (): Promise<AlertStatus> => {
  unlockSound();
  try {
    localStorage.setItem(ENABLED_KEY, '1');
  } catch {
    // Not remembered after a reload.
  }
  if ('Notification' in window) await Notification.requestPermission();
  void worker();
  const status = alertStatus();
  ring();
  return status;
};

/** Used only where there is no service worker. */
const pageNotifications = new Map<string, Notification>();

/** Returns true only if the notification was shown, so the caller can try again later. */
export const notify = async (title: string, body: string, tag: string, stillDue: () => boolean): Promise<boolean> => {
  if (alertStatus() !== 'on') return false;
  const options: NotificationOptions = { body, tag, requireInteraction: true };
  try {
    // Android only shows notifications through a service worker.
    const registration = await worker();
    // The dose may have been marked while we waited.
    if (!stillDue()) return false;
    if (registration) await registration.showNotification(title, options);
    else pageNotifications.set(tag, new Notification(title, options));
    return true;
  } catch (e) {
    console.warn('Could not show a system notification:', e);
    return false;
  }
};

/** Closes reminders that are no longer due. One left on screen could lead to a second dose. */
export const closeAllExcept = async (dueTags: string[]) => {
  pageNotifications.forEach((n, tag) => {
    if (dueTags.includes(tag)) return;
    n.close();
    pageNotifications.delete(tag);
  });
  try {
    const registration = await navigator.serviceWorker?.getRegistration();
    (await registration?.getNotifications())?.forEach(n => {
      if (!dueTags.includes(n.tag)) n.close();
    });
  } catch {
    // Nothing to close.
  }
};
