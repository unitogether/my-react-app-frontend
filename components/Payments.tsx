
import React, { useState, useEffect } from 'react';
import { Payment, PaymentStatus, Tenant, Role, View, PermissionsConfig } from '../types';
import { INITIAL_PAYMENTS, STORAGE_KEYS, INITIAL_INCOME_CATEGORIES } from '../mockData';
import { getFromStorage, saveToStorage } from '../services/storageService';
import { useSortableTable } from '../services/useSortableTable';
import ChevronUpIcon from './icons/ChevronUpIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import BackButton from './BackButton';
import TagIcon from './icons/TagIcon';
import ManageIncomeCategoriesModal from './ManageIncomeCategoriesModal';
import SortArrowsIcon from './icons/SortArrowsIcon';

interface PaymentsProps {
    showToast: (message: string, type?: 'success' | 'error') => void;
    onGoBack: () => void;
    canGoBack: boolean;
    currentUser: Tenant;
    permissions: PermissionsConfig;
}

const getStatusColor = (status: PaymentStatus) => {
    switch (status) {
        case PaymentStatus.Paid:
            return 'bg-green-100 text-green-800';
        case PaymentStatus.Overdue:
            return 'bg-red-100 text-red-800';
        default:
            return 'bg-gray-100 text-gray-800';
    }
};

const formatMonth = (monthStr: string) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
};


const PaymentModal: React.FC<{
    onClose: () => void;
    onAdd: (payment: Payment) => void;
    categories: string[];
    currentUser: Tenant;
    onAddCategory: (newCategory: string) => boolean;
    showToast: (message: string, type?: 'success' | 'error') => void;
}> = ({ onClose, onAdd, categories, currentUser, onAddCategory, showToast }) => {
    const [apartment, setApartment] = useState('');
    const [amount, setAmount] = useState('');
    const [month, setMonth] = useState(new Date().toISOString().slice(0, 7)); // YYYY-MM
    const [category, setCategory] = useState<string>('');
    const [isAddingCategory, setIsAddingCategory] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');

    useEffect(() => {
        // Reset state on open, especially when categories list might change
        setCategory(categories[0] || '');
        setApartment('');
        setAmount('');
        setMonth(new Date().toISOString().slice(0, 7));
        setIsAddingCategory(false);
        setNewCategoryName('');
    }, [categories]);


    const handleMonthChange = (offset: number) => {
        const [year, monthNum] = month.split('-').map(Number);
        // JS Date months are 0-indexed, so monthNum - 1. Use day 15 to avoid month-end issues.
        const date = new Date(year, monthNum - 1, 15);
        date.setMonth(date.getMonth() + offset);
        
        const newYear = date.getFullYear();
        const newMonth = (date.getMonth() + 1).toString().padStart(2, '0');
        
        setMonth(`${newYear}-${newMonth}`);
    };

    const formatDisplayMonth = (monthStr: string) => {
        if (!monthStr.includes('-')) return monthStr;
        const [year, monthNum] = monthStr.split('-').map(Number);
        const date = new Date(year, monthNum - 1, 1);
        return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
    };

    const handleAdd = () => {
        if (!apartment || !amount || !month || !category) {
            showToast('נא למלא את כל שדות החובה.', 'error');
            return;
        }
        onAdd({
            id: Date.now(),
            apartment: parseInt(apartment),
            amount: parseFloat(amount),
            month,
            status: PaymentStatus.Paid,
            category,
        });
        onClose();
    };

    const handleAddNewCategory = () => {
        if (onAddCategory(newCategoryName)) {
            setCategory(newCategoryName);
            setIsAddingCategory(false);
            setNewCategoryName('');
        }
    };

    const ADD_CATEGORY_VALUE = 'add_new_category';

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
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md mx-4">
                <h2 className="text-2xl font-bold mb-6">הוספת הכנסה חדשה</h2>
                <div className="space-y-4">
                     <div>
                        <label htmlFor="category" className="block text-sm font-medium text-gray-700">קטגוריה <span className="text-red-500">*</span></label>
                        {renderCategorySelector()}
                    </div>
                    <div>
                        <label htmlFor="apartment" className="block text-sm font-medium text-gray-700">מספר דירה <span className="text-red-500">*</span></label>
                        <input id="apartment" type="number" value={apartment} onChange={(e) => setApartment(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                     <div>
                        <label htmlFor="amount" className="block text-sm font-medium text-gray-700">סכום (₪) <span className="text-red-500">*</span></label>
                        <input id="amount" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700">חודש <span className="text-red-500">*</span></label>
                        <div className="mt-1 flex items-stretch border border-gray-300 rounded-md shadow-sm overflow-hidden focus-within:ring-2 focus-within:ring-sky-500 focus-within:border-sky-500">
                           <div className="flex-grow p-2 text-center bg-white flex items-center justify-center">
                                <span className="font-medium">{formatDisplayMonth(month)}</span>
                            </div>
                           <div className="flex flex-col border-r border-gray-200 bg-gray-50">
                                <button type="button" onClick={() => handleMonthChange(1)} className="px-3 py-1.5 text-gray-600 hover:bg-gray-200 focus:outline-none" aria-label="החודש הבא">
                                    <ChevronUpIcon className="h-5 w-5" />
                                </button>
                                <button type="button" onClick={() => handleMonthChange(-1)} className="px-3 py-1.5 text-gray-600 hover:bg-gray-200 border-t border-gray-200 focus:outline-none" aria-label="החודש הקודם">
                                    <ChevronDownIcon className="h-5 w-5" />
                                </button>
                            </div>
                        </div>
                        <input type="hidden" id="month" value={month} />
                    </div>
                </div>
                <div className="flex justify-end space-x-4 mt-6 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleAdd} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">הוסף הכנסה</button>
                </div>
            </div>
        </div>
    );
};


const Payments: React.FC<PaymentsProps> = ({ showToast, onGoBack, canGoBack, currentUser, permissions }) => {
    const [payments, setPayments] = useState<Payment[]>(() => getFromStorage(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS));
    const [categories, setCategories] = useState<string[]>(() => getFromStorage(STORAGE_KEYS.INCOME_CATEGORIES, INITIAL_INCOME_CATEGORIES));
    const [filter, setFilter] = useState<PaymentStatus | 'all'>('all');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isManageCategoriesModalOpen, setIsManageCategoriesModalOpen] = useState(false);
    
    const filteredPayments = payments.filter(p => filter === 'all' || p.status === filter);
    const { items: sortedPayments, requestSort, sortConfig } = useSortableTable(filteredPayments, { key: 'month', direction: 'descending' });

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.PAYMENTS, payments);
    }, [payments]);

    useEffect(() => {
        saveToStorage(STORAGE_KEYS.INCOME_CATEGORIES, categories);
    }, [categories]);

    const addPayment = (payment: Payment) => {
        setPayments([payment, ...payments]);
        showToast("רשומת הכנסה נוספה בהצלחה");
    };

    const togglePaymentStatus = (id: number) => {
        let newStatus: PaymentStatus;
        setPayments(payments.map(p => {
            if (p.id === id) {
                newStatus = p.status === PaymentStatus.Paid ? PaymentStatus.Overdue : PaymentStatus.Paid;
                return { ...p, status: newStatus };
            }
            return p;
        }));
        showToast("סטטוס התשלום עודכן");
    };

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
    
    return (
        <div className="container mx-auto">
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">מעקב הכנסות</h1>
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
                        onClick={() => setIsModalOpen(true)}
                        className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                    >
                        <span className="text-xl mr-2">+</span>
                        הוסף הכנסה חדשה
                    </button>
                </div>
            </div>


            <div className="mb-4 flex space-x-2 rtl:space-x-reverse">
                <button onClick={() => setFilter('all')} className={`px-4 py-2 rounded-lg ${filter === 'all' ? 'bg-sky-500 text-white' : 'bg-white'}`}>הכל</button>
                <button onClick={() => setFilter(PaymentStatus.Paid)} className={`px-4 py-2 rounded-lg ${filter === PaymentStatus.Paid ? 'bg-sky-500 text-white' : 'bg-white'}`}>שולם</button>
                <button onClick={() => setFilter(PaymentStatus.Overdue)} className={`px-4 py-2 rounded-lg ${filter === PaymentStatus.Overdue ? 'bg-sky-500 text-white' : 'bg-white'}`}>בפיגור</button>
            </div>
            
            <div className="bg-white shadow-md rounded-lg overflow-hidden">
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
                                <button onClick={() => requestSort('category')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    קטגוריה
                                    <SortArrowsIcon isActive={sortConfig?.key === 'category'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('month')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    חודש
                                    <SortArrowsIcon isActive={sortConfig?.key === 'month'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('amount')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סכום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'amount'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('status')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סטטוס
                                    <SortArrowsIcon isActive={sortConfig?.key === 'status'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">פעולות</th>
                        </tr>
                    </thead>
                    <tbody>
                        {sortedPayments.map((payment) => (
                            <tr key={payment.id} className="border-b border-gray-200 hover:bg-gray-50">
                                <td className="px-5 py-4 text-sm bg-white">{payment.apartment}</td>
                                <td className="px-5 py-4 text-sm bg-white">{payment.category}</td>
                                <td className="px-5 py-4 text-sm bg-white">{formatMonth(payment.month)}</td>
                                <td className="px-5 py-4 text-sm bg-white">₪{payment.amount}</td>
                                <td className="px-5 py-4 text-sm bg-white">
                                    <span className={`relative inline-block px-3 py-1 font-semibold leading-tight rounded-full ${getStatusColor(payment.status)}`}>
                                        {payment.status}
                                    </span>
                                </td>
                                <td className="px-5 py-4 text-sm bg-white">
                                    <button
                                        onClick={() => togglePaymentStatus(payment.id)}
                                        className="text-sky-600 hover:text-sky-900 font-semibold"
                                        aria-label={`Change status for apartment ${payment.apartment}`}
                                    >
                                        {payment.status === PaymentStatus.Paid ? 'סמן כפיגור' : 'סמן כשולם'}
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {isModalOpen && <PaymentModal 
                                onClose={() => setIsModalOpen(false)} 
                                onAdd={addPayment} 
                                categories={categories} 
                                currentUser={currentUser}
                                onAddCategory={handleAddCategory}
                                showToast={showToast}
                            />}
            {permissions[View.CategoryManagement]?.includes(currentUser.role) && (
                 <ManageIncomeCategoriesModal
                    isOpen={isManageCategoriesModalOpen}
                    onClose={() => setIsManageCategoriesModalOpen(false)}
                    categories={categories}
                    payments={payments}
                    onDelete={handleDeleteCategory}
                    onAdd={handleAddCategory}
                    showToast={showToast}
                />
            )}
        </div>
    );
};

export default Payments;
