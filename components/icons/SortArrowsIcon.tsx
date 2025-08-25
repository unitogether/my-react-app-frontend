import React from 'react';

interface SortArrowsIconProps {
  isActive: boolean;
  direction?: 'ascending' | 'descending';
}

const SortArrowsIcon: React.FC<SortArrowsIconProps> = ({ isActive, direction }) => {
  const color = isActive ? 'text-gray-800' : 'text-gray-400';
  const upArrowOpacity = isActive && direction === 'ascending' ? 'opacity-100' : 'opacity-40';
  const downArrowOpacity = isActive && direction === 'descending' ? 'opacity-100' : 'opacity-40';

  return (
    <div className={`inline-flex flex-col items-center justify-center w-3 h-3 ml-2 ${color}`}>
        <svg className={`w-full h-auto -mb-1 ${upArrowOpacity}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 15l7-7 7 7" /></svg>
        <svg className={`w-full h-auto -mt-1 ${downArrowOpacity}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 9l-7 7-7-7" /></svg>
    </div>
  );
};

export default SortArrowsIcon;
