
import React from 'react';

const MegaphoneIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.136A1.76 1.76 0 015.882 11H12.118a1.76 1.76 0 011.76 1.76v.286a1.76 1.76 0 01-3.52 0V12.5h-1.882a.88.88 0 01-.88-.882V5.882a.88.88 0 01.88-.882h1.882a.88.88 0 01.88.882z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);

export default MegaphoneIcon;
