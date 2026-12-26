import { Stethoscope, Users } from 'lucide-react';

import { RelationFolder } from '../types';
import { isClinician } from '../lib/persona';
import { formatWhen } from '../lib/utils';
import { Avatar } from './Avatar';

interface ChatsViewProps {
  relations: RelationFolder[];
  onOpenChat: (relationId: string) => void;
  onGoToFamily: () => void;
}

export const ChatsView = ({ relations, onOpenChat, onGoToFamily }: ChatsViewProps) => (
    <div className="flex flex-col h-full bg-white">
      <div className="bg-emerald-700 p-4 text-white flex justify-between items-center shadow-md">
         <h1 className="text-xl font-bold">MediMitra Chats</h1>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {relations.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-slate-600">
                <p>No chats yet.</p>
                <button onClick={onGoToFamily} className="text-emerald-700 font-bold mt-2">Add family</button>
            </div>
        )}
        {[...relations]
         .sort((a,b) => b.lastMessageTime - a.lastMessageTime)
         .map(folder => {
            const { info, chat, unreadCount } = folder;
            const lastMsg = chat[chat.length - 1];
            const isDoctor = isClinician(info.name, info.relationship);

            return (
                <button key={info.id} onClick={() => onOpenChat(info.id)} className="w-full text-left flex items-center p-4 border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors active:bg-slate-100">
                    <Avatar src={info.photo} name={info.name} size="lg" />
                    <span className="ml-4 flex-1 min-w-0">
                        <span className="flex justify-between items-baseline">
                            <span className="font-bold text-slate-800 text-lg flex items-center">
                                {info.name}
                                <span className="ml-2 text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">AI</span>
                                {isDoctor && <Stethoscope className="w-4 h-4 ml-1 text-blue-600" />}
                            </span>
                            <span className="text-xs text-slate-600">{lastMsg ? formatWhen(lastMsg.timestamp) : 'New'}</span>
                        </span>
                        <span className="flex justify-between items-center mt-1">
                            <span className="text-slate-600 text-sm truncate">{lastMsg ? lastMsg.content : 'Tap to start an AI chat'}</span>
                            {unreadCount > 0 && (
                                <span aria-label={`${unreadCount} unread`} role="img" className="ml-2 shrink-0 bg-emerald-700 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center">
                                    {unreadCount}
                                </span>
                            )}
                        </span>
                    </span>
                </button>
            );
        })}
      </div>
      <button onClick={onGoToFamily} aria-label="Go to family" className="absolute bottom-24 right-6 bg-emerald-700 text-white p-4 rounded-full shadow-lg hover:bg-emerald-800 transition-transform hover:scale-105 active:scale-95 z-20">
        <Users className="w-6 h-6" />
      </button>
    </div>
);
