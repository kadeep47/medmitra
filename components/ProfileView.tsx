import { Activity, Droplet, Phone, PlayCircle, Ruler, Scale, User } from 'lucide-react';

import { UserProfile } from '../types';
import { Avatar } from './Avatar';

interface ProfileViewProps {
  profile: UserProfile;
  onResetDemo: () => void;
}

export const ProfileView = ({ profile, onResetDemo }: ProfileViewProps) => (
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
      <h4 className="font-bold text-slate-700 mb-3 flex items-center"><Phone className="w-4 h-4 mr-2" /> Emergency Contact</h4>
      <div className="bg-red-50 border border-red-100 p-4 rounded-xl mb-6 flex items-center justify-between">
          <div>
              <p className="font-bold text-red-900 text-lg">{profile.medical.emergencyContactName}</p>
              <p className="text-red-600 text-sm">{profile.medical.emergencyContactRelation} • {profile.medical.emergencyContactPhone}</p>
          </div>
          <a href={`tel:${profile.medical.emergencyContactPhone}`} className="bg-red-600 text-white p-3 rounded-full shadow-lg hover:bg-red-700"><Phone className="w-5 h-5" /></a>
      </div>
      <button onClick={onResetDemo} className="w-full bg-slate-100 text-slate-600 py-4 rounded-xl font-bold flex items-center justify-center hover:bg-slate-200 border border-slate-200">
          <PlayCircle className="mr-2 w-5 h-5" /> Reset / Reload Demo
      </button>
  </div>
);
