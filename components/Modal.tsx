import React, { useEffect, useId, useState } from 'react';
import { X } from 'lucide-react';

/** Covers the screen but not a due reminder above it. App makes what is behind it `inert`. */
export const Modal = ({ title, onClose, children }: { title: string, onClose: () => void, children: React.ReactNode }) => {
  const titleId = useId();
  // Read while rendering, before a field inside takes the focus.
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => () => opener?.focus(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="absolute inset-0 bg-black/60 z-40 flex items-center justify-center p-4 backdrop-blur-sm">
      <div role="dialog" aria-labelledby={titleId} className="bg-white rounded-2xl shadow-2xl w-full max-w-sm max-h-full overflow-y-auto">
        <div className="bg-slate-100 p-4 border-b border-slate-200 flex justify-between items-center">
          <h3 id={titleId} className="font-bold text-lg text-slate-800">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="p-2 bg-white rounded-full hover:bg-slate-200 transition-colors">
            <X className="w-5 h-5 text-slate-600" />
          </button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
};
