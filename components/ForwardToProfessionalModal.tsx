import React, { useState, useEffect } from 'react';
import { MaintenanceRequest, Professional } from '../types';
import { generateForwardMessage } from '../services/geminiService';

interface ForwardToProfessionalModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSend: (message: string) => void;
    request: MaintenanceRequest | null;
    professional: Professional | null;
    showToast: (message: string, type?: 'success' | 'error') => void;
}

const ForwardToProfessionalModal: React.FC<ForwardToProfessionalModalProps> = ({ isOpen, onClose, onSend, request, professional, showToast }) => {
    const [message, setMessage] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [aiPrompt, setAiPrompt] = useState('');

    useEffect(() => {
        const generateInitialMessage = async () => {
            if (request && professional) {
                setIsGenerating(true);
                try {
                    const generatedMessage = await generateForwardMessage(request, professional);
                    setMessage(generatedMessage);
                } catch (error) {
                    showToast('שגיאה ביצירת טיוטת ההודעה', 'error');
                } finally {
                    setIsGenerating(false);
                }
            }
        };

        if (isOpen) {
            generateInitialMessage();
        } else {
            // Reset state on close
            setMessage('');
            setAiPrompt('');
        }
    }, [isOpen, request, professional, showToast]);

    if (!isOpen || !request || !professional) return null;
    
    const handleGenerate = async () => {
        setIsGenerating(true);
        try {
            const generatedMessage = await generateForwardMessage(request, professional, aiPrompt);
            setMessage(generatedMessage);
        } catch (error) {
            showToast('שגיאה ביצירת הניסוח מחדש', 'error');
        } finally {
            setIsGenerating(false);
        }
    };
    
    const handleSend = () => {
        if (!message.trim()) {
            showToast('לא ניתן לשלוח הודעה ריקה', 'error');
            return;
        }
        onSend(message);
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-2xl mx-4">
                <h2 className="text-2xl font-bold mb-4">העברת קריאה לטיפול</h2>
                <p className="mb-6 text-gray-600">
                    ניסוח הודעה עבור <strong>{professional.name}</strong> בנוגע לתקלה #{request.id}: "{request.subject}"
                </p>
                
                <div className="mb-4">
                    <label htmlFor="message-content" className="block text-sm font-medium text-gray-700">תוכן ההודעה</label>
                    <textarea
                        id="message-content"
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        rows={8}
                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                        placeholder={isGenerating ? 'טוען טיוטה ראשונית...' : ''}
                    />
                </div>
                
                <div className="mb-6 p-4 border border-sky-200 rounded-lg bg-sky-50">
                    <label htmlFor="ai-prompt-forward" className="block text-sm font-medium text-gray-700 mb-2">
                        💡 בקש מהעוזר לנסח מחדש עם דגשים נוספים
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <input
                            id="ai-prompt-forward"
                            type="text"
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            placeholder="לדוגמא: 'דגש על דחיפות', 'ניסוח יותר רשמי'"
                            className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                        />
                         <button onClick={handleGenerate} disabled={isGenerating} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 disabled:bg-sky-300">
                             {isGenerating ? 'מעבד...' : 'צור ניסוח מחדש'}
                         </button>
                    </div>
                </div>

                <div className="flex justify-end space-x-4 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSend} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">שלח ועדכן סטטוס</button>
                </div>
            </div>
        </div>
    );
};

export default ForwardToProfessionalModal;