import React, { useState } from 'react';
import { Payment } from '../types';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';

interface ManageIncomeCategoriesModalProps {
    isOpen: boolean;
    onClose: () => void;
    categories: string[];
    payments: Payment[];
    onDelete: (category: string) => void;
    onAdd: (category: string) => boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const ManageIncomeCategoriesModal: React.FC<ManageIncomeCategoriesModalProps> = ({ isOpen, onClose, categories, payments, onDelete, onAdd, showToast }) => {
    const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    if (!isOpen) return null;

    const handleAddClick = () => {
        if (onAdd(newCategoryName)) {
            setNewCategoryName('');
        }
    };

    const handleDeleteClick = (category: string) => {
        const isUsed = payments.some(payment => payment.category === category);
        if (isUsed) {
            showToast(`לא ניתן למחוק את הקטגוריה "${category}" מכיוון שהיא בשימוש.`, 'error');
        } else {
            setCategoryToDelete(category);
            setIsConfirmOpen(true);
        }
    };

    const confirmDelete = () => {
        if (categoryToDelete) {
            onDelete(categoryToDelete);
        }
        setIsConfirmOpen(false);
        setCategoryToDelete(null);
    };

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg mx-4">
                    <h2 className="text-2xl font-bold mb-6">ניהול קטגוריות הכנסה</h2>
                    
                    <div className="mb-6 pb-4 border-b">
                        <label htmlFor="new-income-category" className="block text-sm font-medium text-gray-700 mb-2">הוסף קטגוריה חדשה</label>
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                            <input
                                id="new-income-category"
                                type="text"
                                value={newCategoryName}
                                onChange={(e) => setNewCategoryName(e.target.value)}
                                placeholder="שם הקטגוריה"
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
                        {categories.map(category => (
                            <div key={category} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                <span className="font-medium text-gray-800">{category}</span>
                                <button
                                    onClick={() => handleDeleteClick(category)}
                                    className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-100 transition-colors"
                                    title={`מחק קטגוריה "${category}"`}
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
                title="אישור מחיקת קטגוריה"
                message={`האם אתה בטוח שברצונך למחוק את הקטגוריה "${categoryToDelete}"? לא ניתן לשחזר פעולה זו.`}
                confirmButtonText="אישור מחיקה"
            />
        </>
    );
};

export default ManageIncomeCategoriesModal;