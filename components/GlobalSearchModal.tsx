import React, { useState } from 'react';
import { SearchResult, Tenant, Professional, MaintenanceRequest, Expense, Announcement } from '../types';
import { performGlobalSearch } from '../services/geminiService';
import SparklesIcon from './icons/SparklesIcon';
import SearchIcon from './icons/SearchIcon';
import UserGroupIcon from './icons/UserGroupIcon';
import BriefcaseIcon from './icons/BriefcaseIcon';
import WrenchIcon from './icons/WrenchIcon';
import ReceiptIcon from './icons/ReceiptIcon';
import MegaphoneIcon from './icons/MegaphoneIcon';


interface GlobalSearchModalProps {
    isOpen: boolean;
    onClose: () => void;
    onResultClick: (result: SearchResult) => void;
    data: {
        tenants: Tenant[];
        professionals: Professional[];
        maintenanceRequests: MaintenanceRequest[];
        expenses: Expense[];
        announcements: Announcement[];
    };
}

const ResultIcon: React.FC<{ type: SearchResult['type'] }> = ({ type }) => {
    const commonClass = "h-6 w-6 text-gray-500";
    switch (type) {
        case 'tenant':
            return <UserGroupIcon className={commonClass} />;
        case 'professional':
            return <BriefcaseIcon className={commonClass} />;
        case 'maintenance':
            return <WrenchIcon className={commonClass} />;
        case 'expense':
            return <ReceiptIcon className={commonClass} />;
        case 'announcement':
            return <MegaphoneIcon className={commonClass} />;
        default:
            return null;
    }
};

const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ isOpen, onClose, onResultClick, data }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasSearched, setHasSearched] = useState(false);

    if (!isOpen) return null;

    const handleSearch = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);
        setHasSearched(true);
        try {
            const searchResults = await performGlobalSearch(query, data);
            setResults(searchResults);
        } catch (err) {
            console.error(err);
            setError('אירעה שגיאה בחיפוש. נסה שוב מאוחר יותר.');
            setResults([]);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex justify-center items-start pt-20 z-50" onClick={onClose}>
            <div className="bg-white p-6 rounded-lg shadow-2xl w-full max-w-2xl mx-4 animate-fade-in-down" onClick={e => e.stopPropagation()}>
                <div className="flex items-center mb-4">
                    <SparklesIcon className="h-8 w-8 text-sky-500 mr-3" />
                    <h2 className="text-2xl font-bold text-gray-800">חיפוש חכם (AI)</h2>
                </div>
                 <p className="text-gray-600 mb-6 text-sm">כתוב מה שאתה מחפש בשפה חופשית, למשל: "מי החשמלאי שלנו?" או "החשבונית על תיקון המעלית".</p>

                <form onSubmit={handleSearch}>
                    <div className="relative">
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="הקלד כאן את החיפוש שלך..."
                            className="w-full p-4 pr-12 border border-gray-300 rounded-lg shadow-sm focus:ring-2 focus:ring-sky-500 focus:border-sky-500 text-lg"
                            autoFocus
                        />
                        <button type="submit" className="absolute top-1/2 right-4 transform -translate-y-1/2 text-gray-400 hover:text-sky-600" aria-label="חפש">
                            <SearchIcon className="h-6 w-6"/>
                        </button>
                    </div>
                </form>

                <div className="mt-6 max-h-[50vh] overflow-y-auto">
                    {isLoading && (
                        <div className="text-center p-8">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-600 mx-auto"></div>
                            <p className="mt-4 text-gray-600">העוזר החכם מחפש במערכת...</p>
                        </div>
                    )}
                    {error && <p className="text-center text-red-500 p-4">{error}</p>}

                    {!isLoading && hasSearched && results.length === 0 && !error && (
                         <div className="text-center p-8">
                            <p className="text-gray-600 font-semibold">לא נמצאו תוצאות עבור "{query}"</p>
                            <p className="text-gray-500 text-sm mt-2">נסה לנסח את החיפוש בצורה אחרת.</p>
                        </div>
                    )}

                    {!isLoading && results.length > 0 && (
                        <ul className="space-y-3">
                            {results.map((result, index) => (
                                <li key={`${result.type}-${result.id}-${index}`}>
                                    <button
                                        onClick={() => onResultClick(result)}
                                        className="w-full text-right flex items-start p-4 bg-gray-50 hover:bg-sky-100 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-sky-400"
                                    >
                                        <div className="flex-shrink-0 mr-4 pt-1">
                                            <ResultIcon type={result.type} />
                                        </div>
                                        <div>
                                            <p className="font-bold text-gray-800">{result.title}</p>
                                            <p className="text-sm text-gray-600">{result.snippet}</p>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
                 <div className="flex justify-end mt-6">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">
                        סגור
                    </button>
                </div>
            </div>
        </div>
    );
};

export default GlobalSearchModal;