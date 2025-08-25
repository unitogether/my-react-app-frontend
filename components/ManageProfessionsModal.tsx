import React, { useState } from 'react';
import { Professional } from '../types';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';

interface ManageProfessionsModalProps {
    isOpen: boolean;
    onClose: () => void;
    professions: string[];
    allProfessionals: Professional[];
    onDelete: (profession: string) => void;
    onAdd: (profession: string) => boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const ManageProfessionsModal: React.FC<ManageProfessionsModalProps> = ({ isOpen, onClose, professions, allProfessionals, onDelete, onAdd, showToast }) => {
    const [professionToDelete, setProfessionToDelete] = useState<string | null>(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [newProfessionName, setNewProfessionName] = useState('');

    if (!isOpen) return null;

    const handleAddClick = () => {
        if (onAdd(newProfessionName)) {
            setNewProfessionName('');
        }
    };

    const handleDeleteClick = (profession: string) => {
        const isUsed = allProfessionals.some(p => p.profession === profession);
        if (isUsed) {
            showToast(`לא ניתן למחוק את תחום ההתמחות "${profession}" מכיוון שהוא בשימוש.`, 'error');
        } else {
            setProfessionToDelete(profession);
            setIsConfirmOpen(true);
        }
    };

    const confirmDelete = () => {
        if (professionToDelete) {
            onDelete(professionToDelete);
        }
        setIsConfirmOpen(false);
        setProfessionToDelete(null);
    };

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg mx-4">
                    <h2 className="text-2xl font-bold mb-6">ניהול תחומי התמחות</h2>

                    <div className="mb-6 pb-4 border-b">
                        <label htmlFor="new-profession-type" className="block text-sm font-medium text-gray-700 mb-2">הוסף תחום חדש</label>
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                            <input
                                id="new-profession-type"
                                type="text"
                                value={newProfessionName}
                                onChange={(e) => setNewProfessionName(e.target.value)}
                                placeholder="שם התחום"
                                className="flex-grow p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                            />
                            <button
                                onClick={handleAddClick}
                                className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600 font-semibold"
                            >
                                הוסף
                            </button>
                        </div>
                    </div>

                    <div className="max-h-72 overflow-y-auto pr-2 space-y-3">
                        {professions.map(prof => (
                            <div key={prof} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                <span className="font-medium text-gray-800">{prof}</span>
                                <button
                                    onClick={() => handleDeleteClick(prof)}
                                    className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-100 transition-colors"
                                    title={`מחק תחום "${prof}"`}
                                >
                                    <TrashIcon className="h-5 w-5" />
                                </button>
                            </div>
                        ))}
                    </div>
                    <div className="flex justify-end mt-6">
                        <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">
                            סגור
                        </button>
                    </div>
                </div>
            </div>
            <ConfirmationModal
                isOpen={isConfirmOpen}
                onClose={() => setIsConfirmOpen(false)}
                onConfirm={confirmDelete}
                title="אישור מחיקת תחום התמחות"
                message={`האם אתה בטוח שברצונך למחוק את התחום "${professionToDelete}"? לא ניתן לשחזר פעולה זו.`}
                confirmButtonText="אישור מחיקה"
            />
        </>
    );
};

export default ManageProfessionsModal;