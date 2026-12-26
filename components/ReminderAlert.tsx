import { AlarmClock, Check, Clock, XCircle } from 'lucide-react';

import { SNOOZE_MIN } from '../lib/reminders';
import { DueReminder } from '../lib/useReminders';

interface ReminderAlertProps {
  due: DueReminder[];
  onAction: (id: string, action: 'taken' | 'skipped', doseDate: string) => void;
  onSnooze: (id: string) => void;
}

/** Shown above every screen while something is due. Large text and buttons on purpose. */
export const ReminderAlert = ({ due, onAction, onSnooze }: ReminderAlertProps) => {
  if (due.length === 0) return null;
  return (
    <div role="alert" className="relative z-50 bg-amber-100 border-b-4 border-amber-500 p-4 space-y-4 max-h-[60%] overflow-y-auto shrink-0">
      {due.map(r => (
        <div key={r.id}>
          <p className="text-2xl font-bold text-slate-900 flex items-start">
            <AlarmClock className="w-7 h-7 mr-2 mt-0.5 shrink-0 text-amber-700" /> {r.name}
          </p>
          <p className="text-lg text-slate-800 mt-1">Planned for {r.time}{r.instructions ? `. ${r.instructions}` : ''}</p>
          <div className="flex gap-2 mt-3">
            <button onClick={() => onAction(r.id, 'taken', r.doseDate)} className="flex-[2] bg-emerald-700 text-white text-xl font-bold py-4 rounded-xl flex items-center justify-center hover:bg-emerald-800">
              <Check className="w-6 h-6 mr-2" /> {r.type === 'medicine' ? 'Taken' : 'Done'}
            </button>
            <button onClick={() => onAction(r.id, 'skipped', r.doseDate)} className="flex-1 bg-white text-slate-800 text-lg font-bold py-4 rounded-xl border-2 border-slate-400 flex items-center justify-center">
              <XCircle className="w-5 h-5 mr-1" /> Skip
            </button>
          </div>
          <button onClick={() => onSnooze(r.id)} className="w-full mt-2 bg-white text-slate-800 text-lg font-bold py-3 rounded-xl border-2 border-slate-400 flex items-center justify-center">
            <Clock className="w-5 h-5 mr-2" /> Remind me in {SNOOZE_MIN} minutes
          </button>
        </div>
      ))}
    </div>
  );
};
