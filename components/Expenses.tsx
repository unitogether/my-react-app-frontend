import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Expense, Tenant, Role, View, PermissionsConfig, PaymentMethod, Professional, ProfessionalFile, MaintenanceRequest } from '../types';
import { INITIAL_EXPENSES, STORAGE_KEYS, INITIAL_EXPENSE_CATEGORIES, INITIAL_PROFESSION_TYPES, INITIAL_MAINTENANCE_REQUESTS } from '../mockData';
import { getFromStorage, saveToStorage } from '../services/storageService';
import { useSortableTable } from '../services/useSortableTable';
import { generateExpenseDetails } from '../services/geminiService';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import ConfirmationModal from './ConfirmationModal';
import BackButton from './BackButton';
import TagIcon from './icons/TagIcon';
import ManageCategoriesModal from './ManageCategoriesModal';
import SortArrowsIcon from './icons/SortArrowsIcon';
import PaperClipIcon from './icons/PaperClipIcon';
import ProfessionalModal from './ProfessionalModal';

interface ExpensesProps {
    showToast: (message: string, type?: 'success' | 'error') => void;
    currentUser: Tenant;
    onGoBack: () => void;
    canGoBack: boolean;
    permissions: PermissionsConfig;
    professionals: Professional[];
    setProfessionals: (updater: (prev: Professional[]) => Professional[]) => void;
    highlightedId?: number;
}

const ExpenseModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (expense: Expense) => void;
    expenseToEdit?: Expense | null;
    categories: string[];
    currentUser: Tenant;
    onAddCategory: (newCategory: string) => boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
    professionals: Professional[];
    setProfessionals: (updater: (prev: Professional[]) => Professional[]) => void;
    maintenanceRequests: MaintenanceRequest[];
}> = ({ isOpen, onClose, onSave, expenseToEdit, categories, currentUser, onAddCategory, showToast, professionals, setProfessionals, maintenanceRequests }) => {
    const [category, setCategory] = useState<string>('');
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [supplier, setSupplier] = useState('');
    const [manualSupplierName, setManualSupplierName] = useState('');
    const [invoiceNumber, setInvoiceNumber] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | ''>('');
    const [notes, setNotes] = useState('');
    const [files, setFiles] = useState<ProfessionalFile[]>([]);
    const [noInvoice, setNoInvoice] = useState(false);
    const [noInvoiceReason, setNoInvoiceReason] = useState('');
    const [maintenanceId, setMaintenanceId] = useState<string>('');
    const [maintenanceSearchTerm, setMaintenanceSearchTerm] = useState('');
    const [isMaintenanceDropdownOpen, setIsMaintenanceDropdownOpen] = useState(false);
    const maintenanceSearchRef = useRef<HTMLDivElement>(null);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    const [aiPrompt, setAiPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [suggestedCategory, setSuggestedCategory] = useState<string | null>(null);

    const [isProfessionalModalOpen, setIsProfessionalModalOpen] = useState(false);
    const [professionTypes, setProfessionTypes] = useState<string[]>(() => getFromStorage(STORAGE_KEYS.PROFESSION_TYPES, INITIAL_PROFESSION_TYPES));
    
    const filteredMaintenanceRequests = useMemo(() => {
        let requests = [...maintenanceRequests];

        // Filter by selected supplier, unless it's 'ספק כללי'
        if (supplier && supplier !== 'ספק כללי') {
            const selectedProfessional = professionals.find(p => p.name === supplier);
            if (selectedProfessional) {
                requests = requests.filter(req => req.assignedTo === selectedProfessional.id);
            } else {
                return []; // No match for typed supplier, so empty list
            }
        }
        
        const professionalForRequest = (req: MaintenanceRequest) => professionals.find(p => p.id === req.assignedTo);
        
        const getDisplayText = (req: MaintenanceRequest) => {
            const prof = professionalForRequest(req);
            return `#${req.id}: ${req.subject}${prof ? ` (${prof.name})` : ''}`;
        };

        if (!maintenanceSearchTerm) {
            return requests;
        }

        const perfectMatch = requests.find(req => getDisplayText(req) === maintenanceSearchTerm);
        if (perfectMatch) {
            return [];
        }

        const term = maintenanceSearchTerm.toLowerCase();
        return requests.filter(req => {
            const prof = professionalForRequest(req);
            return String(req.id).includes(term) || 
                   req.subject.toLowerCase().includes(term) ||
                   (prof && prof.name.toLowerCase().includes(term));
        });
    }, [maintenanceRequests, maintenanceSearchTerm, supplier, professionals]);


    useEffect(() => {
        saveToStorage(STORAGE_KEYS.PROFESSION_TYPES, professionTypes);
    }, [professionTypes]);

    useEffect(() => {
        if (isOpen) {
            if (expenseToEdit) {
                setCategory(expenseToEdit.category);
                setDescription(expenseToEdit.description);
                setAmount(String(expenseToEdit.amount));
                setDate(expenseToEdit.date.split('.').reverse().join('-'));
                setSupplier(expenseToEdit.supplier || '');
                setManualSupplierName(expenseToEdit.manualSupplierName || '');
                setInvoiceNumber(expenseToEdit.invoiceNumber || '');
                setDueDate(expenseToEdit.dueDate ? expenseToEdit.dueDate.split('.').reverse().join('-') : '');
                setPaymentMethod(expenseToEdit.paymentMethod || '');
                setNotes(expenseToEdit.notes || '');
                setFiles(expenseToEdit.files || []);
                setNoInvoice(!!expenseToEdit.noInvoiceReason);
                setNoInvoiceReason(expenseToEdit.noInvoiceReason || '');

                const linkedRequest = expenseToEdit.maintenanceId ? maintenanceRequests.find(req => req.id === expenseToEdit.maintenanceId) : null;
                if (linkedRequest) {
                    setMaintenanceId(String(linkedRequest.id));
                    const professional = professionals.find(p => p.id === linkedRequest.assignedTo);
                    const displayText = `#${linkedRequest.id}: ${linkedRequest.subject}${professional ? ` (${professional.name})` : ''}`;
                    setMaintenanceSearchTerm(displayText);
                } else {
                    setMaintenanceId('');
                    setMaintenanceSearchTerm('');
                }

            } else {
                setCategory('');
                setDescription('');
                setAmount('');
                setDate(new Date().toISOString().split('T')[0]);
                setSupplier('');
                setManualSupplierName('');
                setInvoiceNumber('');
                setDueDate('');
                setPaymentMethod('');
                setNotes('');
                setFiles([]);
                setNoInvoice(false);
                setNoInvoiceReason('');
                setMaintenanceId('');
                setMaintenanceSearchTerm('');
            }
            setIsAddingCategory(false);
            setNewCategoryName('');
            setAiPrompt('');
            setSuggestedCategory(null);
        }
    }, [expenseToEdit, isOpen, categories, maintenanceRequests, professionals]);


    useEffect(() => {
        if (paymentMethod && paymentMethod !== PaymentMethod.Check) {
            setDueDate(date);
        }
    }, [date, paymentMethod]);
    
     useEffect(() => {
        if (supplier && maintenanceId) {
            const selectedProf = professionals.find(p => p.name === supplier);
            const selectedRequest = maintenanceRequests.find(r => r.id === parseInt(maintenanceId));
            
            if (selectedProf && selectedRequest) {
                if (selectedRequest.assignedTo !== selectedProf.id && supplier !== 'ספק כללי') {
                    setMaintenanceId('');
                    setMaintenanceSearchTerm('');
                }
            }
        }
    }, [supplier, maintenanceId, professionals, maintenanceRequests]);
    
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (maintenanceSearchRef.current && !maintenanceSearchRef.current.contains(event.target as Node)) {
                setIsMaintenanceDropdownOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [maintenanceSearchRef]);


    if (!isOpen) return null;

    const handleSave = () => {
        if (!description.trim() || !amount.trim() || !date || !category || !invoiceNumber.trim() || !dueDate) {
            showToast('נא למלא את כל שדות החובה.', 'error');
            return;
        }
        
        if (supplier === 'ספק כללי' && !manualSupplierName.trim()) {
            showToast('כאשר נבחר "ספק כללי", חובה למלא את שם הספק.', 'error');
            return;
        }
        
        if (!maintenanceId) {
            showToast('יש לשייך את ההוצאה לקריאת שירות.', 'error');
            return;
        }

        if (noInvoice) {
            if (!noInvoiceReason.trim()) {
                showToast('יש למלא את הסיבה לאי צירוף חשבונית.', 'error');
                return;
            }
        } else {
            if (files.length === 0) {
                showToast('שדה "חשבונית סרוקה" הוא חובה, יש לצרף לפחות קובץ אחד.', 'error');
                return;
            }
        }

        onSave({
            id: expenseToEdit?.id || Date.now(),
            category,
            description,
            amount: parseFloat(amount),
            date: new Date(date).toLocaleDateString('he-IL'),
            supplier: supplier || undefined,
            manualSupplierName: supplier === 'ספק כללי' ? manualSupplierName : undefined,
            invoiceNumber: invoiceNumber || undefined,
            dueDate: dueDate ? new Date(dueDate).toLocaleDateString('he-IL') : undefined,
            paymentMethod: paymentMethod || undefined,
            notes: notes || undefined,
            files: noInvoice ? [] : files,
            noInvoiceReason: noInvoice ? noInvoiceReason : undefined,
            maintenanceId: maintenanceId ? parseInt(maintenanceId) : undefined,
        });
        onClose();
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

    const handleGenerate = async () => {
        if (!aiPrompt) return;
        setIsGenerating(true);
        setSuggestedCategory(null);
        try {
            const availableSuppliers = professionals.map(p => p.name);
            const availablePaymentMethods = Object.values(PaymentMethod);
            const jsonResponse = await generateExpenseDetails(aiPrompt, categories, availableSuppliers, availablePaymentMethods);
            const result = JSON.parse(jsonResponse);

            if (result.error) {
                showToast(result.error, 'error');
                return;
            }

            const fieldsUpdated: string[] = [];
            
            if (result.date) {
                setDate(result.date);
                fieldsUpdated.push('תאריך');
            }
            if (result.amount) {
                setAmount(String(result.amount));
                fieldsUpdated.push('סכום');
            }
            if (result.supplierName) {
                const supplierExists = professionals.some(p => p.name === result.supplierName);
                if (supplierExists) {
                    setSupplier(result.supplierName);
                } else if (result.supplierName === 'ספק כללי') {
                    setSupplier('ספק כללי');
                } else {
                    setSupplier('ספק כללי');
                    setManualSupplierName(result.supplierName);
                }
                fieldsUpdated.push('ספק');
            }
            if (result.maintenanceId) {
                const linkedRequest = maintenanceRequests.find(req => req.id === result.maintenanceId);
                if (linkedRequest) {
                    setMaintenanceId(String(linkedRequest.id));
                    const professional = professionals.find(p => p.id === linkedRequest.assignedTo);
                    const displayText = `#${linkedRequest.id}: ${linkedRequest.subject}${professional ? ` (${professional.name})` : ''}`;
                    setMaintenanceSearchTerm(displayText);
                    fieldsUpdated.push('קריאת שירות');
                }
            }
            if (result.paymentMethod) {
                const foundMethod = availablePaymentMethods.find(m => m === result.paymentMethod);
                if (foundMethod) {
                    setPaymentMethod(foundMethod);
                    fieldsUpdated.push('שיטת תשלום');
                }
            }
            if (result.dueDate) {
                setDueDate(result.dueDate);
                fieldsUpdated.push('תאריך פירעון');
            }
            if (result.invoiceNumber) {
                setInvoiceNumber(result.invoiceNumber);
                fieldsUpdated.push('מספר חשבונית');
            }
            if (result.description) {
                setDescription(result.description);
                fieldsUpdated.push('תיאור');
            }

            if (result.category) {
                setCategory(result.category);
                fieldsUpdated.push('קטגוריה');
            } else if (result.newCategorySuggestion) {
                setSuggestedCategory(result.newCategorySuggestion);
            }

            if (fieldsUpdated.length > 0) {
                showToast(`השדות הבאים מולאו: ${fieldsUpdated.join(', ')}`, 'success');
            } else {
                showToast('לא זוהו פרטים למילוי אוטומטי.', 'error');
            }

        } catch (error) {
            console.error("Error parsing AI response:", error);
            showToast("שגיאה בניתוח תגובת ה-AI.", 'error');
        } finally {
            setIsGenerating(false);
        }
    };
    
    const handleAddSuggestedCategory = () => {
        if (suggestedCategory && onAddCategory(suggestedCategory)) {
            setCategory(suggestedCategory);
            setSuggestedCategory(null);
        }
    };

    const handleAddNewCategory = () => {
        if (onAddCategory(newCategoryName)) {
            setCategory(newCategoryName);
            setIsAddingCategory(false);
            setNewCategoryName('');
        }
    };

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

    const handleOpenAddSupplierModal = () => {
        setIsProfessionalModalOpen(true);
    };

    const handleSaveNewProfessional = (professionalData: Professional) => {
        setProfessionals(prevProfessionals => {
            let updatedList = [...prevProfessionals];
            if (!updatedList.some(p => p.profession === professionalData.profession)) {
                professionalData.isDefault = true;
            }

            if (professionalData.isDefault) {
                updatedList = updatedList.map(p => 
                    (p.profession === professionalData.profession) ? { ...p, isDefault: false } : p
                );
            }
            
            updatedList.push({ ...professionalData, id: Date.now() });
            return updatedList;
        });

        setSupplier(professionalData.name);
        setIsProfessionalModalOpen(false);
        showToast(`הספק '${professionalData.name}' נוסף בהצלחה.`);
    };

    const ADD_CATEGORY_VALUE = 'add_new_category';
    const ADD_SUPPLIER_VALUE = 'add_new_supplier';

    const renderCategorySelector = () => {
        if (isAddingCategory) {
            return (
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                    <input
                        type="text"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        placeholder="שם קטגוריה חדשה"
                        className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                    />
                    <button type="button" onClick={handleAddNewCategory} className="px-3 py-2 bg-sky-500 text-white rounded-md text-sm">הוסף</button>
                    <button type="button" onClick={() => setIsAddingCategory(false)} className="px-3 py-2 bg-gray-200 rounded-md text-sm">בטל</button>
                </div>
            );
        }

        return (
            <select
                id="category"
                value={category}
                onChange={(e) => {
                    if (e.target.value === ADD_CATEGORY_VALUE) {
                        setIsAddingCategory(true);
                    } else {
                        setCategory(e.target.value);
                    }
                }}
                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
            >
                <option value="" disabled>בחר קטגוריה...</option>
                {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                {(currentUser.role === Role.Admin || currentUser.role === Role.Committee) && (
                    <option value={ADD_CATEGORY_VALUE} className="font-bold text-sky-600">
                        ＋ הוסף קטגוריה חדשה...
                    </option>
                )}
            </select>
        );
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-y-auto">
                <h2 className="text-2xl font-bold mb-6">{expenseToEdit ? 'עריכת הוצאה' : 'הוספת הוצאה חדשה'}</h2>
                 
                <div className="mb-4 p-4 border border-sky-200 rounded-lg bg-sky-50">
                    <label htmlFor="ai-prompt" className="block text-sm font-medium text-gray-700 mb-2">
                        💡 רוצה עזרה ברישום ההוצאה? (עוזר AI)
                    </label>
                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                        <input
                            id="ai-prompt"
                            type="text"
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            placeholder="לדוגמא: 'שולם 500₪ לאבי חשמל על תקלה #1 ב-Bit'"
                            className="flex-grow p-2 border border-gray-300 rounded-md focus:ring-sky-500 focus:border-sky-500"
                        />
                         <button onClick={handleGenerate} disabled={isGenerating} className="px-4 py-2 bg-sky-600 text-white rounded-md hover:bg-sky-700 disabled:bg-sky-300">
                             {isGenerating ? 'מעבד...' : 'צור רישום'}
                         </button>
                    </div>
                     {suggestedCategory && (
                        <div className="mt-3 text-sm text-gray-700 bg-sky-100 p-2 rounded-md flex justify-between items-center">
                            <span>העוזר מציע קטגוריה חדשה: <strong className="font-semibold">{suggestedCategory}</strong></span>
                            <div>
                                <button onClick={handleAddSuggestedCategory} className="px-3 py-1 bg-green-500 text-white rounded-md text-xs font-semibold mr-2">הוסף והשתמש</button>
                                <button onClick={() => setSuggestedCategory(null)} className="text-gray-500 text-xs hover:text-gray-800">התעלם</button>
                            </div>
                        </div>
                    )}
                </div>

                <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="date" className="block text-sm font-medium text-gray-700">תאריך <span className="text-red-500">*</span></label>
                            <input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                        </div>
                        <div>
                           <label htmlFor="category" className="block text-sm font-medium text-gray-700">קטגוריה <span className="text-red-500">*</span></label>
                           {renderCategorySelector()}
                        </div>
                         <div>
                            <label htmlFor="description" className="block text-sm font-medium text-gray-700">תיאור <span className="text-red-500">*</span></label>
                            <input id="description" type="text" value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                        </div>
                         <div>
                            <label htmlFor="amount" className="block text-sm font-medium text-gray-700">סכום (₪) <span className="text-red-500">*</span></label>
                            <input id="amount" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                        </div>
                        <div>
                            <label htmlFor="supplier" className="block text-sm font-medium text-gray-700">ספק</label>
                             <select
                                id="supplier"
                                value={supplier}
                                onChange={(e) => {
                                    const newSupplier = e.target.value;
                                    if (newSupplier === ADD_SUPPLIER_VALUE) {
                                        handleOpenAddSupplierModal();
                                    } else {
                                        setSupplier(newSupplier);
                                        if (newSupplier !== 'ספק כללי') {
                                            setManualSupplierName('');
                                        }
                                    }
                                }}
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                            >
                                <option value="">- בחר ספק -</option>
                                {professionals.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                                <option value={ADD_SUPPLIER_VALUE} className="font-bold text-sky-600">
                                    ＋ הוסף ספק חדש...
                                </option>
                            </select>
                             {supplier === 'ספק כללי' && (
                                <div className="mt-2">
                                    <label htmlFor="manualSupplierName" className="block text-sm font-medium text-gray-700">שם הספק <span className="text-red-500">*</span></label>
                                    <input
                                        id="manualSupplierName"
                                        type="text"
                                        value={manualSupplierName}
                                        onChange={(e) => setManualSupplierName(e.target.value)}
                                        className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                                    />
                                </div>
                            )}
                        </div>
                        <div>
                            <label htmlFor="invoiceNumber" className="block text-sm font-medium text-gray-700">מספר חשבונית <span className="text-red-500">*</span></label>
                            <input id="invoiceNumber" type="text" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                        </div>
                         <div>
                            <label htmlFor="dueDate" className="block text-sm font-medium text-gray-700">תאריך פירעון <span className="text-red-500">*</span></label>
                            <input id="dueDate" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} disabled={paymentMethod !== '' && paymentMethod !== PaymentMethod.Check} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 disabled:bg-gray-100" />
                        </div>
                        <div>
                            <label htmlFor="paymentMethod" className="block text-sm font-medium text-gray-700">שיטת תשלום</label>
                            <select 
                                id="paymentMethod" 
                                value={paymentMethod} 
                                onChange={(e) => {
                                    const newMethod = e.target.value as PaymentMethod | '';
                                    setPaymentMethod(newMethod);
                                    if (newMethod && newMethod !== PaymentMethod.Check) {
                                        setDueDate(date);
                                    } else {
                                        setDueDate(''); 
                                    }
                                }} 
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500">
                                <option value="">- בחר -</option>
                                {Object.values(PaymentMethod).map(method => (
                                    <option key={method} value={method}>{method}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                     <div className="relative" ref={maintenanceSearchRef}>
                        <label htmlFor="maintenance-search" className="block text-sm font-medium text-gray-700">
                            שיוך לקריאת שירות <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="maintenance-search"
                            type="text"
                            placeholder="חיפוש לפי מספר או נושא..."
                            value={maintenanceSearchTerm}
                            onChange={(e) => {
                                setMaintenanceSearchTerm(e.target.value);
                                setMaintenanceId(''); 
                                setIsMaintenanceDropdownOpen(true);
                            }}
                            onFocus={() => setIsMaintenanceDropdownOpen(true)}
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                            autoComplete="off"
                        />
                        {isMaintenanceDropdownOpen && filteredMaintenanceRequests.length > 0 && (
                            <ul className="absolute z-10 w-full bg-white border border-gray-300 rounded-md shadow-lg max-h-40 overflow-y-auto mt-1">
                                {filteredMaintenanceRequests.map(req => {
                                    const professional = professionals.find(p => p.id === req.assignedTo);
                                    const displayText = `#${req.id}: ${req.subject}${professional ? ` (${professional.name})` : ''}`;
                                    return (
                                        <li
                                            key={req.id}
                                            onClick={() => {
                                                setMaintenanceId(String(req.id));
                                                setMaintenanceSearchTerm(displayText);
                                                setIsMaintenanceDropdownOpen(false);
                                            }}
                                            className="px-4 py-2 hover:bg-sky-100 cursor-pointer"
                                        >
                                            {displayText}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                     <div>
                        <label htmlFor="notes" className="block text-sm font-medium text-gray-700">הערות</label>
                        <textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <div className="flex items-center">
                            <input
                                id="noInvoice"
                                type="checkbox"
                                checked={noInvoice}
                                onChange={(e) => {
                                    setNoInvoice(e.target.checked);
                                    if (e.target.checked) {
                                        setFiles([]);
                                    }
                                }}
                                className="h-4 w-4 text-sky-600 border-gray-300 rounded focus:ring-sky-500"
                            />
                            <label htmlFor="noInvoice" className="mr-2 block text-sm font-medium text-gray-700">
                                ללא חשבונית
                            </label>
                        </div>
                    </div>
                    {noInvoice && (
                        <div>
                            <label htmlFor="noInvoiceReason" className="block text-sm font-medium text-gray-700">
                                סיבה (מדוע אין חשבונית) <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                id="noInvoiceReason"
                                value={noInvoiceReason}
                                onChange={(e) => setNoInvoiceReason(e.target.value)}
                                rows={2}
                                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                            />
                        </div>
                    )}
                     <div className={noInvoice ? 'opacity-50' : ''}>
                        <label className="block text-sm font-medium text-gray-700">
                            חשבונית סרוקה {!noInvoice && <span className="text-red-500">*</span>}
                            <span className="text-gray-500 font-normal text-xs ml-1">(ניתן לצרף קבצים נוספים)</span>
                        </label>
                        <div className="mt-2 space-y-2">
                            {files.map((file, index) => (
                                <div key={index} className="flex items-center justify-between bg-gray-100 p-2 rounded-md">
                                    <a href={file.dataUrl} target="_blank" rel="noopener noreferrer" className="text-sky-600 hover:underline truncate mr-2" title={file.name}>
                                        {file.name}
                                    </a>
                                    <button type="button" onClick={() => handleDeleteFile(file.name)} className="p-1 text-red-500 hover:text-red-700 rounded-full hover:bg-red-100">
                                        <TrashIcon className="h-5 w-5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                        <input
                            type="file"
                            multiple
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            className="hidden"
                            accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,text/plain"
                            disabled={noInvoice}
                        />
                        <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            disabled={noInvoice}
                            className="mt-2 w-full flex items-center justify-center px-4 py-2 border border-dashed border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:bg-gray-200 disabled:cursor-not-allowed"
                        >
                            <PaperClipIcon className="h-5 w-5 mr-2" />
                            הוסף קבצים
                        </button>
                    </div>
                </div>
                <div className="flex justify-end space-x-4 mt-6 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">{expenseToEdit ? 'שמור שינויים' : 'הוסף הוצאה'}</button>
                </div>
                 {isProfessionalModalOpen && (
                    <ProfessionalModal
                        isOpen={isProfessionalModalOpen}
                        onClose={() => setIsProfessionalModalOpen(false)}
                        onSave={handleSaveNewProfessional}
                        professionalToEdit={null}
                        professionTypes={professionTypes}
                        onAddProfessionType={handleAddProfessionType}
                        professionals={professionals}
                        showToast={showToast}
                    />
                 )}
            </div>
        </div>
    );
};

const Expenses: React.FC<ExpensesProps> = ({ showToast, currentUser, onGoBack, canGoBack, permissions, professionals, setProfessionals, highlightedId }) => {
    const [expenses, setExpenses] = useState<Expense[]>(() => getFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES));
    const [categories, setCategories] = useState<string[]>(() => getFromStorage(STORAGE_KEYS.EXPENSE_CATEGORIES, INITIAL_EXPENSE_CATEGORIES));
    const [maintenanceRequests] = useState<MaintenanceRequest[]>(() => getFromStorage(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE_REQUESTS));
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState<Expense | null>(null);
    const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
    const [expenseToDelete, setExpenseToDelete] = useState<number | null>(null);
    const [isManageCategoriesModalOpen, setIsManageCategoriesModalOpen] = useState(false);
    const tableRef = useRef<HTMLTableSectionElement>(null);


    useEffect(() => {
        if (highlightedId && tableRef.current) {
            const element = tableRef.current.querySelector(`[data-id='${highlightedId}']`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [highlightedId, expenses]);

    const { items: sortedExpenses, requestSort, sortConfig } = useSortableTable(expenses, { key: 'date', direction: 'descending' });

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.EXPENSES, expenses);
    }, [expenses]);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.EXPENSE_CATEGORIES, categories);
    }, [categories]);

    const handleAddCategory = (newCategory: string): boolean => {
        const trimmedCategory = newCategory.trim();
        if (trimmedCategory && !categories.find(c => c.toLowerCase() === trimmedCategory.toLowerCase())) {
            const updatedCategories = [...categories, trimmedCategory];
            setCategories(updatedCategories);
            showToast(`קטגוריה חדשה "${trimmedCategory}" נוספה`);
            return true;
        } else {
            showToast('הקטגוריה כבר קיימת או שהשם אינו תקין', 'error');
            return false;
        }
    };

    const handleDeleteCategory = (categoryToDelete: string) => {
        setCategories(prev => prev.filter(c => c !== categoryToDelete));
        showToast(`הקטגוריה "${categoryToDelete}" נמחקה בהצלחה.`);
    };

    const handleSaveExpense = (expense: Expense) => {
        const isEditing = expenses.some(e => e.id === expense.id);
        if (isEditing) {
            setExpenses(expenses.map(e => e.id === expense.id ? expense : e));
        } else {
            setExpenses([expense, ...expenses]);
        }
        showToast("ההוצאה נשמרה בהצלחה");
    };

    const openEditModal = (expense: Expense) => {
        setExpenseToEdit(expense);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setExpenseToEdit(null);
        setIsModalOpen(true);
    };

    const openDeleteConfirm = (id: number) => {
        setExpenseToDelete(id);
        setIsConfirmModalOpen(true);
    };

    const handleDelete = () => {
        if (expenseToDelete !== null) {
            setExpenses(expenses.filter(e => e.id !== expenseToDelete));
            setExpenseToDelete(null);
            setIsConfirmModalOpen(false);
            showToast("ההוצאה נמחקה");
        }
    };

    return (
        <div className="container mx-auto">
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">ניהול הוצאות</h1>
                </div>
                <div className="flex items-center gap-2">
                    {permissions[View.CategoryManagement]?.includes(currentUser.role) && (
                        <button
                            onClick={() => setIsManageCategoriesModalOpen(true)}
                            className="flex items-center px-4 py-2 bg-slate-500 text-white rounded-lg shadow hover:bg-slate-600 transition-colors"
                        >
                            <TagIcon className="h-5 w-5 mr-2" />
                            ניהול קטגוריות
                        </button>
                    )}
                    <button 
                        onClick={openAddModal}
                        className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                    >
                        <span className="text-xl mr-2">+</span>
                        הוסף הוצאה חדשה
                    </button>
                </div>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-x-auto">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('date')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תאריך
                                    <SortArrowsIcon isActive={sortConfig?.key === 'date'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('category')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    קטגוריה
                                    <SortArrowsIcon isActive={sortConfig?.key === 'category'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('description')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תיאור
                                    <SortArrowsIcon isActive={sortConfig?.key === 'description'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('supplier')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    ספק
                                    <SortArrowsIcon isActive={sortConfig?.key === 'supplier'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('maintenanceId')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    קריאת שירות
                                    <SortArrowsIcon isActive={sortConfig?.key === 'maintenanceId'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('amount')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סכום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'amount'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('dueDate')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    ת. פירעון
                                    <SortArrowsIcon isActive={sortConfig?.key === 'dueDate'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
                                <button onClick={() => requestSort('paymentMethod')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    אמצעי תשלום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'paymentMethod'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                קבצים
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">פעולות</th>
                        </tr>
                    </thead>
                    <tbody ref={tableRef}>
                        {sortedExpenses.map((expense) => {
                            const isHighlighted = expense.id === highlightedId;
                            return (
                            <tr key={expense.id} data-id={expense.id} className={`border-b border-gray-200 transition-colors duration-1000 ${isHighlighted ? 'bg-yellow-200' : 'hover:bg-gray-50'}`}>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.date}</td>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.category}</td>
                                <td className="px-5 py-4 text-sm bg-transparent max-w-xs truncate" title={expense.description}>{expense.description}</td>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.supplier === 'ספק כללי' ? expense.manualSupplierName : expense.supplier}</td>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.maintenanceId ? `#${expense.maintenanceId}` : ''}</td>
                                <td className="px-5 py-4 text-sm bg-transparent font-medium whitespace-nowrap">₪{expense.amount.toLocaleString()}</td>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.dueDate}</td>
                                <td className="px-5 py-4 text-sm bg-transparent whitespace-nowrap">{expense.paymentMethod}</td>
                                <td className="px-5 py-4 text-sm bg-transparent text-center">
                                    {expense.noInvoiceReason ? (
                                        <span className="text-gray-500 italic text-xs" title={expense.noInvoiceReason}>
                                            ללא חשבונית
                                        </span>
                                    ) : (expense.files && expense.files.length > 0) ? (
                                        <div className="flex items-center justify-center text-gray-600">
                                            <PaperClipIcon className="h-5 w-5 mr-1" />
                                            <span>{expense.files.length}</span>
                                        </div>
                                    ) : null}
                                </td>
                                <td className="px-5 py-4 text-sm bg-transparent">
                                    <div className="flex items-center space-x-2 rtl:space-x-reverse">
                                        <button onClick={() => openEditModal(expense)} className="text-gray-500 hover:text-sky-600">
                                            <PencilIcon className="h-5 w-5" />
                                        </button>
                                        <button onClick={() => openDeleteConfirm(expense.id)} className="text-gray-500 hover:text-red-600">
                                            <TrashIcon className="h-5 w-5" />
                                        </button>
                                    </div>
                                </td>
                            </tr>
                        )})}
                    </tbody>
                </table>
            </div>
            {isModalOpen && (
                <ExpenseModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSaveExpense}
                    expenseToEdit={expenseToEdit}
                    categories={categories}
                    currentUser={currentUser}
                    onAddCategory={handleAddCategory}
                    showToast={showToast}
                    professionals={professionals}
                    setProfessionals={setProfessionals}
                    maintenanceRequests={maintenanceRequests}
                />
            )}
            {permissions[View.CategoryManagement]?.includes(currentUser.role) && (
                 <ManageCategoriesModal
                    isOpen={isManageCategoriesModalOpen}
                    onClose={() => setIsManageCategoriesModalOpen(false)}
                    categories={categories}
                    expenses={expenses}
                    onDelete={handleDeleteCategory}
                    onAdd={handleAddCategory}
                    showToast={showToast}
                />
            )}
            <ConfirmationModal 
                isOpen={isConfirmModalOpen}
                onClose={() => setIsConfirmModalOpen(false)}
                onConfirm={handleDelete}
                title="אישור מחיקת הוצאה"
                message="האם אתה בטוח שברצונך למחוק הוצאה זו? לא ניתן לשחזר פעולה זו."
                confirmButtonText="אישור מחיקה"
            />
        </div>
    );
};

export default Expenses;