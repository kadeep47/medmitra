import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

import { normalisePhone } from '../lib/phone';

export interface PersonDetails {
  name: string;
  relationship: string;
  /** '' or a full number such as +12025550123 */
  phone: string;
  age: string;
  personality: string;
}

interface PersonFormProps {
  initial?: Partial<PersonDetails>;
  /** Emergency contacts need a number, and have no AI chat. */
  emergency?: boolean;
  onSave: (person: PersonDetails) => void;
  onDelete?: () => void;
}

const EMPTY: PersonDetails = { name: '', relationship: '', phone: '', age: '', personality: '' };

export const PersonForm = ({ initial, emergency, onSave, onDelete }: PersonFormProps) => {
  const [person, setPerson] = useState<PersonDetails>({ ...EMPTY, ...initial, phone: initial?.phone ?? '' });
  const [phoneError, setPhoneError] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const typed = person.phone.trim();
    const phone = typed ? normalisePhone(typed) : '';
    if (phone === null || (emergency && !phone)) {
      setPhoneError(true);
      return;
    }
    onSave({ ...person, name: person.name.trim(), relationship: person.relationship.trim(), phone });
  };

  const field = (key: keyof PersonDetails, label: string, placeholder: string, extra: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block text-sm font-bold text-slate-700">
      {label}
      <input
        value={person[key]}
        onChange={e => { setPerson(p => ({ ...p, [key]: e.target.value })); if (key === 'phone') setPhoneError(false); }}
        className="w-full border p-3 mt-1 rounded-lg text-base font-normal"
        placeholder={placeholder}
        {...extra}
      />
    </label>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      {field('name', 'Name', 'e.g. Soniya', { autoFocus: true })}
      {field('relationship', 'Relationship', 'e.g. Daughter')}
      {field('phone', emergency ? 'Phone' : 'Phone (optional)', 'e.g. +91 and the number', { type: 'tel', 'aria-invalid': phoneError })}
      {phoneError && <p role="status" className="text-sm font-bold text-red-700">Please check the phone number. Outside India, start with + and the country code.</p>}
      {!emergency && (
        <div className="flex space-x-3">
          {field('age', 'Age', 'e.g. 35', { inputMode: 'numeric' })}
          {field('personality', 'AI chat style', 'e.g. Caring')}
        </div>
      )}
      <div className="flex space-x-2">
        {onDelete && (
          <button type="button" onClick={onDelete} className="flex-1 bg-red-100 text-red-800 py-3 rounded-lg font-bold hover:bg-red-200 flex items-center justify-center">
            <Trash2 className="w-4 h-4 mr-2" /> Remove
          </button>
        )}
        <button type="submit" disabled={!person.name.trim() || !person.relationship.trim()} className="flex-1 bg-emerald-700 text-white py-3 rounded-lg font-bold hover:bg-emerald-800 disabled:opacity-50">Save</button>
      </div>
    </form>
  );
};
