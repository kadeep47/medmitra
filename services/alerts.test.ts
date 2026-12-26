import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const shown: { title: string; tag: string; close: () => void }[] = [];
const registration = {
  showNotification: vi.fn(async (title: string, o: { tag: string }) => {
    const n = { title, tag: o.tag, close: () => { shown.splice(shown.indexOf(n), 1); } };
    shown.push(n);
  }),
  getNotifications: async () => [...shown]
};

const setup = async (permission: string) => {
  vi.resetModules();
  shown.length = 0;
  registration.showNotification.mockClear();
  vi.stubGlobal('localStorage', { getItem: () => '1', setItem: () => {} });
  const Notification = { permission };
  vi.stubGlobal('Notification', Notification);
  vi.stubGlobal('window', { Notification });
  vi.stubGlobal('navigator', { serviceWorker: { register: async () => registration, ready: Promise.resolve(registration), getRegistration: async () => registration } });
  return import('./alerts');
};

afterEach(() => vi.unstubAllGlobals());

describe('notify', () => {
  it('reports whether it was shown, so a blocked one can be tried again', async () => {
    expect(await (await setup('denied')).notify('T', 'b', 'r1', () => true)).toBe(false);
    expect(await (await setup('granted')).notify('T', 'b', 'r1', () => true)).toBe(true);
    expect(shown).toHaveLength(1);
  });

  it('shows nothing if the dose was taken while it was getting ready', async () => {
    const { notify } = await setup('granted');
    expect(await notify('T', 'b', 'r1', () => false)).toBe(false);
    expect(shown).toHaveLength(0);
  });

  it('reports a failure', async () => {
    const { notify } = await setup('granted');
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    registration.showNotification.mockRejectedValueOnce(new Error('no'));
    expect(await notify('T', 'b', 'r1', () => true)).toBe(false);
  });
});

it('closes notifications for doses that are no longer due, and keeps the others', async () => {
  const { notify, closeAllExcept } = await setup('granted');
  await notify('A', '', 'r1', () => true);
  await notify('B', '', 'r2', () => true);
  await closeAllExcept(['r2']);
  expect(shown.map(n => n.tag)).toEqual(['r2']);
});
