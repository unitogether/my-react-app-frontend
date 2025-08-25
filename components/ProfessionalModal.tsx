import React, { useState, useEffect, useRef } from 'react';
import { Professional, ProfessionalFile } from '../types';
import PaperClipIcon from './icons/PaperClipIcon';
import TrashIcon from './icons/TrashIcon';

interface ProfessionalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (professional: Professional) => void;
    professionalToEdit?: Partial<Professional> | null;
    professionTypes: string[];
    onAddProfessionType: (newType: string) => boolean;
    professionals: Professional[];
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const ProfessionalModal: React.FC<ProfessionalModalProps> = ({ isOpen, onClose, onSave, professionalToEdit, professionTypes, onAddProfessionType, professionals, showToast }) => {
    const [name, setName] = useState('');
    const [profession, setProfession] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [notes, setNotes] = useState('');
    const [isDefault, setIsDefault] = useState(false);
    const [isAddingProfession, setIsAddingProfession] = useState(false);
    const [newProfessionName, setNewProfessionName] = useState('');
    const [files, setFiles] = useState<ProfessionalFile[]>([]);
    
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (isOpen) {
            if (professionalToEdit) {
                setName(professionalToEdit.name || '');
                setProfession(professionalToEdit.profession || '');
                setPhone(professionalToEdit.phone || '');
                setEmail(professionalToEdit.email || '');
                setNotes(professionalToEdit.notes || '');
                setIsDefault(professionalToEdit.isDefault || false);
                setFiles(professionalToEdit.files || []);
            } else {
                setName('');
                setProfession('');
                setPhone('');
                setEmail('');
                setNotes('');
                setIsDefault(false);
                setFiles([]);
            }
        }
    }, [isOpen, professionalToEdit]);

    useEffect(() => {
        if (isOpen && !professionalToEdit?.id) {
            const isProfessionNewOrEmpty = !!profession && !professionals.some(p => p.profession === profession);
            setIsDefault(isProfessionNewOrEmpty);
        }
    }, [profession, isOpen, professionalToEdit, professionals]);


    if (!isOpen) return null;

    const handleSave = () => {
        if (!name.trim() || !profession || !phone.trim()) {
            showToast('נא למלא שם, תחום התמחות וטלפון.', 'error');
            return;
        }
        onSave({
            id: professionalToEdit?.id || Date.now(),
            name,
            profession,
            phone,
            email,
            notes,
            isDefault,
            files,
        });
        onClose();
    };
    
    const handleAddNewProfession = () => {
        if (onAddProfessionType(newProfessionName)) {
            setProfession(newProfessionName);
            setIsAddingProfession(false);
            setNewProfessionName('');
        }
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = event.target.files;
        if (!selectedFiles) return;

        const filePromises = Array.from(selectedFiles).map(file => {
            return new Promise<ProfessionalFile>((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    resolve({
                        name: file.name,
                        type: file.type,
                        dataUrl: reader.result as string,
                    });
                };
                reader.onerror = reject;
                reader.readAsDataURL(file);
            });
        });

        Promise.all(filePromises)
            .then(newFiles => {
                setFiles(prevFiles => [...prevFiles, ...newFiles]);
            })
            .catch(error => {
                console.error("Error reading files:", error);
                showToast('שגיאה בקריאת הקבצים', 'error');
            });
        
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleDeleteFile = (fileName: string) => {
        setFiles(prevFiles => prevFiles.filter(f => f.name !== fileName));
    };


    const ADD_PROFESSION_VALUE = 'add_new_profession';

    const renderProfessionSelector = () => {
        if (isAddingProfession) {
            return (
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <input
                        type="text"
                        value={newProfessionName}
                        onChange={(e) => setNewProfessionName(e.target.value)}
                        placeholder="שם תחום חדש"
                        className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                    />
                    <button type="button" onClick={handleAddNewProfession} className="px-3 py-2 bg-sky-500 text-white rounded-md text-sm">הוסף</button>
                    <button type="button" onClick={() => setIsAddingProfession(false)} className="px-3 py-2 bg-gray-200 rounded-md text-sm">בטל</button>
                </div>
            );
        }

        return (
            <select
                id="profession"
                value={profession}
                onChange={(e) => {
                    if (e.target.value === ADD_PROFESSION_VALUE) {
                        setIsAddingProfession(true);
                    } else {
                        setProfession(e.target.value);
                    }
                }}
                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
            >
                <option value="" disabled>בחר תחום התמחות...</option>
                {professionTypes.map(prof => <option key={prof} value={prof}>{prof}</option>)}
                <option value={ADD_PROFESSION_VALUE} className="font-bold text-sky-600">
                    ＋ הוסף תחום חדש...
                </option>
            </select>
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-lg mx-4 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold mb-6">{professionalToEdit?.id ? 'עריכת בעל מקצוע' : 'הוספת בעל מקצוע חדש'}</h2>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">שם <span className="text-red-500">*</span></label>
                        <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="profession" className="block text-sm font-medium text-gray-700">תחום התמחות <span className="text-red-500">*</span></label>
                        {renderProfessionSelector()}
                    </div>
                     <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700">טלפון <span className="text-red-500">*</span></label>
                        <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">אימייל</label>
                        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">הערות</label>
                        <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-gray-700">קבצים מצורפים</label>
                        <div className="mt-2 space-y-2">
                            {files.map((file, index) => (
                                file && file.name && file.dataUrl && (
                                <div key={index} className="flex items-center justify-between bg-gray-100 p-2 rounded-md">
                                    <a href={file.dataUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline truncate mr-2" title={file.name}>
                                        {file.name}
                                    </a>
                                    <button type="button" onClick={() => handleDeleteFile(file.name)} className="p-1 text-red-500 hover:text-red-700 rounded-full hover:bg-red-100">
                                        <TrashIcon className="h-5 w-5" />
                                    </button>
                                </div>
                                )))}
                        </div>
                        <input
                            type="file"
                            multiple
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,text/plain"
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="mt-2 w-full flex items-center justify-center px-4 py-2 border border-dashed border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            <PaperClipIcon className="h-5 w-5 mr-2" />
                            הוסף קבצים
                        </button>
                    </div>

                    <div className="flex items-center pt-2">
                        <input
                            id="isDefault"
                            type="checkbox"
                            checked={isDefault}
                            onChange={(e) => setIsDefault(e.target.checked)}
                            className="h-4 w-4 text-sky-600 border-gray-300 rounded focus:ring-sky-500"
                        />
                        <label htmlFor="isDefault" className="mr-2 block text-sm font-medium text-gray-700">
                            קבע כברירת מחדל לתחום זה
                        </label>
                    </div>
                </div>
                <div className="flex justify-end space-x-4 mt-6 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">{professionalToEdit?.id ? 'שמור שינויים' : 'הוסף'}</button>
                </div>
            </div>
        </div>
    );
};

export default ProfessionalModal;