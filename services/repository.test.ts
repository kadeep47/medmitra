import { beforeEach, expect, it, vi } from 'vitest';
import { nanuRepo } from './repository';

const store = new Map<string, string>();
beforeEach(() => {
  store.clear();
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, v); },
    removeItem: (k: string) => { store.delete(k); }
  });
});

it('the demo has no phone numbers, because they could belong to strangers', () => {
  expect(JSON.stringify(nanuRepo.load())).not.toMatch(/\+\d{2}/);
  expect(nanuRepo.load().profile.medical.emergencyContactPhone).toBe('');
});

it('cleans data saved by older versions, and keeps the rest', () => {
  const old = nanuRepo.load();
  old.profile.medical = { ...old.profile.medical, emergencyContactName: 'Rohan Sharma', emergencyContactRelation: 'Son', emergencyContactPhone: '+91 98765 43210' };
  old.relations.f1.info.photo = 'https://ui-avatars.com/api/?name=Aarav';
  old.relations.f3.info.photo = 'data:image/png;base64,x';
  nanuRepo.save(old);
  const now = nanuRepo.load();
  expect(now.profile.medical.emergencyContactName).toBe('');
  expect(now.relations.f1.info.photo).toBe('');
  expect(now.relations.f3.info.photo).toBe('data:image/png;base64,x');
  expect(now.medications).toEqual(old.medications);
});

it("keeps the user's own emergency contact", () => {
  const d = nanuRepo.load();
  d.profile.medical.emergencyContactPhone = '+12025550123';
  nanuRepo.save(d);
  expect(nanuRepo.load().profile.medical.emergencyContactPhone).toBe('+12025550123');
});
