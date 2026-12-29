import { describe, expect, it } from 'vitest';

import { aiUnavailableText, buildChatHistory, buildPersonaInstruction, isClinician } from './persona';

describe('isClinician', () => {
  it('spots medical roles', () => {
    for (const r of ['Family Doctor', 'doctor', 'Nurse', 'Pharmacist', 'Cardiologist', 'Dr', 'Pediatrician', 'Dentist', 'Midwife', 'General Practitioner', 'डॉक्टर']) {
      expect(isClinician('Asha', r), r).toBe(true);
    }
    expect(isClinician('Dr. Sharma', 'Friend')).toBe(true);
    expect(isClinician('Doctor Rao', 'Friend')).toBe(true);
    expect(isClinician('डॉ. राव', 'मित्र')).toBe(true);
  });

  it('leaves family alone', () => {
    for (const r of ['Grandson', 'Daughter-in-law', 'Son', 'Daughter', 'Friend', 'Geologist']) {
      expect(isClinician('Priya', r), r).toBe(false);
    }
  });
});

describe('buildPersonaInstruction', () => {
  const text = buildPersonaInstruction('Aarav', 'Grandson', 'Playful');

  it('tells the model to be open about being an AI', () => {
    expect(text).toMatch(/you are an AI/i);
    expect(text).toMatch(/not Aarav/);
    expect(text).not.toMatch(/never say you are an AI/i);
    expect(text).not.toMatch(/stay in character completely/i);
  });

  it('forbids medical advice and points to real help', () => {
    expect(text).toMatch(/do not give medical advice/i);
    expect(text).toContain('112');
  });
});

it('a failed reply does not pretend the message was understood', () => {
  expect(aiUnavailableText('Aarav', true)).toMatch(/AI/);
  expect(aiUnavailableText('Aarav', true)).toMatch(/Aarav has not seen/);
});

it('says how to turn the AI on when there is no key', () => {
  expect(aiUnavailableText('Aarav', false)).toContain('Profile');
  expect(aiUnavailableText('Aarav', true)).not.toContain('Profile');
  for (const key of [true, false]) expect(aiUnavailableText('Aarav', key)).toContain('has not seen your message');
});

describe('buildChatHistory', () => {
  const msg = (id: string, senderId: string, content: string) => ({
    id, senderId, type: 'text' as const, content, timestamp: 0, isRead: true
  });

  it('drops system notices and keeps only the last 10 prior messages', () => {
    const messages = [
      ...Array.from({ length: 12 }, (_, i) => msg(`m${i}`, i % 2 === 0 ? 'user' : 'f1', `msg ${i}`)),
      msg('err', 'system', 'The AI could not reply just now.')
    ];
    const history = buildChatHistory(messages);
    expect(history).toHaveLength(10);
    expect(history[0]).toEqual({ role: 'user', parts: [{ text: 'msg 2' }] });
    expect(history[1]).toEqual({ role: 'model', parts: [{ text: 'msg 3' }] });
    expect(history.at(-1)).toEqual({ role: 'model', parts: [{ text: 'msg 11' }] });
    expect(history.some(h => h.parts[0].text.includes('could not reply'))).toBe(false);
  });
});
