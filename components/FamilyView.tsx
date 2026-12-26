import { Edit2, Plus, Users } from 'lucide-react';

import { RelationFolder } from '../types';
import { Avatar } from './Avatar';

interface FamilyViewProps {
  members: RelationFolder[];
  onOpenChat: (relationId: string) => void;
  onEditMember: (id: string, currentName: string) => void;
  onAddMember: () => void;
}

export const FamilyView = ({ members, onOpenChat, onEditMember, onAddMember }: FamilyViewProps) => (
    <div className="p-4 bg-slate-50 h-full overflow-y-auto">
        <h2 className="text-2xl font-bold text-slate-800 mb-4 flex items-center"><Users className="mr-2 text-emerald-600" /> My Family</h2>
        <div className="grid grid-cols-2 gap-4">
          {members.map(f => (
              <div key={f.info.id} className="bg-white p-4 rounded-xl shadow-sm border border-slate-100 flex flex-col items-center text-center relative group">
                  <button onClick={() => onEditMember(f.info.id, f.info.name)} className="absolute top-2 right-2 text-slate-300 hover:text-emerald-600 p-1" aria-label={`Edit ${f.info.name}`}><Edit2 className="w-4 h-4" /></button>
                  <Avatar src={f.info.photo} name={f.info.name} size="xl" />
                  <h3 className="font-bold mt-2 text-lg">{f.info.name} <span className="text-slate-400 text-sm font-normal">({f.info.age})</span></h3>
                  <p className="text-emerald-600 text-sm font-medium">{f.info.relationship}</p>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2 italic min-h-[2.5em]">"{f.info.personality}"</p>
                  <button onClick={() => onOpenChat(f.info.id)} className="mt-3 text-xs bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full font-bold">AI chat</button>
              </div>
          ))}
        </div>
        <button onClick={onAddMember} className="w-full mt-4 py-4 border-2 border-dashed border-slate-300 rounded-xl text-slate-500 font-bold hover:bg-slate-100 flex items-center justify-center transition-colors">
          <Plus className="mr-2" /> Add New Family Member
        </button>
    </div>
);
