import React, { useState } from 'react';
import { BellRing, CalendarPlus, Check, Clock, Loader2, Pill, RotateCcw, Sparkles, XCircle } from 'lucide-react';

import { alertDays, Dose, hasSeveralDoses } from '../lib/reminders';
import { AlertStatus } from '../services/alerts';
import { Reminder } from '../types';

interface MedsViewProps {
  medications: Reminder[];
  doses: Record<string, Dose>;
  /** Local date, YYYY-MM-DD */
  today: string;
  alerts: AlertStatus;
  onEnableAlerts: () => void;
  onAddToCalendar: () => void;
  onMedAction: (id: string, action: 'taken' | 'skipped') => void;
  onMedUndo: (id: string) => void;
  /** Sends free-text input to the AI schedule parser; returns true when reminders were added. */
  onAddSchedule: (input: string) => Promise<boolean>;
}

// Reminders with today's action already logged sort to the bottom.
const compareByTodayAction = (today: string) => (a: Reminder, b: Reminder) =>
  Number(a.lastActionDate === today) - Number(b.lastActionDate === today);

export const MedsView = ({ medications, doses, today, alerts, onEnableAlerts, onAddToCalendar, onMedAction, onMedUndo, onAddSchedule }: MedsViewProps) => {
  const sorted = [...medications].sort(compareByTodayAction(today));

  const [scheduleInput, setScheduleInput] = useState('');
  const [isAddingSchedule, setIsAddingSchedule] = useState(false);

  const handleAddToSchedule = async () => {
    const input = scheduleInput.trim();
    if (!input || isAddingSchedule) return;
    setIsAddingSchedule(true);
    try {
      const ok = await onAddSchedule(input);
      if (ok) setScheduleInput('');
    } finally {
      setIsAddingSchedule(false);
    }
  };

  return (
      <div className="p-4 bg-slate-50 h-full overflow-y-auto">
          <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center"><Pill className="mr-2 text-emerald-600" /> Medicines & Habits</h2>
          <div className="bg-white p-4 rounded-xl shadow-sm mb-4">
              {alerts === 'off' ? (
                  <button onClick={onEnableAlerts} className="w-full bg-amber-500 text-slate-900 py-3 rounded-lg text-lg font-bold flex items-center justify-center hover:bg-amber-400">
                      <BellRing className="w-5 h-5 mr-2" /> Turn on reminders
                  </button>
              ) : (
                  <p className="font-bold text-slate-800 flex items-center"><BellRing className="w-5 h-5 mr-2 shrink-0 text-emerald-700" />
                      {alerts === 'on' ? 'Reminders are on'
                        : alerts === 'blocked' ? 'Reminders will ring in the app. To see them outside it, allow notifications in your browser settings.'
                        : 'This browser can only show reminders inside the app'}
                  </p>
              )}
              <p className="text-sm text-slate-600 mt-2">These ring only while MediMitra is open on this device. To be reminded when it is closed, add them to your calendar, then check that the alarm works.</p>
              <button onClick={onAddToCalendar} className="w-full mt-2 bg-white text-slate-800 py-3 rounded-lg font-bold border-2 border-slate-300 flex items-center justify-center hover:bg-slate-50">
                  <CalendarPlus className="w-5 h-5 mr-2" /> Add to my calendar
              </button>
              <p className="text-xs text-slate-500 mt-2">Medicine names and instructions will be visible in your calendar. If you change a reminder here, change it there too.</p>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm mb-6">
              <textarea
                value={scheduleInput}
                onChange={(e) => setScheduleInput(e.target.value)}
                disabled={isAddingSchedule}
                className="w-full border p-3 rounded-lg mb-2 h-20 focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder='Type here to add (e.g. Iron pill daily at 10am)'
                aria-label="Describe a new reminder"
              />
              <button
                onClick={handleAddToSchedule}
                disabled={!scheduleInput.trim() || isAddingSchedule}
                className="w-full bg-emerald-600 text-white py-2 rounded-lg font-bold hover:bg-emerald-700 disabled:opacity-50 flex items-center justify-center"
              >
                {isAddingSchedule
                  ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> Understanding your input...</>
                  : <><Sparkles className="w-4 h-4 mr-2" /> Add to Schedule</>}
              </button>
          </div>
          <div className="space-y-3 pb-24">
              {sorted.map(r => {
                  const done = r.lastActionDate === today;
                  return (
                      <div key={r.id} className={`bg-white p-4 rounded-xl border border-slate-200 shadow-sm ${done ? 'opacity-60 bg-slate-100' : ''}`}>
                          <div className="flex justify-between items-start">
                              <div>
                                  <h4 className={`font-bold text-lg ${done ? 'line-through' : ''}`}>{r.name}</h4>
                                  <p className="text-slate-500 flex items-center text-sm"><Clock className="w-4 h-4 mr-1" /> {r.time} • {r.frequency}</p>
                                  {r.instructions && <p className="text-xs text-orange-600 mt-1">{r.instructions}</p>}
                                  {doses[r.id]?.state === 'late' && (
                                      <p className="text-sm font-bold text-red-700 mt-1">Late: planned for {r.time}.{r.type === 'medicine' && ' Not sure about taking it now? Please ask your doctor or pharmacist.'}</p>
                                  )}
                                  {doses[r.id]?.state === 'snoozed' && <p className="text-sm font-bold text-amber-700 mt-1">Will remind you again soon</p>}
                                  {!alertDays(r.frequency) && <p className="text-sm font-bold text-red-700 mt-1">No alarm: MediMitra only understands "Daily" or named days like "Monday".</p>}
                                  {hasSeveralDoses(r.frequency) && <p className="text-sm font-bold text-red-700 mt-1">Rings only at {r.time}. Add each other time separately.</p>}
                              </div>
                              {!done ? (
                                  <div className="flex space-x-2">
                                      <button onClick={() => onMedAction(r.id, 'taken')} className="bg-green-100 p-3 rounded-full text-green-600 hover:bg-green-200" aria-label={`Mark ${r.name} as taken`}><Check className="w-6 h-6" /></button>
                                      <button onClick={() => onMedAction(r.id, 'skipped')} className="bg-red-100 p-3 rounded-full text-red-600 hover:bg-red-200" aria-label={`Mark ${r.name} as skipped`}><XCircle className="w-6 h-6" /></button>
                                  </div>
                              ) : (
                                  <div className="flex items-center gap-2">
                                      <div className={`px-3 py-1 rounded-full text-xs font-bold ${r.lastActionStatus === 'taken' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                          {r.lastActionStatus === 'taken' ? 'Taken' : 'Skipped'}
                                      </div>
                                      <button onClick={() => onMedUndo(r.id)} className="p-2 text-slate-400 hover:text-slate-600 bg-white rounded-full border border-slate-200 hover:border-slate-400" title="Undo"><RotateCcw className="w-4 h-4" /></button>
                                  </div>
                              )}
                          </div>
                      </div>
                  );
              })}
          </div>
      </div>
  );
};
