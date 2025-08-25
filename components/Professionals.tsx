import React, { useState, useEffect, useRef } from 'react';
import { Professional, Tenant, Role } from '../types';
import { STORAGE_KEYS, INITIAL_PROFESSION_TYPES } from '../mockData';
import { getFromStorage, saveToStorage } from '../services/storageService';
import { useSortableTable } from '../services/useSortableTable';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';
import SearchIcon from './icons/SearchIcon';
import BackButton from './BackButton';
import StarIcon from './icons/StarIcon';
import SortArrowsIcon from './icons/SortArrowsIcon';
import ManageProfessionsModal from './ManageProfessionsModal';
import TagIcon from './icons/TagIcon';
import PaperClipIcon from './icons/PaperClipIcon';
import ProfessionalModal from './ProfessionalModal';

interface ProfessionalsProps {
    showToast: (message: string, type?: 'success' | 'error') => void;
    onGoBack: () => void;
    canGoBack: boolean;
    currentUser: Tenant;
    professionals: Professional[];
    setProfessionals: (updater: Professional[] | ((prev: Professional[]) => Professional[])) => void;
    highlightedId?: number;
}

const Professionals: React.FC<ProfessionalsProps> = ({ showToast, onGoBack, canGoBack, currentUser, professionals, setProfessionals, highlightedId }) => {
    const [professionTypes, setProfessionTypes] = useState<string[]>(() => getFromStorage(STORAGE_KEYS.PROFESSION_TYPES, INITIAL_PROFESSION_TYPES));
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [professionalToEdit, setProfessionalToEdit] = useState<Professional | null>(null);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [professionalToDelete, setProfessionalToDelete] = useState<number | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [isManageProfessionsModalOpen, setIsManageProfessionsModalOpen] = useState(false);
    const tableRef = useRef<HTMLTableSectionElement>(null);

     useEffect(() => {
        if (highlightedId && tableRef.current) {
            const element = tableRef.current.querySelector(`[data-id='${highlightedId}']`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [highlightedId, professionals]);

    const filteredProfessionals = professionals.filter(prof => {
        const term = searchTerm.toLowerCase();
        if (!term) return true;
        return (
            prof.name.toLowerCase().includes(term) ||
            prof.profession.toLowerCase().includes(term) ||
            prof.phone.includes(term) ||
            prof.email.toLowerCase().includes(term)
        );
    });

    const { items: sortedProfessionals, requestSort, sortConfig } = useSortableTable(filteredProfessionals);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.PROFESSION_TYPES, professionTypes);
    }, [professionTypes]);

    const handleAddProfessionType = (newType: string): boolean => {
        const trimmedType = newType.trim();
        if (trimmedType && !professionTypes.find(t => t.toLowerCase() === trimmedType.toLowerCase())) {
            const updatedTypes = [...professionTypes, trimmedType];
            setProfessionTypes(updatedTypes);
            showToast(`תחום התמחות חדש "${trimmedType}" נוסף`);
            return true;
        } else {
            showToast('תחום ההתמחות כבר קיים או שהשם אינו תקין', 'error');
            return false;
        }
    };

    const handleDeleteProfessionType = (typeToDelete: string) => {
        setProfessionTypes(prev => prev.filter(t => t !== typeToDelete));
        showToast(`תחום ההתמחות "${typeToDelete}" נמחק בהצלחה.`);
    };

    const handleSaveProfessional = (professionalData: Professional) => {
        if (!professionalData.isDefault) {
            const currentProfInState = professionals.find(p => p.id === professionalData.id);
            const wasDefault = currentProfInState?.isDefault || false;
            
            if(wasDefault) {
                const othersInProfession = professionals.filter(p => 
                    p.profession === professionalData.profession && p.id !== professionalData.id
                );
                if (othersInProfession.length > 0 && !othersInProfession.some(p => p.isDefault)) {
                    showToast('לא ניתן לבטל ברירת מחדל. יש לבחור בעל מקצוע אחר כברירת מחדל תחילה.', 'error');
                    return;
                }
            }
        }
        
        setProfessionals(prevProfessionals => {
            let updatedList = [...prevProfessionals];
            
            if (professionalData.isDefault) {
                updatedList = updatedList.map(p => 
                    (p.profession === professionalData.profession) ? { ...p, isDefault: false } : p
                );
            }

            const isEditing = prevProfessionals.some(p => p.id === professionalData.id);
            if (isEditing) {
                updatedList = updatedList.map(p => p.id === professionalData.id ? professionalData : p);
            } else {
                updatedList.push(professionalData);
            }

            const professionGroups = updatedList.reduce<Record<string, Professional[]>>((acc, p) => {
                (acc[p.profession] = acc[p.profession] || []).push(p);
                return acc;
            }, {});

            for (const profession in professionGroups) {
                const group = professionGroups[profession];
                if (group.length > 0 && !group.some(p => p.isDefault)) {
                    const firstProfId = group[0].id;
                    const index = updatedList.findIndex(p => p.id === firstProfId);
                    if (index !== -1) {
                        updatedList[index] = { ...updatedList[index], isDefault: true };
                    }
                }
            }
            return updatedList;
        });

        showToast("פרטי בעל המקצוע נשמרו בהצלחה");
    };
    
    const openEditModal = (professional: Professional) => {
        setProfessionalToEdit(professional);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setProfessionalToEdit(null);
        setIsModalOpen(true);
    };

    const openDeleteConfirm = (id: number) => {
        setProfessionalToDelete(id);
        setIsConfirmDeleteOpen(true);
    };

    const handleDelete = () => {
        if (professionalToDelete !== null) {
            setProfessionals(prev => prev.filter(p => p.id !== professionalToDelete));
            setProfessionalToDelete(null);
            setIsConfirmDeleteOpen(false);
            showToast("בעל המקצוע נמחק מהמערכת");
        }
    };
    
    const canManage = currentUser.role === Role.Admin || currentUser.role === Role.Committee;

    return (
        <div className="container mx-auto">
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">ניהול בעלי מקצוע</h1>
                </div>
                <div className="flex items-center gap-2">
                    {canManage && (
                        <button
                            onClick={() => setIsManageProfessionsModalOpen(true)}
                            className="flex items-center px-4 py-2 bg-slate-500 text-white rounded-lg shadow hover:bg-slate-600 transition-colors"
                        >
                            <TagIcon className="h-5 w-5 mr-2" />
                            ניהול תחומי התמחות
                        </button>
                    )}
                    <button 
                        onClick={openAddModal}
                        className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                    >
                        <span className="text-xl mr-2">+</span>
                        הוסף בעל מקצוע
                    </button>
                </div>
            </div>

            <div className="mb-4 relative">
                 <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <SearchIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                    type="text"
                    placeholder="חיפוש לפי שם, תחום, טלפון או אימייל..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-3 pr-10 border border-gray-300 rounded-lg shadow-sm focus:ring-sky-500 focus:border-sky-500"
                />
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('name')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    שם
                                    <SortArrowsIcon isActive={sortConfig?.key === 'name'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('profession')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תחום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'profession'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('phone')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    טלפון
                                    <SortArrowsIcon isActive={sortConfig?.key === 'phone'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('email')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    אימייל
                                    <SortArrowsIcon isActive={sortConfig?.key === 'email'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                קבצים
                            </th>
                            <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('isDefault')} className="flex items-center hover:text-gray-900 w-full justify-center">
                                    ברירת מחדל
                                    <SortArrowsIcon isActive={sortConfig?.key === 'isDefault'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">פעולות</th>
                        </tr>
                    </thead>
                    <tbody ref={tableRef}>
                         {sortedProfessionals.length > 0 ? (
                            sortedProfessionals.map((prof) => {
                                const isHighlighted = prof.id === highlightedId;
                                return (
                                <tr key={prof.id} data-id={prof.id} className={`border-b border-gray-200 transition-colors duration-1000 ${isHighlighted ? 'bg-yellow-200' : 'hover:bg-gray-50'}`}>
                                    <td className="px-5 py-4 text-sm bg-transparent font-medium">{prof.name}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{prof.profession}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{prof.phone}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{prof.email}</td>
                                     <td className="px-5 py-4 text-sm bg-transparent text-center">
                                        {prof.files && prof.files.length > 0 && (
                                            <div className="flex items-center justify-center text-gray-600">
                                                <PaperClipIcon className="h-5 w-5 mr-1" />
                                                <span>{prof.files.length}</span>
                                            </div>
                                        )}
                                    </td>
                                    <td className="px-5 py-4 text-sm bg-transparent text-center">
                                        {prof.isDefault && (
                                            <StarIcon className="h-5 w-5 text-yellow-400 mx-auto" title="ברירת מחדל" />
                                        )}
                                    </td>
                                    <td className="px-5 py-4 text-sm bg-transparent">
                                        <div className="flex items-center space-x-3 rtl:space-x-reverse">
                                            <button onClick={() => openEditModal(prof)} className="text-gray-500 hover:text-sky-600" title="ערוך פרטים">
                                                <PencilIcon className="h-5 w-5" />
                                            </button>
                                            <button onClick={() => openDeleteConfirm(prof.id)} className="text-gray-500 hover:text-red-600" title="מחק">
                                                <TrashIcon className="h-5 w-5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )})
                         ) : (
                            <tr>
                                <td colSpan={7} className="text-center py-10 text-gray-500">
                                    {searchTerm ? `לא נמצאו תוצאות התואמות לחיפוש "${searchTerm}".` : 'אין בעלי מקצוע להצגה.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <ProfessionalModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveProfessional} 
                professionalToEdit={professionalToEdit}
                professionTypes={professionTypes}
                professionals={professionals}
                onAddProfessionType={handleAddProfessionType}
                showToast={showToast}
            />
            {canManage && (
                <ManageProfessionsModal
                    isOpen={isManageProfessionsModalOpen}
                    onClose={() => setIsManageProfessionsModalOpen(false)}
                    professions={professionTypes}
                    allProfessionals={professionals}
                    onDelete={handleDeleteProfessionType}
                    onAdd={handleAddProfessionType}
                    showToast={showToast}
                />
            )}
            <ConfirmationModal 
                isOpen={isConfirmDeleteOpen}
                onClose={() => setIsConfirmDeleteOpen(false)}
                onConfirm={handleDelete}
                title="אישור מחיקת בעל מקצוע"
                message="האם אתה בטוח שברצונך למחוק איש מקצוע זה? הפעולה תסיר את כל פרטיו מהמערכת."
                confirmButtonText="אישור מחיקה"
            />
        </div>
    );
};

export default Professionals;