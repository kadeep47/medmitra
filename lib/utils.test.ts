import { describe, expect, it } from 'vitest';

import { generateAdherenceHistory, toLocalDateString } from '../data/ram_prasad/adherence';
import { escapeCsvField, formatWhen } from './utils';

describe('escapeCsvField', () => {
  it('leaves simple values untouched', () => {
    expect(escapeCsvField('BP Tablet')).toBe('BP Tablet');
    expect(escapeCsvField('')).toBe('');
  });

  it('quotes fields containing commas', () => {
    expect(escapeCsvField('Metformin, 500mg')).toBe('"Metformin, 500mg"');
  });

  it('escapes embedded quotes by doubling them', () => {
    expect(escapeCsvField('The "blue" pill')).toBe('"The ""blue"" pill"');
  });

  it('quotes fields containing newlines', () => {
    expect(escapeCsvField('line1\nline2')).toBe('"line1\nline2"');
    expect(escapeCsvField('line1\r\nline2')).toBe('"line1\r\nline2"');
  });
});

it('formatWhen shows a date for older messages, so they do not look new', () => {
  const now = new Date(2026, 11, 28, 12, 0);
  expect(formatWhen(new Date(2026, 11, 28, 9, 5).getTime(), now)).toMatch(/9:05|09:05/);
  expect(formatWhen(new Date(2026, 11, 20, 9, 5).getTime(), now)).toContain('20');
});

describe('generateAdherenceHistory', () => {
  it('is deterministic for the same seed', () => {
    const a = generateAdherenceHistory('ram_prasad:r1');
    const b = generateAdherenceHistory('ram_prasad:r1');
    expect(a).toEqual(b);
  });

  it('differs across seeds', () => {
    const a = generateAdherenceHistory('seed-a');
    const b = generateAdherenceHistory('seed-b');
    expect(a).not.toEqual(b);
  });

  it('generates one entry per day ending yesterday', () => {
    const days = 30;
    const history = generateAdherenceHistory('r1', days);
    expect(history).toHaveLength(days);

    const yesterday = toLocalDateString(new Date(Date.now() - 86400000));
    expect(history[history.length - 1].date).toBe(yesterday);
  });

  it('only contains taken/skipped statuses and valid dates', () => {
    const history = generateAdherenceHistory('r2');
    for (const entry of history) {
      expect(['taken', 'skipped']).toContain(entry.status);
      expect(entry.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
