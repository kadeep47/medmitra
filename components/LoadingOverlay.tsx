import React from 'react';
import { Loader2 } from 'lucide-react';

export const LoadingOverlay = ({ text }: { text: string }) => (
  <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
    <div className="bg-white p-6 rounded-2xl flex flex-col items-center shadow-2xl animate-in zoom-in duration-200 text-center max-w-sm">
      <Loader2 className="w-10 h-10 text-emerald-600 animate-spin mb-4" />
      <p className="font-bold text-slate-800 text-lg">{text}</p>
    </div>
  </div>
);
