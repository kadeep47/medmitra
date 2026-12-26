import { describe, expect, it } from 'vitest';

import { aiUnavailableText, buildPersonaInstruction, isClinician } from './persona';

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
  expect(aiUnavailableText('Aarav')).toMatch(/AI/);
  expect(aiUnavailableText('Aarav')).toMatch(/Aarav has not seen/);
});
