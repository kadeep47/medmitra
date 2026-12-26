import React, { useState } from 'react';

import { Reminder } from '../types';

export type NewReminder = Pick<Reminder, 'name' | 'time' | 'frequency' | 'type' | 'instructions'>;

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Adds a reminder without AI, so nothing is guessed and no key or internet is needed. */
export const ReminderForm = ({ onSave }: { onSave: (r: NewReminder) => void }) => {
  const [name, setName] = useState('');
  const [time, setTime] = useState('');
  const [everyDay, setEveryDay] = useState(true);
  const [days, setDays] = useState<string[]>([]);
  const [instructions, setInstructions] = useState('');
  const [type, setType] = useState<Reminder['type']>('medicine');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      name: name.trim(),
      time,
      frequency: everyDay ? 'Daily' : DAYS.filter(d => days.includes(d)).join(', '),
      type,
      instructions: instructions.trim() || undefined
    });
  };

  const input = 'w-full border p-3 mt-1 rounded-lg text-base font-normal';
  return (
    <form onSubmit={submit} className="space-y-4 text-slate-800">
      <fieldset className="flex gap-4">
        <legend className="sr-only">Type</legend>
        <label className="flex items-center"><input type="radio" name="type" className="w-5 h-5 mr-2" checked={type === 'medicine'} onChange={() => setType('medicine')} /> Medicine</label>
        <label className="flex items-center"><input type="radio" name="type" className="w-5 h-5 mr-2" checked={type === 'lifestyle'} onChange={() => setType('lifestyle')} /> Habit</label>
      </fieldset>
      <label className="block text-sm font-bold">Name<input autoFocus value={name} onChange={e => setName(e.target.value)} className={input} placeholder="e.g. Iron pill" /></label>
      <label className="block text-sm font-bold">Time<input type="time" value={time} onChange={e => setTime(e.target.value)} className={input} /></label>
      <fieldset className="space-y-2">
        <legend className="text-sm font-bold mb-1">Which days?</legend>
        <label className="flex items-center"><input type="radio" name="days" className="w-5 h-5 mr-2" checked={everyDay} onChange={() => setEveryDay(true)} /> Every day</label>
        <label className="flex items-center"><input type="radio" name="days" className="w-5 h-5 mr-2" checked={!everyDay} onChange={() => setEveryDay(false)} /> Only some days</label>
        {!everyDay && (
          <div className="grid grid-cols-2 gap-2 pl-7">
            {DAYS.map(d => (
              <label key={d} className="flex items-center">
                <input type="checkbox" className="w-5 h-5 mr-2" checked={days.includes(d)} onChange={e => setDays(prev => (e.target.checked ? [...prev, d] : prev.filter(x => x !== d)))} /> {d}
              </label>
            ))}
          </div>
        )}
      </fieldset>
      <label className="block text-sm font-bold">Instructions (optional)<input value={instructions} onChange={e => setInstructions(e.target.value)} className={input} placeholder="e.g. After breakfast" /></label>
      <button type="submit" disabled={!name.trim() || !time || (!everyDay && days.length === 0)} className="w-full bg-emerald-700 text-white py-3 rounded-lg text-lg font-bold hover:bg-emerald-800 disabled:opacity-50">Save reminder</button>
    </form>
  );
};
