import { useState } from 'react';
import { MessageCircle, Phone, Pill } from 'lucide-react';

import { formatPhone, whatsAppLink } from '../lib/phone';

interface RealMessageProps {
  name: string;
  phone: string;
  medicineSummary: string;
}

/** A message to the real person. MediMitra never sends it: WhatsApp opens and the user presses send there. */
export const RealMessage = ({ name, phone, medicineSummary }: RealMessageProps) => {
  const [text, setText] = useState('');
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-700">This goes to {name}, not to the AI. WhatsApp will open with your message, and you press send there.</p>
      <p className="text-lg font-bold text-slate-900">{formatPhone(phone)}</p>
      <label className="block text-sm font-bold text-slate-700">
        Your message
        <textarea autoFocus value={text} onChange={e => setText(e.target.value)} className="w-full border p-3 mt-1 rounded-lg h-32 text-base font-normal" placeholder="e.g. Please call me when you are free" />
      </label>
      <button type="button" onClick={() => setText(t => (t.trim() ? `${t.trimEnd()}\n\n` : '') + medicineSummary)} className="w-full bg-white text-slate-800 py-3 rounded-lg font-bold border-2 border-slate-300 flex items-center justify-center">
        <Pill className="w-5 h-5 mr-2" /> Add today's medicines
      </button>
      {text.trim() ? (
        <a href={whatsAppLink(phone, text.trim())} target="_blank" rel="noopener noreferrer" className="w-full bg-emerald-700 text-white py-3 rounded-lg text-lg font-bold flex items-center justify-center hover:bg-emerald-800">
          <MessageCircle className="w-5 h-5 mr-2" /> Open in WhatsApp
        </a>
      ) : (
        <button type="button" disabled className="w-full bg-emerald-700 text-white py-3 rounded-lg text-lg font-bold opacity-50">Open in WhatsApp</button>
      )}
      <a href={`tel:${phone}`} className="w-full bg-white text-slate-800 py-3 rounded-lg font-bold border-2 border-slate-300 flex items-center justify-center">
        <Phone className="w-5 h-5 mr-2" /> Call {name}
      </a>
    </div>
  );
};
