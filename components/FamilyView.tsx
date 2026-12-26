import { Edit2, MessageCircle, Phone, Plus, Users } from 'lucide-react';

import { RelationFolder } from '../types';
import { isClinician } from '../lib/persona';
import { Avatar } from './Avatar';

interface FamilyViewProps {
  members: RelationFolder[];
  onOpenChat: (relationId: string) => void;
  /** Opens the message window, or asks for a phone number first. */
  onRealMessage: (id: string) => void;
  onEditMember: (id: string) => void;
  onAddMember: () => void;
}

export const FamilyView = ({ members, onOpenChat, onRealMessage, onEditMember, onAddMember }: FamilyViewProps) => (
    <div className="p-4 bg-slate-50 h-full overflow-y-auto">
        <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center"><Users className="mr-2 text-emerald-700" /> My family</h2>
        <p className="text-sm text-slate-700 mb-4">"Message" reaches the real person on WhatsApp. "AI chat" is only the AI.</p>
        <div className="grid grid-cols-2 gap-4">
          {members.map(f => (
              <div key={f.info.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center text-center relative group">
                  <button onClick={() => onEditMember(f.info.id)} className="absolute top-1 right-1 text-slate-600 hover:text-emerald-800 p-3" aria-label={`Edit ${f.info.name}`}><Edit2 className="w-4 h-4" /></button>
                  <Avatar src={f.info.photo} name={f.info.name} size="xl" />
                  <h3 className="font-bold mt-2 text-lg">{f.info.name}{f.info.age && <span className="text-slate-600 text-sm font-normal"> ({f.info.age})</span>}</h3>
                  <p className="text-emerald-700 text-sm font-medium">{f.info.relationship}</p>
                  <button onClick={() => onRealMessage(f.info.id)} aria-label={f.info.phone ? `Send ${f.info.name} a real message` : `Add a phone number for ${f.info.name}`} className="mt-3 w-full bg-emerald-700 text-white px-2 py-3 rounded-xl font-bold flex items-center justify-center hover:bg-emerald-800">
                    {f.info.phone ? <><MessageCircle className="w-4 h-4 mr-1 shrink-0" /> Message</> : <><Phone className="w-4 h-4 mr-1 shrink-0" /> Add phone</>}
                  </button>
                  {!isClinician(f.info.name, f.info.relationship) && (
                    <button onClick={() => onOpenChat(f.info.id)} aria-label={`AI chat with ${f.info.name}`} className="mt-2 w-full bg-amber-100 text-amber-900 px-2 py-2 rounded-xl text-sm font-bold">AI chat</button>
                  )}
              </div>
          ))}
        </div>
        <button onClick={onAddMember} className="w-full mt-4 py-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-600 font-bold hover:bg-slate-100 flex items-center justify-center transition-colors">
          <Plus className="mr-2" /> Add new family member
        </button>
    </div>
);
