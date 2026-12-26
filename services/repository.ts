import { UserData, Reminder } from '../types';

// Import Ram Prasad's Data Folders
import { PROFILE } from '../data/ram_prasad/profile';
import { MEDICATIONS } from '../data/ram_prasad/medications';
import { generateAdherenceHistory, toLocalDateString } from '../data/ram_prasad/adherence';

// Import Relations
import { AARAV_DATA } from '../data/ram_prasad/relations/aarav/data';
import { ROHAN_DATA } from '../data/ram_prasad/relations/rohan/data';
import { PRIYA_DATA } from '../data/ram_prasad/relations/priya/data';

const STORAGE_KEY_PREFIX = 'mm_user_';
// Increment this version to force a reset of local storage on client devices
const DATA_VERSION = 4;

export class StorageUnavailableError extends Error {
  constructor(cause: unknown) {
    super('localStorage is unavailable (private mode or blocked).', { cause });
    this.name = 'StorageUnavailableError';
  }
}

const safeGetItem = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch (e) {
    throw new StorageUnavailableError(e);
  }
};

// Demo data in older versions had a made-up number that could belong to a stranger.
const OLD_DEMO_PHONE = '+91 98765 43210';

const cleanOldData = (d: UserData): UserData => ({
  ...d,
  profile: d.profile.medical.emergencyContactPhone === OLD_DEMO_PHONE
    ? { ...d.profile, medical: { ...d.profile.medical, emergencyContactName: '', emergencyContactRelation: '', emergencyContactPhone: '' } }
    : d.profile,
  // Older versions got initials pictures from another website, which told it each name.
  relations: Object.fromEntries(Object.entries(d.relations).map(([id, r]) =>
    [id, r.info.photo.startsWith('https://ui-avatars.com') ? { ...r, info: { ...r.info, photo: '' } } : r]))
});

export class Repository {
  private userId: string;
  private data: UserData | null = null;

  constructor(userId: string = 'ram_prasad') {
    this.userId = userId;
  }

  public storageKey(): string {
    return `${STORAGE_KEY_PREFIX}${this.userId}`;
  }

  public load(): UserData {
    // 1. Try Local Storage
    const stored = safeGetItem(this.storageKey());

    if (stored) {
      try {
        const parsed = JSON.parse(stored) as UserData;
        // Check version. If mismatch, fall through to re-initialize data
        if (parsed.meta && parsed.meta.version === DATA_VERSION) {
           this.data = cleanOldData(parsed);
           return this.data;
        }
        console.log("Data version mismatch, reloading from source...");
      } catch (e) {
        console.error("Corrupt local data", e);
      }
    }

    // 2. If new user "ram_prasad" or version mismatch, seed from static demo data.
    if (this.userId === 'ram_prasad') {
      const today = toLocalDateString();

      const medsWithHistory: Reminder[] = MEDICATIONS.map(m => {
        const history = generateAdherenceHistory(`${this.userId}:${m.id}`);
        const lastEntry = history.length > 0 ? history[history.length - 1] : null;

        return {
          ...m,
          history,
          // Today is left un-actioned so the reminder shows as pending.
          lastActionDate: lastEntry?.date === today ? lastEntry.date : undefined,
          lastActionStatus: lastEntry?.date === today ? lastEntry.status : undefined
        };
      });

      const initialData: UserData = {
        profile: PROFILE,
        medications: medsWithHistory,
        relations: {
          [AARAV_DATA.info.id]: AARAV_DATA,
          [ROHAN_DATA.info.id]: ROHAN_DATA,
          [PRIYA_DATA.info.id]: PRIYA_DATA
        },
        meta: {
          demoMode: true,
          firstLoadDone: true,
          version: DATA_VERSION
        }
      };
      this.save(initialData);
      return initialData;
    }

    // 3. Fallback for brand new empty user
    throw new Error("User not found and no template available.");
  }

  public save(data: UserData) {
    this.data = data;
    try {
      localStorage.setItem(this.storageKey(), JSON.stringify(data));
    } catch (e) {
      // Quota exceeded / private-mode browsers can throw; keep the app usable
      // in-memory and warn instead of crashing the persistence effect.
      console.warn("Failed to persist data to localStorage:", e);
    }
  }

  /**
   * Clears stored data. Callers are responsible for reloading the page —
   * this method intentionally does NOT reload automatically, which used to
   * cause an infinite reload loop when load() kept failing.
   */
  public reset() {
    try {
      localStorage.removeItem(this.storageKey());
    } catch (e) {
      console.warn("Failed to clear localStorage:", e);
    }
    this.data = null;
  }

  // --- Accessors ---

  public get currentData() {
    if (!this.data) return this.load();
    return this.data;
  }
}

export const nanuRepo = new Repository('ram_prasad');
