import { useEffect, useState } from 'react';

export const Avatar = ({ src, name, size = "md" }: { src?: string, name: string, size?: "sm"|"md"|"lg"|"xl" }) => {
  const [imgError, setImgError] = useState(false);
  useEffect(() => { setImgError(false); }, [src]);
  const dims = { sm: "w-8 h-8", md: "w-12 h-12", lg: "w-16 h-16", xl: "w-24 h-24" };
  const initials = name.trim().split(/\s+/).slice(0, 2).map(w => Array.from(w)[0]).join("").toUpperCase() || "?";
  
  return (
    <span className={`${dims[size]} rounded-full flex-shrink-0 bg-slate-200 overflow-hidden border border-slate-300 flex items-center justify-center relative`}>
      {src && !imgError ? (
        <img 
            src={src} 
            alt="" 
            className="w-full h-full object-cover" 
            onError={() => setImgError(true)}
        />
      ) : (
        <span aria-hidden="true" className="text-slate-700 font-bold">{initials}</span>
      )}
    </span>
  );
};
