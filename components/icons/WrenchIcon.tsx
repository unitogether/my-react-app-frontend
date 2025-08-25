
import React from 'react';

const WrenchIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.87-5.87m0 0L11.42 15.17m5.87-5.87L15.17 11.42m-5.87 5.87-1.42-1.42a2.652 2.652 0 0 1 0-3.749L9.25 9.25l-1.42-1.42a2.652 2.652 0 0 1-1.17-2.47l-.12-.619a2.652 2.652 0 0 1 1.17-2.47l1.42 1.42L9.25 9.25l1.42 1.42a2.652 2.652 0 0 1 0 3.749l1.42 1.42Z" />
  </svg>
);

export default WrenchIcon;