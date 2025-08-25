
import React from 'react';
import ArrowRightIcon from './icons/ArrowRightIcon';

interface BackButtonProps {
    onClick: () => void;
}

const BackButton: React.FC<BackButtonProps> = ({ onClick }) => {
    return (
        <button
            onClick={onClick}
            className="flex items-center text-sm font-semibold text-gray-600 hover:text-gray-900 transition-colors"
            aria-label="חזור למסך הקודם"
        >
            <ArrowRightIcon className="h-5 w-5 ml-2" />
            <span>חזרה</span>
        </button>
    );
};

export default BackButton;
