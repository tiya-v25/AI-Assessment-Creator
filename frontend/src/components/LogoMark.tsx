'use client';

import { useId } from 'react';

// A sheet of paper with a folded corner, filled with the brand gradient.
export default function LogoMark({ size = 34 }: { size?: number }) {
  const gid = `papr-grad-${useId().replace(/:/g, '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#A78BFA" />
          <stop offset="0.5" stopColor="#6366F1" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <path d="M9 4h15l9 9v20a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z" fill={`url(#${gid})`} />
      <path d="M24 4v6a3 3 0 0 0 3 3h6z" fill="#fff" fillOpacity="0.45" />
      <rect x="11" y="19" width="16" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.9" />
      <rect x="11" y="25" width="11" height="2.6" rx="1.3" fill="#fff" fillOpacity="0.65" />
    </svg>
  );
}
