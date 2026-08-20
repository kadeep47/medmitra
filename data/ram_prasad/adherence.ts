export interface AdherenceEntry {
  date: string;
  status: 'taken' | 'skipped';
}

/**
 * Deterministic pseudo-random adherence history for the demo user.
 *
 * Entries cover the last `days` days, ending YESTERDAY, so that "today"
 * is left un-actioned and appears as a pending reminder in the UI.
 * The same seed always produces the same sequence, keeping the demo
 * stable across reloads until the persisted state takes over.
 */
export const generateAdherenceHistory = (seedKey: string, days = 30): AdherenceEntry[] => {
  const entries: AdherenceEntry[] = [];

  // Hash the seed key into a 32-bit starting state.
  let state = 2166136261; // FNV offset basis
  for (let i = 0; i < seedKey.length; i++) {
    state ^= seedKey.charCodeAt(i);
    state = Math.imul(state, 16777619);
  }
  if (state === 0) state = 0x9e3779b9;

  const nextRandom = () => {
    // xorshift32 PRNG
    state ^= state << 13;
    state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };

  for (let dayOffset = days; dayOffset >= 1; dayOffset--) {
    const d = new Date();
    d.setDate(d.getDate() - dayOffset);
    const dateStr = d.toISOString().split('T')[0];
    const status: 'taken' | 'skipped' = nextRandom() < 0.85 ? 'taken' : 'skipped';
    entries.push({ date: dateStr, status });
  }

  return entries;
};

/** Local date as YYYY-MM-DD without UTC shifting issues. */
export const toLocalDateString = (d: Date = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};
