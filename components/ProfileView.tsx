import React, { useState } from 'react';
import { Droplet, Key, Phone, PlayCircle, Ruler, Scale, ShieldCheck, User } from 'lucide-react';

import { UserProfile } from '../types';
import { formatPhone } from '../lib/phone';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  profile: UserProfile;
  onResetDemo: () => void;
  onEditEmergency: () => void;
  apiKeyConfigured: boolean;
  onSaveApiKey: (key: string) => void;
  onClearApiKey: () => void;
}

export const ProfileView = ({ profile, onResetDemo, onEditEmergency, apiKeyConfigured, onSaveApiKey, onClearApiKey }: ProfileViewProps) => {
  const [keyDraft, setKeyDraft] = useState('');
  const [showKeySection, setShowKeySection] = useState(false);
  const contactPhone = profile.medical.emergencyContactPhone;

  return (
  <div className="p-6 bg-slate-50 h-full overflow-y-auto pb-24">
      <h2 className="text-2xl font-bold text-slate-800 mb-6 flex items-center"><User className="mr-2 text-emerald-700" /> My profile</h2>
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 mb-6 flex items-center">
          <div className="w-24 h-24 bg-slate-200 rounded-full overflow-hidden border-4 border-slate-50 shadow-sm relative shrink-0">
              <Avatar src={profile.userPhoto} name={profile.medical.fullName || profile.userName} size="xl" />
          </div>
          <div className="ml-6">
              <h3 className="text-2xl font-bold text-slate-800">{profile.medical.fullName}</h3>
              <p className="text-slate-600 font-medium">Age: {profile.medical.age}</p>
          </div>
      </div>
      <div className="grid grid-cols-3 gap-3 mb-6">
           <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex flex-col items-center justify-center text-center">
               <Droplet className="w-6 h-6 text-blue-500 mb-1" /><span className="text-xs text-blue-800 font-bold uppercase">Blood</span><span className="text-xl font-bold text-blue-700">{profile.medical.bloodType}</span>
          </div>
           <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 flex flex-col items-center justify-center text-center">
               <Ruler className="w-6 h-6 text-purple-500 mb-1" /><span className="text-xs text-purple-800 font-bold uppercase">Height</span><span className="text-xl font-bold text-purple-700">{profile.medical.height}</span>
          </div>
           <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 flex flex-col items-center justify-center text-center">
               <Scale className="w-6 h-6 text-orange-500 mb-1" /><span className="text-xs text-orange-800 font-bold uppercase">Weight</span><span className="text-xl font-bold text-orange-700">{profile.medical.weight}</span>
          </div>
      </div>
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
          <h3 className="font-bold text-slate-700 mb-3 text-sm uppercase tracking-wide">Medical notes</h3>
          <div className="space-y-2 text-sm">
              <p className="text-slate-600"><span className="font-bold text-slate-800">Conditions:</span> {profile.medical.conditions || 'None recorded'}</p>
              <p className="text-slate-600"><span className="font-bold text-slate-800">Allergies:</span> {profile.medical.allergies || 'None recorded'}</p>
          </div>
      </div>
      <h3 className="font-bold text-slate-700 mb-3 flex items-center"><Phone className="w-4 h-4 mr-2" /> Emergency</h3>
      <div className="bg-red-50 border border-red-200 p-4 rounded-xl mb-6 space-y-3">
          <a href="tel:112" className="w-full bg-red-700 text-white py-4 rounded-xl text-xl font-bold flex items-center justify-center hover:bg-red-800"><Phone className="w-6 h-6 mr-2" /> Call 112</a>
          <p className="text-sm text-red-900">112 is India's emergency number.</p>
          {contactPhone ? (
              <>
                  <a href={`tel:${contactPhone}`} className="w-full bg-white text-red-900 py-4 rounded-xl text-lg font-bold border-2 border-red-300 flex items-center justify-center"><Phone className="w-5 h-5 mr-2" /> Call {profile.medical.emergencyContactName}</a>
                  <p className="text-sm text-red-900">{profile.medical.emergencyContactRelation} • {formatPhone(contactPhone)}</p>
              </>
          ) : (
              <p className="text-red-900">No emergency contact yet.</p>
          )}
          <button onClick={onEditEmergency} className="w-full bg-white text-slate-800 py-3 rounded-xl font-bold border-2 border-slate-300">{contactPhone ? 'Change' : 'Add'} emergency contact</button>
      </div>
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 mb-6">
          <button aria-expanded={showKeySection} onClick={() => setShowKeySection(s => !s)} className="w-full flex items-center justify-between text-left">
              <span className="font-bold text-slate-700 flex items-center"><Key className="w-4 h-4 mr-2" /> Gemini API key</span>
              <span className={`text-xs font-bold px-2 py-1 rounded-full ${apiKeyConfigured ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-900'}`}>
                  {apiKeyConfigured ? 'Set' : 'Not set'}
              </span>
          </button>
          {showKeySection && (
              <div className="mt-3 space-y-2">
                  <p className="text-xs text-slate-600 flex items-start">
                      <ShieldCheck className="w-3.5 h-3.5 mr-1 mt-0.5 shrink-0" />
                      The key stays on this device and is sent only to Google. What you type to the AI goes to Google too.
                  </p>
                  <input
                      type="password"
                      value={keyDraft}
                      onChange={e => setKeyDraft(e.target.value)}
                      placeholder="Paste your key from Google AI Studio"
                      className="w-full border p-2 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                      aria-label="Gemini API key"
                  />
                  <div className="flex space-x-2">
                      <button
                          onClick={() => { onSaveApiKey(keyDraft); setKeyDraft(''); }}
                          disabled={!keyDraft.trim()}
                          className="flex-1 bg-emerald-700 text-white py-2 rounded-lg font-bold text-sm hover:bg-emerald-800 disabled:opacity-50"
                      >
                          Save key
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
          <PlayCircle className="mr-2 w-5 h-5" /> Reset demo
      </button>
  </div>
  );
};
