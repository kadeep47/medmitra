import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Send, Sparkles, Stethoscope } from 'lucide-react';

import { RelationFolder } from '../types';
import { isClinician } from '../lib/persona';
import { formatWhen } from '../lib/utils';
import { Avatar } from './Avatar';

interface ChatDetailViewProps {
  folder: RelationFolder;
  onBack: () => void;
  onSendMessage: (text: string) => void;
}

export const ChatDetailView = ({ folder, onBack, onSendMessage }: ChatDetailViewProps) => {
    const [draft, setDraft] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const { info, chat } = folder;
    const isDoctor = isClinician(info.name, info.relationship);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chat]);

    const sendCurrentDraft = () => {
        const text = draft.trim();
        if (!text) return;
        onSendMessage(text);
        setDraft('');
    };

    return (
      <div className="flex flex-col h-full bg-[#e5ddd5]">
           <div className="bg-emerald-700 p-3 text-white flex items-center shadow-md z-10 sticky top-0">
              <button onClick={onBack} aria-label="Back to chats" className="mr-2 p-1 hover:bg-emerald-800 rounded-full"><ArrowLeft className="w-6 h-6" /></button>
              <Avatar src={info.photo} name={info.name} size="sm" />
              <div className="ml-3 flex-1">
                  <h3 className="font-bold flex items-center">{info.name} {isDoctor && <Stethoscope className="w-4 h-4 ml-1 text-white" />}</h3>
                  <p className="text-xs">{isDoctor ? 'Chat is turned off' : `AI chat in the style of your ${info.relationship.toLowerCase()}`}</p>
              </div>
           </div>
           <p className="bg-amber-100 text-slate-900 text-base p-3 border-b border-amber-300">
              {isDoctor
                ? 'This is not a real doctor. MediMitra does not imitate doctors, so you cannot chat here. Please call your doctor or pharmacist.'
                : `These replies are written by AI, not by ${info.name}. ${info.name} cannot see this chat. To reach ${info.name}, use the Family tab.`}
           </p>
           <div role="log" aria-label="Messages" tabIndex={0} className="flex-1 overflow-y-auto p-4 space-y-3">
              {chat.length === 0 && <div className="text-center text-slate-600 text-sm mt-10 p-4 bg-white/50 rounded-lg mx-auto max-w-[80%]">No messages yet.</div>}
              {chat.map(msg => {
                  const isMe = msg.senderId === 'user';
                  return (
                      <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[80%] rounded-lg p-2 shadow-sm relative ${isMe ? 'bg-[#dcf8c6]' : 'bg-white'}`}>
                              {msg.metadata?.imageUrl && <img src={msg.metadata.imageUrl} alt="" className="rounded-lg w-64 h-auto mb-1" />}
                              <div className="text-slate-800 whitespace-pre-wrap break-words">{msg.content}</div>
                              {!isMe && <span className="text-xs font-bold text-amber-900 flex items-center mt-1"><Sparkles className="w-3 h-3 mr-1" /> {msg.senderId === 'system' ? 'MediMitra' : 'Written by AI'}</span>}
                              <span className="text-xs text-slate-600 block text-right mt-1">{formatWhen(msg.timestamp)}</span>
                          </div>
                      </div>
                  );
              })}
              <div ref={messagesEndRef} />
           </div>
           {!isDoctor && <div className="p-2 bg-white flex items-center space-x-2">
              <input 
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { 
                      if (e.key === 'Enter') {
                          e.preventDefault();
                          sendCurrentDraft();
                      } 
                  }} 
                  className="flex-1 bg-slate-100 rounded-full px-4 py-3 outline-none focus:ring-2 focus:ring-emerald-500" 
                  placeholder="Message the AI..." 
                  aria-label={`Message the AI in the style of ${info.name}`}
              />
              <button 
                  onClick={sendCurrentDraft}
                  disabled={!draft.trim()}
                  className="bg-emerald-700 text-white p-3 rounded-full shadow-sm hover:bg-emerald-800 disabled:opacity-40"
                  aria-label="Send message"
              >
                  <Send className="w-5 h-5" />
              </button>
           </div>}
      </div>
    );
};
