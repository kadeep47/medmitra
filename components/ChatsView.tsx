import { Camera, MoreVertical, Search, Stethoscope, Users, Video } from 'lucide-react';

import { RelationFolder } from '../types';
import { isClinician } from '../lib/persona';
import { Avatar } from './Avatar';

interface ChatsViewProps {
  relations: RelationFolder[];
  onOpenChat: (relationId: string) => void;
  onGoToFamily: () => void;
}

export const ChatsView = ({ relations, onOpenChat, onGoToFamily }: ChatsViewProps) => (
    <div className="flex flex-col h-full bg-white">
      <div className="bg-emerald-600 p-4 text-white flex justify-between items-center shadow-md">
         <h1 className="text-xl font-bold">MediMitra Chats</h1>
         <div className="flex space-x-3">
            <Search className="w-6 h-6 opacity-80" />
            <MoreVertical className="w-6 h-6 opacity-80" />
         </div>
      </div>
      
      <div className="flex-1 overflow-y-auto">
        {relations.length === 0 && (
            <div className="flex flex-col items-center justify-center h-40 text-slate-400">
                <p>No chats yet.</p>
                <button onClick={onGoToFamily} className="text-emerald-600 font-bold mt-2">Add Family</button>
            </div>
        )}
        {[...relations]
         .sort((a,b) => b.lastMessageTime - a.lastMessageTime)
         .map(folder => {
            const { info, chat, unreadCount } = folder;
            const lastMsg = chat[chat.length - 1];
            const isDoctor = isClinician(info.name, info.relationship);

            return (
                <div key={info.id} onClick={() => onOpenChat(info.id)} className="flex items-center p-4 border-b border-slate-100 hover:bg-slate-50 cursor-pointer transition-colors active:bg-slate-100">
                    <Avatar src={info.photo} name={info.name} size="lg" />
                    <div className="ml-4 flex-1">
                        <div className="flex justify-between items-baseline">
                            <h3 className="font-bold text-slate-800 text-lg flex items-center">
                                {info.name}
                                <span className="ml-2 text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-full">AI</span>
                                {isDoctor && <Stethoscope className="w-4 h-4 ml-1 text-blue-500" />}
                            </h3>
                            <span className="text-xs text-slate-500">
                                {lastMsg ? new Date(lastMsg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'New'}
                            </span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                            <p className="text-slate-600 text-sm truncate flex items-center max-w-[200px]">
                                {lastMsg ? (
                                    <>
                                        {lastMsg.type === 'video' && <Video className="w-3 h-3 mr-1 text-emerald-600 inline" />}
                                        {lastMsg.type === 'image' && <Camera className="w-3 h-3 mr-1 text-blue-600 inline" />}
                                        {lastMsg.type === 'video' ? 'Video Message' : (lastMsg.type === 'image' ? 'Image Shared' : lastMsg.content)}
                                    </>
                                ) : <span className="text-slate-400 italic">Tap to start chat</span>}
                            </p>
                            {unreadCount > 0 && (
                                <span className="bg-emerald-500 text-white text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center animate-pulse">
                                    {unreadCount}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
            );
        })}
      </div>
      <button onClick={onGoToFamily} className="absolute bottom-24 right-6 bg-emerald-600 text-white p-4 rounded-full shadow-lg hover:bg-emerald-700 transition-transform hover:scale-105 active:scale-95 z-20">
        <Users className="w-6 h-6" />
      </button>
    </div>
);
