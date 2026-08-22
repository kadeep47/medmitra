import React, { useState } from 'react';
import { Activity, Droplet, Key, Phone, PlayCircle, Ruler, Scale, ShieldCheck, User } from 'lucide-react';

import { UserProfile } from '../types';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  profile: UserProfile;
  onResetDemo: () => void;
  apiKeyConfigured: boolean;
  onSaveApiKey: (key: string) => void;
  onClearApiKey: () => void;
}

export const ProfileView = ({ profile, onResetDemo, apiKeyConfigured, onSaveApiKey, onClearApiKey }: ProfileViewProps) => {
  const [keyDraft, setKeyDraft] = useState('');
  const [showKeySection, setShowKeySection] = useState(false);

  return (
  <div className="p-6 bg-slate-50 h-full overflow-y-auto pb-24">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><User className="mr-2 text-emerald-600" /> My Profile</h2>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 flex items-center">
          <div className="w-24 h-24 bg-slate-200 rounded-full overflow-hidden border-4 border-slate-50 shadow-sm relative shrink-0">
              <Avatar src={profile.userPhoto} name={profile.userName} size="xl" />
          </div>
          <div className="ml-6">
              <h3 className="text-2xl font-bold text-slate-800">{profile.medical.fullName}</h3>
              <p className="text-slate-500 font-medium">Age: {profile.medical.age}</p>
          </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
           <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center justify-center text-center">
               <Droplet className="w-6 h-6 text-blue-500 mb-1" /><span className="text-xs text-blue-400 font-bold uppercase">Blood</span><span className="text-xl font-bold text-blue-700">{profile.medical.bloodType}</span>
          </div>
           <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center justify-center text-center">
               <Ruler className="w-6 h-6 text-purple-500 mb-1" /><span className="text-xs text-purple-400 font-bold uppercase">Height</span><span className="text-xl font-bold text-purple-700">{profile.medical.height}</span>
          </div>
           <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex flex-col items-center justify-center text-center">
               <Scale className="w-6 h-6 text-orange-500 mb-1" /><span className="text-xs text-orange-400 font-bold uppercase">Weight</span><span className="text-xl font-bold text-orange-700">{profile.medical.weight}</span>
          </div>
           <div className="bg-green-50 p-4 rounded-xl border border-green-100 flex flex-col items-center justify-center text-center">
               <Activity className="w-6 h-6 text-green-500 mb-1" /><span className="text-xs text-green-400 font-bold uppercase">Status</span><span className="text-xl font-bold text-green-700">Stable</span>
          </div>
      </div>
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
          <h4 className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Medical Notes</h4>
          <div className="space-y-2 text-sm">
              <p className="text-slate-600"><span className="font-bold text-slate-800">Conditions:</span> {profile.medical.conditions || 'None recorded'}</p>
              <p className="text-slate-600"><span className="font-bold text-slate-800">Allergies:</span> {profile.medical.allergies || 'None recorded'}</p>
          </div>
      </div>
      <h4 className="font-bold text-slate-700 mb-3 flex items-center"><Phone className="w-4 h-4 mr-2" /> Emergency Contact</h4>
      <div className="bg-red-50 border border-red-100 p-4 rounded-xl mb-6 flex items-center justify-between">
          <div>
              <p className="font-bold text-red-900 text-lg">{profile.medical.emergencyContactName}</p>
              <p className="text-red-600 text-sm">{profile.medical.emergencyContactRelation} • {profile.medical.emergencyContactPhone}</p>
          </div>
          <a href={`tel:${profile.medical.emergencyContactPhone}`} className="bg-red-600 text-white p-3 rounded-full shadow-lg hover:bg-red-700"><Phone className="w-5 h-5" /></a>
      </div>
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
          <button onClick={() => setShowKeySection(s => !s)} className="w-full flex items-center justify-between text-left">
              <span className="font-bold text-slate-700 flex items-center"><Key className="w-4 h-4 mr-2" /> Gemini API Key</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${apiKeyConfigured ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                  {apiKeyConfigured ? 'Configured' : 'Not set'}
              </span>
          </button>
          {showKeySection && (
              <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-500 flex items-start">
                      <ShieldCheck className="w-3.5 h-3.5 mr-1 mt-0.5 shrink-0" />
                      Stored only on this device (localStorage) and sent directly to Google. Never uploaded anywhere else.
                  </p>
                  <input
                      type="password"
                      value={keyDraft}
                      onChange={e => setKeyDraft(e.target.value)}
                      placeholder="Paste API key (AI Studio)"
                      className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      aria-label="Gemini API key"
                  />
                  <div className="flex space-x-2">
                      <button
                          onClick={() => { onSaveApiKey(keyDraft); setKeyDraft(''); }}
                          disabled={!keyDraft.trim()}
                          className="flex-1 bg-emerald-600 text-white py-2 rounded-lg font-bold text-sm hover:bg-emerald-700 disabled:opacity-50"
                      >
                          Save Key
                      </button>
                      <button
                          onClick={() => onClearApiKey()}
                          disabled={!apiKeyConfigured}
                          className="flex-1 bg-slate-100 text-slate-600 py-2 rounded-lg font-bold text-sm hover:bg-slate-200 border border-slate-200 disabled:opacity-50"
                      >
                          Remove
                      </button>
                  </div>
              </div>
          )}
      </div>
      <button onClick={onResetDemo} className="w-full bg-slate-100 text-slate-600 py-4 rounded-xl font-bold flex items-center justify-center hover:bg-slate-200 border border-slate-200">
          <PlayCircle className="mr-2 w-5 h-5" /> Reset / Reload Demo
      </button>
  </div>
  );
};
