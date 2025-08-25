

import React, { useState, useEffect, useRef } from 'react';
import { MaintenanceRequest, RequestStatus, Tenant, Role, Professional, View, PermissionsConfig } from '../types';
import { INITIAL_MAINTENANCE_REQUESTS, STORAGE_KEYS, INITIAL_PROFESSIONALS, INITIAL_MAINTENANCE_REQUEST_TYPES } from '../mockData';
import { getFromStorage, saveToStorage } from '../services/storageService';
import { generateMaintenanceRequest } from '../services/geminiService';
import { useSortableTable } from '../services/useSortableTable';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';
import BackButton from './BackButton';
import SortArrowsIcon from './icons/SortArrowsIcon';
import ManageMaintenanceRequestTypesModal from './ManageMaintenanceRequestTypesModal';
import TagIcon from './icons/TagIcon';
import ForwardToProfessionalModal from './ForwardToProfessionalModal';

interface MaintenanceProps {
    showToast: (message: string, type?: 'success' | 'error') => void;
    currentUser: Tenant;
    onGoBack: () => void;
    canGoBack: boolean;
    permissions: PermissionsConfig;
    highlightedId?: number;
}

const getStatusColor = (status: RequestStatus) => {
    switch (status) {
        case RequestStatus.New:
            return 'bg-red-100 text-red-800';
        case RequestStatus.InProgress:
            return 'bg-yellow-100 text-yellow-800';
        case RequestStatus.Forwarded:
            return 'bg-blue-100 text-blue-800';
        case RequestStatus.Resolved:
            return 'bg-green-100 text-green-800';
        default:
            return 'bg-gray-100 text-gray-800';
    }
};

const MaintenanceModal: React.FC<{ 
    isOpen: boolean;
    onClose: () => void; 
    onSave: (request: MaintenanceRequest) => void;
    requestToEdit: MaintenanceRequest | null;
    currentUser: Tenant;
    showToast: (message: string, type?: 'success' | 'error') => void;
    availableProfessions: string[];
    availableRequestTypes: string[];
}> = ({ isOpen, onClose, onSave, requestToEdit, currentUser, showToast, availableProfessions, availableRequestTypes }) => {
    const [apartment, setApartment] = useState('');
    const [subject, setSubject] = useState('');
    const [details, setDetails] = useState('');
    const [requestType, setRequestType] = useState('');
    const [field, setField] = useState('');
    const [location, setLocation] = useState('');
    const [aiPrompt, setAiPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    const resetForm = () => {
        setSubject('');
        setDetails('');
        setRequestType(availableRequestTypes[0] || '');
        setField('');
        setLocation('');
        setAiPrompt('');
        if (currentUser.role !== Role.Tenant) {
            setApartment('');
        }
    };

    useEffect(() => {
        if (isOpen) {
            if (requestToEdit) {
                setApartment(String(requestToEdit.apartment));
                setSubject(requestToEdit.subject);
                setDetails(requestToEdit.details);
                setRequestType(requestToEdit.requestType);
                setField(requestToEdit.field);
                setLocation(requestToEdit.location);
            } else {
                 if (currentUser.role === Role.Tenant) {
                    setApartment(String(currentUser.apartment));
                }
                resetForm();
            }
        }
    }, [requestToEdit, isOpen, currentUser, availableRequestTypes]);

    if (!isOpen) return null;

    const handleSave = () => {
        const isTenantNewRequest = currentUser.role === Role.Tenant && !requestToEdit;
        const requiredFieldsFilled = apartment && subject && details && requestType && field && location;

        if (!requiredFieldsFilled) {
            if (isTenantNewRequest) {
                showToast('נא להשתמש בעוזר ה-AI כדי לנסח את התקלה.', 'error');
            } else {
                showToast('נא למלא את כל שדות החובה.', 'error');
            }
            return;
        }

        onSave({
            id: requestToEdit?.id || Date.now(),
            apartment: parseInt(apartment),
            subject,
            details,
            requestType,
            field,
            location,
            status: requestToEdit?.status || RequestStatus.New,
            date: requestToEdit?.date || new Date().toLocaleDateString('he-IL'),
            assignedTo: requestToEdit?.assignedTo,
        });
        onClose();
    };
    
    const handleGenerate = async () => {
        if (!aiPrompt) return;
        setIsGenerating(true);
        try {
            const generatedContent = await generateMaintenanceRequest(aiPrompt, availableProfessions, availableRequestTypes);
            const parsedData: { [key: string]: string } = {};
            generatedContent.split('\n').forEach(line => {
                const parts = line.split(':');
                if (parts.length >= 2) {
                    const key = parts[0].trim();
                    const value = parts.slice(1).join(':').trim();
                    parsedData[key] = value;
                }
            });

            if (parsedData['נושא'] && parsedData['תיאור'] && parsedData['תחום'] && parsedData['מיקום'] && parsedData['סוג']) {
                setSubject(parsedData['נושא']);
                setField(parsedData['תחום']);
                setLocation(parsedData['מיקום']);
                setRequestType(parsedData['סוג']);

                const today = new Date().toLocaleDateString('he-IL');
                const detailedDescription = `נושא: ${parsedData['נושא']}\n\nתיאור: ${parsedData['תיאור']}\n\nתחום: ${parsedData['תחום']}\nמיקום: ${parsedData['מיקום']}\nתאריך: ${today}`;
                
                setDetails(detailedDescription);

                showToast("הניסוח נוצר ומילא את השדות אוטומטית");
            } else {
                setDetails(generatedContent);
                showToast("הניסוח נוצר, אך נדרש למלא את השדות ידנית", 'success');
            }
        } catch (error) {
            console.error(error);
            setDetails("שגיאה ביצירת תיאור התקלה.");
            showToast("שגיאה ביצירת תיאור התקלה", 'error');
        } finally {
            setIsGenerating(false);
        }
    };

    const isTenantNewRequest = currentUser.role === Role.Tenant && !requestToEdit;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-2xl mx-4">
                <h2 className="text-2xl font-bold mb-6">{requestToEdit ? "עריכת קריאת שירות" : "פתיחת קריאת שירות"}</h2>
                
                 <div className="mb-4 p-4 border border-sky-200 rounded-lg bg-sky-50">
                    <label htmlFor="ai-prompt" className="block text-sm font-medium text-gray-700 mb-2">
                        💡 רוצה עזרה בניסוח התקלה? (עוזר AI)
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <input
                            id="ai-prompt"
                            type="text"
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            placeholder="לדוגמא: 'נזילה מהתקרה באמבטיה'"
                            className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                        />
                         <button onClick={handleGenerate} disabled={isGenerating} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 disabled:bg-sky-300">
                             {isGenerating ? 'יוצר...' : 'צור ניסוח'}
                         </button>
                    </div>
                </div>

                <div className="space-y-4">
                     {isTenantNewRequest ? (
                        <>
                            <div>
                                <label htmlFor="details" className="block text-sm font-medium text-gray-700">תיאור מפורט</label>
                                <textarea id="details" value={details} rows={8} readOnly 
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm bg-gray-100 cursor-not-allowed" />
                            </div>
                        </>
                     ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                     <label htmlFor="apartment" className="block text-sm font-medium text-gray-700">מספר דירה <span className="text-red-500">*</span></label>
                                     <input id="apartment" type="number" value={apartment} onChange={(e) => setApartment(e.target.value)} disabled={currentUser.role === Role.Tenant} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 disabled:bg-gray-100" />
                                </div>
                                 <div>
                                    <label htmlFor="subject" className="block text-sm font-medium text-gray-700">נושא <span className="text-red-500">*</span></label>
                                    <input id="subject" type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="details" className="block text-sm font-medium text-gray-700">תיאור מפורט <span className="text-red-500">*</span></label>
                                <textarea id="details" value={details} onChange={(e) => setDetails(e.target.value)} rows={8} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                <div>
                                     <label htmlFor="requestType" className="block text-sm font-medium text-gray-700">סוג <span className="text-red-500">*</span></label>
                                     <select id="requestType" value={requestType} onChange={(e) => setRequestType(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 bg-white">
                                        {availableRequestTypes.map(type => <option key={type} value={type}>{type}</option>)}
                                    </select>
                                </div>
                                <div>
                                     <label htmlFor="field" className="block text-sm font-medium text-gray-700">תחום מקצועי <span className="text-red-500">*</span></label>
                                     <select id="field" value={field} onChange={(e) => setField(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 bg-white">
                                        <option value="" disabled>בחר תחום...</option>
                                        {availableProfessions.map(prof => <option key={prof} value={prof}>{prof}</option>)}
                                    </select>
                                </div>
                                <div>
                                     <label htmlFor="location" className="block text-sm font-medium text-gray-700">מיקום <span className="text-red-500">*</span></label>
                                     <input id="location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                                </div>
                            </div>
                        </>
                     )}
                </div>


                <div className="flex justify-end space-x-4 rtl:space-x-reverse mt-6">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">{requestToEdit ? "שמור שינויים" : "פתח קריאה"}</button>
                </div>
            </div>
        </div>
    );
};

const Maintenance: React.FC<MaintenanceProps> = ({ showToast, currentUser, onGoBack, canGoBack, permissions, highlightedId }) => {
    const [requests, setRequests] = useState<MaintenanceRequest[]>(() => getFromStorage(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE_REQUESTS));
    const [professionals] = useState<Professional[]>(() => getFromStorage(STORAGE_KEYS.PROFESSIONALS, INITIAL_PROFESSIONALS));
    const [requestTypes, setRequestTypes] = useState<string[]>(() => getFromStorage(STORAGE_KEYS.MAINTENANCE_REQUEST_TYPES, INITIAL_MAINTENANCE_REQUEST_TYPES));
    
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [requestToEdit, setRequestToEdit] = useState<MaintenanceRequest | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [requestToDelete, setRequestToDelete] = useState<number | null>(null);
    const [isManageTypesModalOpen, setIsManageTypesModalOpen] = useState(false);
    const [requestToForward, setRequestToForward] = useState<MaintenanceRequest | null>(null);
    const tableRef = useRef<HTMLTableSectionElement>(null);
    
    const displayedRequests = (currentUser.role === Role.Tenant)
        ? requests.filter(r => r.apartment === currentUser.apartment)
        : requests;

    const { items: sortedRequests, requestSort, sortConfig } = useSortableTable(displayedRequests, { key: 'date', direction: 'descending' });
    const availableProfessions = [...new Set(professionals.map(p => p.profession))];

     useEffect(() => {
        if (highlightedId && tableRef.current) {
            const element = tableRef.current.querySelector(`[data-id='${highlightedId}']`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [highlightedId, sortedRequests]);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.MAINTENANCE, requests);
    }, [requests]);
    
    useEffect(() => {
        saveToStorage(STORAGE_KEYS.MAINTENANCE_REQUEST_TYPES, requestTypes);
    }, [requestTypes]);

    const handleSaveRequest = (request: MaintenanceRequest) => {
        const isEditing = requests.some(r => r.id === request.id);
        if (isEditing) {
            setRequests(requests.map(r => (r.id === request.id ? request : r)));
            showToast("קריאת השירות עודכנה בהצלחה");
        } else {
            // New request: check for a default professional for the specified field
            const defaultProfessional = professionals.find(
                p => p.profession.toLowerCase() === request.field.toLowerCase() && p.isDefault
            );

            if (defaultProfessional) {
                request.assignedTo = defaultProfessional.id;
                request.status = RequestStatus.InProgress;
                showToast(`הקריאה שויכה אוטומטית ל'${defaultProfessional.name}'`);
            } else {
                showToast("קריאת שירות חדשה נפתחה בהצלחה");
            }
            
            setRequests([request, ...requests]);
        }
    };
    
    const handleAddRequestType = (newType: string): boolean => {
        const trimmedType = newType.trim();
        if (trimmedType && !requestTypes.find(t => t.toLowerCase() === trimmedType.toLowerCase())) {
            const updatedTypes = [...requestTypes, trimmedType];
            setRequestTypes(updatedTypes);
            showToast(`סוג קריאה חדש "${trimmedType}" נוסף`);
            return true;
        } else {
            showToast('סוג הקריאה כבר קיים או שהשם אינו תקין', 'error');
            return false;
        }
    };

    const handleDeleteRequestType = (typeToDelete: string) => {
        setRequestTypes(prev => prev.filter(t => t !== typeToDelete));
        showToast(`סוג הקריאה "${typeToDelete}" נמחק בהצלחה.`);
    };

    const handleStatusChange = (id: number, status: RequestStatus) => {
        if (status === RequestStatus.Forwarded) {
            const req = requests.find(r => r.id === id);
            if (req && req.assignedTo) {
                setRequestToForward(req);
            } else {
                showToast('יש לשייך בעל מקצוע לפני העברה לטיפול.', 'error');
            }
        } else {
            setRequests(requests.map(req => req.id === id ? { ...req, status } : req));
            showToast("סטטוס הקריאה עודכן");
        }
    };

    const handleSendForwardMessage = (message: string) => {
        if (requestToForward) {
            setRequests(requests.map(req => 
                req.id === requestToForward.id 
                    ? { ...req, status: RequestStatus.InProgress } 
                    : req
            ));
            // In a real app, you would send the message here.
            console.log("Sending message to professional:", message);
            showToast(`הודעה נשלחה והסטטוס עודכן ל'בטיפול'`);
        }
        setRequestToForward(null);
    };
    
     const handleAssignmentChange = (requestId: number, professionalIdStr: string) => {
        const profId = professionalIdStr ? parseInt(professionalIdStr, 10) : undefined;
        setRequests(currentRequests =>
            currentRequests.map(req => {
                if (req.id === requestId) {
                    const updatedReq: MaintenanceRequest = { ...req, assignedTo: profId };
                    if (profId && req.status === RequestStatus.New) {
                        updatedReq.status = RequestStatus.InProgress;
                        showToast("הקריאה שויכה והועברה לטיפול");
                    } else if (profId) {
                        showToast("הקריאה שויכה בהצלחה");
                    } else {
                         showToast("שיוך הקריאה בוטל");
                    }
                    return updatedReq;
                }
                return req;
            })
        );
    };

    const openAddModal = () => {
        setRequestToEdit(null);
        setIsModalOpen(true);
    };

    const openEditModal = (request: MaintenanceRequest) => {
        setRequestToEdit(request);
        setIsModalOpen(true);
    };

    const openDeleteConfirm = (id: number) => {
        setRequestToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleDelete = () => {
        if (requestToDelete !== null) {
            setRequests(requests.filter(r => r.id !== requestToDelete));
            setRequestToDelete(null);
            setIsConfirmModalOpen(false);
            showToast("קריאת השירות נמחקקה");
        }
    };
    
    const canManageTypes = currentUser.role === Role.Admin || currentUser.role === Role.Committee;


    return (
        <div className="container mx-auto">
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">ניהול תקלות</h1>
                </div>
                <div className="flex items-center gap-2">
                    {canManageTypes && (
                        <button
                            onClick={() => setIsManageTypesModalOpen(true)}
                            className="flex items-center px-4 py-2 bg-slate-500 text-white rounded-lg shadow hover:bg-slate-600 transition-colors"
                        >
                            <TagIcon className="h-5 w-5 mr-2" />
                            ניהול סוגי קריאות
                        </button>
                    )}
                     <button 
                        onClick={openAddModal}
                        className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                    >
                        <span className="text-xl mr-2">+</span>
                        פתח קריאה חדשה
                    </button>
                </div>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-x-auto">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('apartment')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    דירה
                                    <SortArrowsIcon isActive={sortConfig?.key === 'apartment'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('subject')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    נושא
                                    <SortArrowsIcon isActive={sortConfig?.key === 'subject'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('field')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תחום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'field'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                 <button onClick={() => requestSort('location')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    מיקום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'location'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('date')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תאריך
                                    <SortArrowsIcon isActive={sortConfig?.key === 'date'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('status')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סטטוס
                                    <SortArrowsIcon isActive={sortConfig?.key === 'status'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) &&
                                <>
                                <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">שייך ל-</th>
                                <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">פעולות</th>
                                </>
                            }
                        </tr>
                    </thead>
                    <tbody ref={tableRef}>
                        {sortedRequests.map((req) => {
                            const relevantProfessionals = professionals.filter(
                                p => p.profession.toLowerCase() === req.field.toLowerCase()
                            );
                            const isHighlighted = req.id === highlightedId;
                            
                            return (
                                <tr key={req.id} data-id={req.id} className={`border-b border-gray-200 transition-colors duration-1000 ${isHighlighted ? 'bg-yellow-200' : 'hover:bg-gray-50'}`}>
                                    <td className="px-5 py-4 text-sm bg-transparent">{req.apartment}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent font-medium max-w-xs truncate" title={req.subject}>{req.subject}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{req.field}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{req.location}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{req.date}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">
                                        {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) ? (
                                            <select
                                                value={req.status}
                                                onChange={(e) => handleStatusChange(req.id, e.target.value as RequestStatus)}
                                                className="w-32 bg-white border border-gray-300 rounded-md shadow-sm py-1 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                aria-label={`עדכון סטטוס עבור קריאה ${req.id}`}
                                            >
                                                {Object.values(RequestStatus).map(status => (
                                                    <option key={status} value={status}>{status}</option>
                                                ))}
                                            </select>
                                        ) : (
                                            <span className={`relative inline-block px-3 py-1 font-semibold leading-tight rounded-full ${getStatusColor(req.status)}`}>
                                                {req.status}
                                            </span>
                                        )}
                                    </td>
                                    {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) &&
                                        <>
                                            <td className="px-5 py-4 text-sm bg-transparent">
                                                <select
                                                    value={req.assignedTo || ''}
                                                    onChange={(e) => handleAssignmentChange(req.id, e.target.value)}
                                                    className="w-40 bg-white border border-gray-300 rounded-md shadow-sm py-1 px-2 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                                                    aria-label={`שייך קריאה ${req.id}`}
                                                    disabled={req.status === RequestStatus.Resolved || relevantProfessionals.length === 0}
                                                >
                                                    <option value="">- ללא שיבוץ -</option>
                                                    {relevantProfessionals.map(prof => (
                                                        <option key={prof.id} value={prof.id}>
                                                            {prof.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </td>
                                            <td className="px-5 py-4 text-sm bg-transparent">
                                                <div className="flex items-center justify-center space-x-2 rtl:space-x-reverse">
                                                    <button onClick={() => openEditModal(req)} className="p-2 text-gray-500 hover:text-sky-600 rounded-full hover:bg-sky-100 transition-colors" title="ערוך">
                                                        <PencilIcon className="h-5 w-5" />
                                                    </button>
                                                    <button onClick={() => openDeleteConfirm(req.id)} className="p-2 text-gray-500 hover:text-red-600 rounded-full hover:bg-red-100 transition-colors" title="מחק">
                                                        <TrashIcon className="h-5 w-5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </>
                                    }
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
            <MaintenanceModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveRequest}
                requestToEdit={requestToEdit}
                currentUser={currentUser}
                showToast={showToast}
                availableProfessions={availableProfessions}
                availableRequestTypes={requestTypes}
            />
            <ConfirmationModal 
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleDelete}
                title="אישור מחיקת קריאה"
                message="האם אתה בטוח שברצונך למחוק קריאת שירות זו?"
                confirmButtonText="אישור מחיקה"
            />
            {canManageTypes && (
                 <ManageMaintenanceRequestTypesModal
                    isOpen={isManageTypesModalOpen}
                    onClose={() => setIsManageTypesModalOpen(false)}
                    types={requestTypes}
                    requests={requests}
                    onDelete={handleDeleteRequestType}
                    onAdd={handleAddRequestType}
                    showToast={showToast}
                />
            )}
            {requestToForward && (
                <ForwardToProfessionalModal
                    isOpen={!!requestToForward}
                    onClose={() => setRequestToForward(null)}
                    onSend={handleSendForwardMessage}
                    request={requestToForward}
                    professional={professionals.find(p => p.id === requestToForward?.assignedTo) || null}
                    showToast={showToast}
                />
            )}
        </div>
    );
};

export default Maintenance;