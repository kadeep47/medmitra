import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

const TABS = ['chats', 'family', 'meds', 'stats', 'profile'];
const tab = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click();
const expectAccessible = async (page: Page) => {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' ')}`)).toEqual([]);
};
const alertCard = (page: Page) => page.getByRole('alert');
/** A Monday, five minutes before the 09:00 BP tablet. */
const BEFORE_NINE = new Date('2026-12-28T08:55:00+05:30');

// No test may reach the internet. The AI answers as if the key were wrong.
test.beforeEach(async ({ page, context }) => {
  await context.route(url => url.hostname !== '127.0.0.1', route => route.fulfill({ status: 400, json: { error: { message: 'blocked in tests' } } }));
  page.on('pageerror', e => { throw e; });
});

test.describe('every tab', () => {
  for (const name of TABS) {
    test(`${name} opens without errors and is accessible`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await page.clock.install({ time: BEFORE_NINE });
      await page.goto('/');
      await tab(page, name);
      await expect(page.getByRole('heading').first()).toBeVisible();
      await page.clock.runFor(1000);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/tab-${name}.png` });
      await expectAccessible(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      expect(errors).toEqual([]);
    });
  }
});

test.describe('windows and other screens are accessible', () => {
  const screens: Record<string, (page: Page) => Promise<unknown>> = {
    'chat': async page => page.getByRole('button', { name: /Aarav/ }).click(),
    'add family': async page => { await tab(page, 'family'); await page.getByRole('button', { name: 'Add new family member' }).click(); },
    'edit family': async page => { await tab(page, 'family'); await page.getByRole('button', { name: 'Edit Rohan' }).click(); },
    'real message': async page => {
      await tab(page, 'family');
      await page.getByRole('button', { name: 'Edit Rohan' }).click();
      await page.getByRole('dialog').getByLabel(/^Phone/).fill('+12025550123');
      await page.getByRole('button', { name: 'Save' }).click();
      await page.getByRole('button', { name: 'Send Rohan a real message' }).click();
      await page.getByLabel('Your message').fill('Hello');
    },
    'add reminder': async page => { await tab(page, 'meds'); await page.getByRole('button', { name: 'Add without AI' }).click(); await page.getByLabel('Only some days').check(); },
    'due card and marked dose': async page => { await tab(page, 'meds'); await page.clock.runFor(5 * 60_000 + 6000); await expect(alertCard(page)).toBeVisible(); await page.getByRole('button', { name: 'Mark Water Intake as skipped' }).click(); },
    '30 day stats': async page => { await tab(page, 'stats'); await page.getByRole('button', { name: '30 days' }).click(); },
    'emergency contact': async page => { await tab(page, 'profile'); await page.getByRole('button', { name: 'Add emergency contact' }).click(); }
  };
  for (const [name, open] of Object.entries(screens)) {
    test(name, async ({ page }) => {
      await page.clock.install({ time: BEFORE_NINE });
      await page.goto('/');
      await open(page);
      await page.clock.runFor(1000);
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name.replace(/ /g, '-')}.png` });
      await expectAccessible(page);
      if (await page.getByRole('dialog').count()) {
        await page.keyboard.press('Escape');
        await expect(page.getByRole('dialog')).toHaveCount(0);
      }
    });
  }
});

test.describe('reminders', () => {
  test('rings on time, notifies, and closes the notification when taken', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    await page.clock.install({ time: BEFORE_NINE });
    await page.goto('/');
    await tab(page, 'meds');
    await page.getByRole('button', { name: 'Turn on reminders' }).click();
    await expect(page.getByText('Reminders are on')).toBeVisible();
    await expect(alertCard(page)).toHaveCount(0);

    await page.clock.runFor(5 * 60_000 + 6000);
    await expect(alertCard(page)).toContainText('BP Tablet');
    const notifications = () => page.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map(n => n.title));
    await expect.poll(notifications).toEqual(['Time for BP Tablet (Amlodipine)']);

    await alertCard(page).getByRole('button', { name: 'Taken' }).click();
    await expect(alertCard(page)).toHaveCount(0);
    await expect.poll(notifications).toEqual([]);
    await page.reload();
    await expect(alertCard(page)).toHaveCount(0);
  });

  test("a dose marked after midnight shows as done, can be undone, and leaves tonight's alone", async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-28T23:50:00+05:30') });
    await page.goto('/');
    await tab(page, 'meds');
    await page.getByRole('button', { name: 'Add without AI' }).click();
    await page.getByLabel('Name').fill('Night pill');
    await page.getByLabel('Time').fill('23:55');
    await page.getByRole('button', { name: 'Save reminder' }).click();
    await page.clock.runFor(20 * 60_000);
    await page.getByRole('button', { name: 'Mark Night pill as skipped' }).click();
    await expect(page.getByRole('button', { name: 'Mark Night pill as taken' })).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo for Night pill' }).click();
    await alertCard(page).getByRole('button', { name: 'Taken' }).click();
    await page.clock.fastForward(23 * 3_600_000 + 46 * 60_000);
    await page.clock.runFor(6000);
    await expect(alertCard(page)).toContainText('Night pill');
  });

  test('a reload does not close the notification while the dose is due', async ({ page, context }) => {
    await context.grantPermissions(['notifications']);
    // A fixed list: browsers running side by side can clear each other's real notifications.
    await page.addInitScript(() => {
      localStorage.setItem('mm_alerts_enabled', '1');
      const w = window as any;
      w.closedTags = [];
      ServiceWorkerRegistration.prototype.getNotifications = async () => {
        w.listChecked = true;
        return [{ tag: 'r1', close: () => w.closedTags.push('r1') }] as any;
      };
    });
    await page.clock.install({ time: new Date('2026-12-28T09:01:00+05:30') });
    await page.goto('/');
    // Once saved as sent, it is never shown again, so closing it would be for good.
    await expect.poll(() => page.evaluate(() => localStorage.getItem('mm_reminder_alerts'))).toContain('r1|');
    await page.reload();
    await expect(alertCard(page)).toBeVisible();
    await expect.poll(() => page.evaluate(() => (window as any).listChecked)).toBe(true);
    await page.clock.runFor(6000);
    expect(await page.evaluate(() => (window as any).closedTags)).toEqual([]);
  });

  test('snooze hides the card and brings it back after 10 minutes', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-28T09:01:00+05:30') });
    await page.goto('/');
    await alertCard(page).getByRole('button', { name: 'Remind me in 10 minutes' }).click();
    await expect(alertCard(page)).toHaveCount(0);
    await page.clock.runFor(9 * 60_000);
    await expect(alertCard(page)).toHaveCount(0);
    await page.clock.runFor(70_000);
    await expect(alertCard(page)).toContainText('BP Tablet');
  });

  test('marking a dose in one tab clears it in the other, and is not undone', async ({ page, context }) => {
    const other = await context.newPage();
    for (const p of [page, other]) {
      await p.clock.install({ time: new Date('2026-12-28T09:01:00+05:30') });
      await p.goto('/');
      await expect(alertCard(p)).toBeVisible();
    }
    await alertCard(page).getByRole('button', { name: 'Taken' }).click();
    await expect(alertCard(other)).toHaveCount(0);
    await tab(other, 'chats');
    await other.getByRole('button', { name: /Aarav/ }).click();
    await page.reload();
    await expect(page.getByRole('heading').first()).toBeVisible();
    await expect(alertCard(page)).toHaveCount(0);
  });

  test('can be added without AI, and removed', async ({ page }) => {
    await page.clock.install({ time: BEFORE_NINE });
    await page.goto('/');
    await tab(page, 'meds');
    await page.getByRole('button', { name: 'Add without AI' }).click();
    await page.getByLabel('Name').fill('Vitamin D');
    await page.getByLabel('Time').fill('08:57');
    await page.getByLabel('Only some days').check();
    await page.getByLabel('Monday').check();
    await page.getByRole('button', { name: 'Save reminder' }).click();
    await expect(page.getByText('08:57 • Monday')).toBeVisible();
    await page.clock.runFor(2 * 60_000 + 6000);
    await expect(alertCard(page)).toContainText('Vitamin D');

    page.on('dialog', d => d.accept());
    await page.getByRole('button', { name: 'Remove Vitamin D' }).click();
    await expect(page.getByText('Vitamin D')).toHaveCount(0);
  });

  test('explains what to do when the AI cannot read a schedule', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'meds');
    await page.getByLabel('Describe a new reminder').fill('Iron pill daily at 10am');
    let message = '';
    page.once('dialog', d => { message = d.message(); void d.accept(); });
    await page.getByRole('button', { name: 'Add to schedule' }).click();
    await expect.poll(() => message).toContain('Add without AI');
  });

  test('a wrong tap can be undone', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-28T09:01:00+05:30') });
    await page.goto('/');
    await tab(page, 'meds');
    await alertCard(page).getByRole('button', { name: 'Skip' }).click();
    await expect(alertCard(page)).toHaveCount(0);
    await page.getByRole('button', { name: 'Undo for BP Tablet (Amlodipine)' }).click();
    await expect(alertCard(page)).toContainText('BP Tablet');
  });

  test('exports a calendar file', async ({ page }) => {
    await page.clock.install({ time: BEFORE_NINE });
    await page.goto('/');
    await tab(page, 'meds');
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Add to my calendar' }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe('medimitra_reminders.ics');
    const { readFile } = await import('node:fs/promises');
    const text = await readFile((await file.path())!, 'utf8');
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(4);
    expect(text).toContain('DTSTART:20261228T090000');
  });
});

test.describe('family', () => {
  test('AI chat opens from the Family tab, is labelled, and is honest when it fails', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'family');
    await page.getByRole('button', { name: 'AI chat with Aarav' }).click();
    await expect(page.getByText('These replies are written by AI, not by Aarav')).toBeVisible();
    await page.getByLabel('Message the AI in the style of Aarav').fill('Is this really you?');
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.getByText('Aarav has not seen your message')).toBeVisible({ timeout: 15_000 });
  });

  test('a real message opens WhatsApp with the text, for the person to send', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'family');
    await page.getByRole('button', { name: 'Edit Rohan' }).click();
    await page.getByRole('dialog').getByLabel(/^Phone/).fill('12');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText('Please check the phone number')).toBeVisible();
    await page.getByRole('dialog').getByLabel(/^Phone/).fill('+1 202 555 0123');
    await page.getByRole('button', { name: 'Save' }).click();

    await page.getByRole('button', { name: 'Send Rohan a real message' }).click();
    await page.getByLabel('Your message').fill('Please call me & bring tea');
    await expect(page.getByRole('link', { name: 'Open in WhatsApp' }))
      .toHaveAttribute('href', 'https://wa.me/12025550123?text=Please%20call%20me%20%26%20bring%20tea');
    await expect(page.getByText('+12025550123')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call Rohan' })).toHaveAttribute('href', 'tel:+12025550123');
    await page.getByRole('button', { name: "Add today's medicines" }).click();
    await expect(page.getByLabel('Your message')).toHaveValue(/BP Tablet/);
  });

  test('an imitation doctor cannot be chatted with, but can be called', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'family');
    await page.getByRole('button', { name: 'Add new family member' }).click();
    await page.getByLabel('Name').fill('Dr. Rao');
    await expect(page.getByRole('button', { name: 'Save' })).toBeDisabled();
    await page.getByLabel('Relationship').fill('Family doctor');
    await page.getByRole('dialog').getByLabel(/^Phone/).fill('+12025550123');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('button', { name: 'Send Dr. Rao a real message' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'AI chat with Dr. Rao' })).toHaveCount(0);
    await tab(page, 'chats');
    await expect(page.getByText('Aarav')).toBeVisible();
    await expect(page.getByText('Dr. Rao')).toHaveCount(0);
  });

  test('a new name is not sent to any other website', async ({ page }) => {
    const outside: string[] = [];
    page.on('request', r => { if (!r.url().startsWith('http://127.0.0.1') && !/^(data|blob):/.test(r.url())) outside.push(r.url()); });
    await page.goto('/');
    await tab(page, 'family');
    await page.getByRole('button', { name: 'Add new family member' }).click();
    await page.getByLabel('Name').fill('Soniya');
    await page.getByLabel('Relationship').fill('Daughter');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: /Soniya/ })).toBeVisible();
    expect(outside).toEqual([]);

    // Editing right away, before any reload.
    await page.getByRole('button', { name: 'Edit Soniya' }).click();
    await page.getByLabel('Name').fill('Sonia');
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('heading', { name: /Sonia/ })).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

test.describe('profile', () => {
  test('never offers to call a made-up emergency number, and accepts a real one', async ({ page }) => {
    await page.goto('/');
    await tab(page, 'profile');
    await expect(page.locator('a[href^="tel:"]')).toHaveCount(1);
    await expect(page.getByRole('link', { name: 'Call 112' })).toHaveAttribute('href', 'tel:112');
    await expect(page.getByText('Stable')).toHaveCount(0);
    await page.getByRole('button', { name: 'Add emergency contact' }).click();
    await page.getByLabel('Name').fill('Asha');
    await page.getByLabel('Relationship').fill('Daughter');
    await page.getByRole('dialog').getByLabel(/^Phone/).fill('+1 202 555 0123');
    await page.getByRole('button', { name: 'Save' }).click();
    await page.reload();
    await tab(page, 'profile');
    await expect(page.getByRole('link', { name: 'Call Asha' })).toHaveAttribute('href', 'tel:+12025550123');
  });

  test('reset brings the demo back', async ({ page }) => {
    page.on('dialog', d => d.accept());
    await page.goto('/');
    await tab(page, 'family');
    await page.getByRole('button', { name: 'Edit Rohan' }).click();
    await page.getByRole('button', { name: 'Remove' }).click();
    await expect(page.getByRole('heading', { name: /Rohan/ })).toHaveCount(0);
    await tab(page, 'profile');
    await page.getByRole('button', { name: 'Reset demo' }).click();
    await expect(page.getByRole('heading', { name: 'MediMitra Chats' })).toBeVisible();
    await tab(page, 'family');
    await expect(page.getByRole('heading', { name: /Rohan/ })).toBeVisible();
  });
});

test('stats downloads a report', async ({ page }) => {
  await page.goto('/');
  await tab(page, 'stats');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download/ }).click();
  expect((await download).suggestedFilename()).toBe('medimitra_history.csv');
});

test('the 30-day chart shows a medicine taken once a week', async ({ page }) => {
  await page.clock.install({ time: BEFORE_NINE });
  await page.goto('/');
  await page.evaluate(() => {
    const key = 'mm_user_ram_prasad';
    const d = JSON.parse(localStorage.getItem(key)!);
    d.medications = [{ ...d.medications[0], frequency: 'Monday', history: ['07', '14', '21'].map(x => ({ date: `2026-12-${x}`, status: 'taken' })) }];
    localStorage.setItem(key, JSON.stringify(d));
  });
  await page.reload();
  await tab(page, 'stats');
  await page.getByRole('button', { name: '30 days' }).click();
  await page.clock.runFor(3000);
  await expect(page.locator('.recharts-line-dot')).toHaveCount(3);
});

test.describe('two tabs', () => {
  const KEY = 'mm_user_ram_prasad';
  const openTwo = async (page: Page) => {
    const other = await page.context().newPage();
    for (const p of [page, other]) { await p.goto('/'); await tab(p, 'family'); }
    return other;
  };
  const setPhone = async (page: Page, phone: string) => {
    await page.getByRole('button', { name: 'Edit Rohan' }).click();
    await page.getByRole('dialog').getByLabel(/^Phone/).fill(phone);
    await page.getByRole('button', { name: 'Save' }).click();
  };

  test('a tab that only watches never writes', async ({ page }) => {
    await page.goto('/');
    const writes = await page.evaluate(async key => {
      let count = 0;
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (k === key) count++; set.call(this, k, v); };
      const changed = localStorage.getItem(key)!.replace('Rohan', 'Rohit');
      set.call(localStorage, key, changed);
      window.dispatchEvent(new StorageEvent('storage', { key, newValue: changed }));
      await new Promise(r => setTimeout(r, 300));
      return count;
    }, KEY);
    await expect(page.getByText('Rohit')).toBeVisible();
    expect(writes).toBe(0);
  });

  test('an open form closes instead of undoing a number changed in another tab', async ({ page }) => {
    const other = await openTwo(page);
    await other.getByRole('button', { name: 'Edit Rohan' }).click();
    await setPhone(page, '+12025550123');
    await expect(other.getByRole('dialog')).toHaveCount(0);
    await expect(other.getByText('changed in another tab')).toBeVisible();
    await expect(other.getByRole('button', { name: 'Send Rohan a real message' })).toBeVisible();
  });

  test('a message being written is not redirected to a new number', async ({ page }) => {
    const other = await openTwo(page);
    await setPhone(page, '+12025550123');
    await other.getByRole('button', { name: 'Send Rohan a real message' }).click();
    await other.getByLabel('Your message').fill('Private');
    await setPhone(page, '+12025550199');
    await expect(other.getByRole('dialog')).toHaveCount(0);
  });
});

test('windows keep keyboard focus, and give it back when closed', async ({ page }) => {
  await page.goto('/');
  await tab(page, 'family');
  const opener = page.getByRole('button', { name: 'Edit Rohan' });
  await opener.focus();
  await page.keyboard.press('Enter');
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('[role=dialog]'))).toBe(true);
  }
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('a due reminder and an open window are both usable', async ({ page }) => {
  await page.clock.install({ time: BEFORE_NINE });
  await page.goto('/');
  await tab(page, 'meds');
  await page.getByRole('button', { name: 'Add without AI' }).click();
  await page.clock.runFor(5 * 60_000 + 6000);
  const card = (await alertCard(page).boundingBox())!;
  const dialog = (await page.getByRole('dialog').boundingBox())!;
  expect(dialog.y).toBeGreaterThanOrEqual(card.y + card.height);
  await page.getByRole('dialog').getByLabel('Name').fill('Vitamin D');
  await alertCard(page).getByRole('button', { name: 'Taken' }).click();
  await expect(page.getByRole('dialog').getByLabel('Name')).toHaveValue('Vitamin D');
});

test('reset also clears old snoozes and sent alerts', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-28T09:01:00+05:30') });
  await page.goto('/');
  await alertCard(page).getByRole('button', { name: 'Remind me in 10 minutes' }).click();
  await expect(alertCard(page)).toHaveCount(0);
  await tab(page, 'profile');
  page.on('dialog', d => d.accept());
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await expect(alertCard(page)).toBeVisible();
});
