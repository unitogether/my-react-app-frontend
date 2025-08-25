

import React, { useState, useEffect, useRef } from 'react';
import { Announcement, Tenant, Role } from '../types';
import { INITIAL_ANNOUNCEMENTS, STORAGE_KEYS } from '../mockData';
import { getFromStorage, saveToStorage } from '../services/storageService';
import { generateAnnouncement } from '../services/geminiService';
import MegaphoneIcon from './icons/MegaphoneIcon';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';
import BackButton from './BackButton';

interface AnnouncementsProps {
    showToast: (message: string, type?: 'success' | 'error') => void;
    currentUser: Tenant;
    onGoBack: () => void;
    canGoBack: boolean;
    highlightedId?: number;
}

const AnnouncementCard: React.FC<{ 
    announcement: Announcement; 
    onEdit: (announcement: Announcement) => void; 
    onDelete: (id: number) => void; 
    currentUser: Tenant;
    isHighlighted: boolean;
}> = ({ announcement, onEdit, onDelete, currentUser, isHighlighted }) => (
    <div 
        data-id={announcement.id}
        className={`bg-white p-6 rounded-xl shadow-md transition-all duration-1000 ${isHighlighted ? 'shadow-2xl ring-2 ring-yellow-400 bg-yellow-50' : 'hover:shadow-lg'} flex flex-col justify-between`}
    >
        <div>
            <div className="flex items-center mb-3">
                <div className="bg-sky-100 p-2 rounded-full mr-4">
                    <MegaphoneIcon className="h-6 w-6 text-sky-600"/>
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-800">{announcement.title}</h3>
                    <p className="text-sm text-gray-500">{announcement.date}</p>
                </div>
            </div>
            <p className="text-gray-700 whitespace-pre-wrap">{announcement.content}</p>
        </div>
        {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) && (
            <div className="mt-4 pt-4 border-t border-gray-200 flex justify-end space-x-2">
                <button onClick={() => onEdit(announcement)} title="ערוך" className="p-2 text-gray-500 hover:text-sky-600 rounded-full hover:bg-sky-100 transition-colors">
                    <PencilIcon className="h-5 w-5" />
                </button>
                <button onClick={() => onDelete(announcement.id)} title="מחק" className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-100 transition-colors">
                    <TrashIcon className="h-5 w-5" />
                </button>
            </div>
        )}
    </div>
);

const AnnouncementModal: React.FC<{ 
    isOpen: boolean;
    onClose: () => void; 
    onSave: (announcement: Announcement) => void; 
    announcementToEdit?: Announcement | null;
    showToast: (message: string, type?: 'success' | 'error') => void;
}> = ({ isOpen, onClose, onSave, announcementToEdit, showToast }) => {
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [aiPrompt, setAiPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    useEffect(() => {
        if (announcementToEdit) {
            setTitle(announcementToEdit.title);
            setContent(announcementToEdit.content);
        } else {
            setTitle('');
            setContent('');
        }
        setAiPrompt('');
    }, [announcementToEdit, isOpen]);

    if (!isOpen) return null;

    const handleSave = () => {
        if (!title.trim() || !content.trim()) {
            showToast('נא למלא כותרת ותוכן.', 'error');
            return;
        }
        onSave({
            id: announcementToEdit?.id || Date.now(),
            title,
            content,
            date: announcementToEdit?.date || new Date().toLocaleDateString('he-IL'),
        });
        onClose();
    };
    
    const handleGenerate = async () => {
        if (!aiPrompt) return;
        setIsGenerating(true);
        try {
            const generatedResponse = await generateAnnouncement(aiPrompt);
            
            const lines = generatedResponse.split('\n');
            const titleLine = lines.find(line => line.startsWith('כותרת:'));
            const contentIndex = generatedResponse.indexOf('תוכן:');

            if (titleLine && contentIndex !== -1) {
                const generatedTitle = titleLine.substring('כותרת:'.length).trim();
                const generatedContent = generatedResponse.substring(contentIndex + 'תוכן:'.length).trim();
                
                setTitle(generatedTitle);
                setContent(generatedContent);
            } else {
                // Fallback if the format is not as expected
                setContent(generatedResponse);
                setTitle(''); // Clear title as we couldn't parse it
            }
        } catch (error) {
            console.error(error);
            setContent("שגיאה ביצירת התוכן.");
            setTitle("");
        } finally {
            setIsGenerating(false);
        }
    };


    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-2xl mx-4">
                <h2 className="text-2xl font-bold mb-6">{announcementToEdit ? 'עריכת הודעה' : 'הודעה חדשה'}</h2>
                
                <div className="mb-4 p-4 border border-sky-200 rounded-lg bg-sky-50">
                    <label htmlFor="ai-prompt" className="block text-sm font-medium text-gray-700 mb-2">
                        💡 רוצה עזרה בכתיבה? (עוזר AI)
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <input
                            id="ai-prompt"
                            type="text"
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            placeholder="לדוגמא: 'נזילה בלובי, אינסטלטור יגיע ב-16:00'"
                            className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                        />
                         <button onClick={handleGenerate} disabled={isGenerating} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 disabled:bg-sky-300">
                             {isGenerating ? 'יוצר...' : 'צור ניסוח'}
                         </button>
                    </div>
                </div>

                <div className="mb-4">
                    <label htmlFor="title" className="block text-sm font-medium text-gray-700">כותרת <span className="text-red-500">*</span></label>
                    <input
                        id="title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                    />
                </div>
                <div className="mb-6">
                    <label htmlFor="content" className="block text-sm font-medium text-gray-700">תוכן <span className="text-red-500">*</span></label>
                    <textarea
                        id="content"
                        value={content}
                        onChange={(e) => setContent(e.target.value)}
                        rows={6}
                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                    />
                </div>
                <div className="flex justify-end space-x-4 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">{announcementToEdit ? 'שמור שינויים' : 'הוסף הודעה'}</button>
                </div>
            </div>
        </div>
    );
};

const Announcements: React.FC<AnnouncementsProps> = ({ showToast, currentUser, onGoBack, canGoBack, highlightedId }) => {
    const [announcements, setAnnouncements] = useState<Announcement[]>(() => getFromStorage(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS));
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [announcementToEdit, setAnnouncementToEdit] = useState<Announcement | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [announcementToDelete, setAnnouncementToDelete] = useState<number | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        if (highlightedId && containerRef.current) {
            const element = containerRef.current.querySelector(`[data-id='${highlightedId}']`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [highlightedId, announcements]);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.ANNOUNCEMENTS, announcements);
    }, [announcements]);
    
    const handleSaveAnnouncement = (announcement: Announcement) => {
        const isEditing = announcements.some(a => a.id === announcement.id);
        if (isEditing) {
            setAnnouncements(announcements.map(a => a.id === announcement.id ? announcement : a));
        } else {
            setAnnouncements([announcement, ...announcements]);
        }
        showToast('ההודעה נשמרה בהצלחה');
    };

    const openEditModal = (announcement: Announcement) => {
        setAnnouncementToEdit(announcement);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setAnnouncementToEdit(null);
        setIsModalOpen(true);
    };

    const openDeleteConfirm = (id: number) => {
        setAnnouncementToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleDelete = () => {
        if (announcementToDelete !== null) {
            setAnnouncements(announcements.filter(a => a.id !== announcementToDelete));
            setAnnouncementToDelete(null);
            setIsConfirmModalOpen(false);
            showToast('ההודעה נמחקה');
        }
    };

    return (
        <div className="container mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">הודעות לדיירים</h1>
                </div>
                {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) && (
                    <button 
                        onClick={openAddModal}
                        className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                    >
                        <span className="text-xl mr-2">+</span>
                        הודעה חדשה
                    </button>
                )}
            </div>
            
            <div ref={containerRef} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {announcements.map(ann => (
                    <AnnouncementCard 
                        key={ann.id} 
                        announcement={ann} 
                        onEdit={openEditModal} 
                        onDelete={openDeleteConfirm} 
                        currentUser={currentUser}
                        isHighlighted={ann.id === highlightedId}
                    />
                ))}
            </div>

            <AnnouncementModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveAnnouncement}
                announcementToEdit={announcementToEdit}
                showToast={showToast}
            />
            <ConfirmationModal 
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleDelete}
                title="אישור מחיקת הודעה"
                message="האם אתה בטוח שברצונך למחוק הודעה זו? לא ניתן לשחזר פעולה זו."
                confirmButtonText="אישור מחיקה"
            />
        </div>
    );
};

export default Announcements;