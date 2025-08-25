import React, { useState } from 'react';
import { MaintenanceRequest } from '../types';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';

interface ManageMaintenanceRequestTypesModalProps {
    isOpen: boolean;
    onClose: () => void;
    types: string[];
    requests: MaintenanceRequest[];
    onDelete: (type: string) => void;
    onAdd: (type: string) => boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const ManageMaintenanceRequestTypesModal: React.FC<ManageMaintenanceRequestTypesModalProps> = ({ isOpen, onClose, types, requests, onDelete, onAdd, showToast }) => {
    const [typeToDelete, setTypeToDelete] = useState<string | null>(null);
    const [isConfirmOpen, setIsConfirmOpen] = useState(false);
    const [newTypeName, setNewTypeName] = useState('');

    if (!isOpen) return null;

    const handleAddClick = () => {
        if (onAdd(newTypeName)) {
            setNewTypeName('');
        }
    };

    const handleDeleteClick = (type: string) => {
        const isUsed = requests.some(request => request.requestType === type);
        if (isUsed) {
            showToast(`לא ניתן למחוק את סוג הקריאה "${type}" מכיוון שהוא בשימוש.`, 'error');
        } else {
            setTypeToDelete(type);
            setIsConfirmOpen(true);
        }
    };

    const confirmDelete = () => {
        if (typeToDelete) {
            onDelete(typeToDelete);
        }
        setIsConfirmOpen(false);
        setTypeToDelete(null);
    };

    return (
        <>
            <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
                <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg mx-4">
                    <h2 className="text-2xl font-bold mb-6">ניהול סוגי קריאות שירות</h2>

                    <div className="mb-6 pb-4 border-b">
                        <label htmlFor="new-request-type" className="block text-sm font-medium text-gray-700 mb-2">הוסף סוג חדש</label>
                        <div className="flex items-center space-x-2 rtl:space-x-reverse">
                            <input
                                id="new-request-type"
                                type="text"
                                value={newTypeName}
                                onChange={(e) => setNewTypeName(e.target.value)}
                                placeholder="שם הסוג"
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
                        {types.map(type => (
                            <div key={type} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                                <span className="font-medium text-gray-800">{type}</span>
                                <button
                                    onClick={() => handleDeleteClick(type)}
                                    className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-100 transition-colors"
                                    title={`מחק סוג "${type}"`}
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
                title="אישור מחיקת סוג קריאה"
                message={`האם אתה בטוח שברצונך למחוק את הסוג "${typeToDelete}"? לא ניתן לשחזר פעולה זו.`}
                confirmButtonText="אישור מחיקה"
            />
        </>
    );
};

export default ManageMaintenanceRequestTypesModal;
