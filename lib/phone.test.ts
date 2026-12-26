import { describe, expect, it } from 'vitest';
import { formatPhone, normalisePhone, whatsAppLink } from './phone';

describe('normalisePhone', () => {
  it('accepts full numbers, however they are spaced', () => {
    expect(normalisePhone('+1 (202) 555-0123')).toBe('+12025550123');
    expect(normalisePhone('0012025550123')).toBe('+12025550123');
  });
  it('adds +91 only to something shaped like an Indian mobile number', () => {
    expect(normalisePhone('60000 00000')).toBe('+916000000000');
    expect(normalisePhone('06000000000')).toBe('+916000000000');
    expect(normalisePhone('2025550123')).toBeNull();
  });
  it('rejects Indian numbers with a digit missing or extra', () => {
    for (const bad of ['+91 60000 0000', '+91 60000 000000', '0091 6000']) expect(normalisePhone(bad)).toBeNull();
  });
  it('drops a 0 that is not dialled from abroad', () => {
    expect(normalisePhone('+91 (0) 60000 00000')).toBe('+916000000000');
    expect(normalisePhone('+91 060000 00000')).toBe('+916000000000');
    expect(normalisePhone('+44 (0)20 7946 0958')).toBe('+442079460958');
  });
  it('shows the number clearly so a wrong country can be noticed', () => {
    expect(formatPhone('+916000000000')).toBe('+91 60000 00000');
    expect(formatPhone('+12025550123')).toBe('+12025550123');
  });
  it('rejects anything else', () => {
    for (const bad of ['', '12', 'abc', '+0123456789', '+1202555012x', '+1234567890123456']) expect(normalisePhone(bad)).toBeNull();
  });
});

it('whatsAppLink keeps every character of the message', () => {
  const text = 'BP & sugar: 50% + ok?\nकैसे हो #1';
  expect(new URL(whatsAppLink('+12025550123', text)).searchParams.get('text')).toBe(text);
});
