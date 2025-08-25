import React, { useState, useMemo } from 'react';
import { PaymentStatus, Expense } from '../types';
import { getFromStorage } from '../services/storageService';
import { STORAGE_KEYS, INITIAL_PAYMENTS, INITIAL_EXPENSES, INITIAL_EXPENSE_CATEGORIES, INITIAL_INCOME_CATEGORIES } from '../mockData';
import { useSortableTable } from '../services/useSortableTable';
import BackButton from './BackButton';
import SortArrowsIcon from './icons/SortArrowsIcon';

interface FinancialLedgerProps {
    onGoBack: () => void;
    canGoBack: boolean;
}

interface Transaction {
    id: string;
    date: Date;
    displayDate: string;
    type: 'income' | 'expense';
    category: string;
    description: string;
    amount: number;
}

const StatCard: React.FC<{ title: string; value: string; color: string }> = ({ title, value, color }) => (
    <div className="bg-white p-4 rounded-xl shadow-md">
        <h3 className="text-md font-semibold text-gray-500">{title}</h3>
        <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
);

const formatDateForInput = (date: Date): string => {
    return date.toISOString().split('T')[0];
};

const FinancialLedger: React.FC<FinancialLedgerProps> = ({ onGoBack, canGoBack }) => {
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [startDate, setStartDate] = useState<string>(formatDateForInput(firstDayOfMonth));
    const [endDate, setEndDate] = useState<string>(formatDateForInput(today));
    const [typeFilter, setTypeFilter] = useState<'all' | 'income' | 'expense'>('all');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');
    const [searchTerm, setSearchTerm] = useState('');

    const allPayments = getFromStorage(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS);
    const allExpenses = getFromStorage<Expense[]>(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
    const expenseCategories = getFromStorage(STORAGE_KEYS.EXPENSE_CATEGORIES, INITIAL_EXPENSE_CATEGORIES);
    const incomeCategories = getFromStorage(STORAGE_KEYS.INCOME_CATEGORIES, INITIAL_INCOME_CATEGORIES);
    const allCategories = useMemo(() => [...new Set([...incomeCategories, ...expenseCategories])], [incomeCategories, expenseCategories]);

    const combinedTransactions: Transaction[] = useMemo(() => {
        const incomeTrans = allPayments
            .filter(p => p.status === PaymentStatus.Paid)
            .map(p => {
                const date = new Date(p.month);
                return {
                    id: `payment-${p.id}`,
                    date: date,
                    displayDate: date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' }),
                    type: 'income' as const,
                    category: p.category,
                    description: `${p.category} - דירה ${p.apartment}`,
                    amount: p.amount,
                };
            });

        const expenseTrans = allExpenses.map(e => {
            const date = new Date(e.date.split('.').reverse().join('-'));
            
            let supplierDisplay = e.supplier;
            if (e.supplier === 'ספק כללי' && e.manualSupplierName) {
                supplierDisplay = e.manualSupplierName;
            }
            
            let description = supplierDisplay ? `${supplierDisplay} - ${e.description}` : e.description;

            if (e.maintenanceId) {
                description += ` (תקלה #${e.maintenanceId})`;
            }
            return {
                id: `expense-${e.id}`,
                date: date,
                displayDate: e.date,
                type: 'expense' as const,
                category: e.category,
                description: description,
                amount: e.amount,
            };
        });

        return [...incomeTrans, ...expenseTrans].sort((a, b) => b.date.getTime() - a.date.getTime());
    }, [allPayments, allExpenses]);


    const filteredTransactions = useMemo(() => {
        const start = new Date(startDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);

        return combinedTransactions.filter(tx => {
            const txDate = tx.date;
            
            const isDateInRange = txDate >= start && txDate <= end;
            const isTypeMatch = typeFilter === 'all' || tx.type === typeFilter;
            const isCategoryMatch = categoryFilter === 'all' || tx.category === categoryFilter;
            const isSearchMatch = searchTerm === '' || tx.description.toLowerCase().includes(searchTerm.toLowerCase());
            
            return isDateInRange && isTypeMatch && isCategoryMatch && isSearchMatch;
        });
    }, [combinedTransactions, startDate, endDate, typeFilter, categoryFilter, searchTerm]);
    
    const { items: sortedTransactions, requestSort, sortConfig } = useSortableTable(filteredTransactions, { key: 'date', direction: 'descending' });
    
    const summary = useMemo(() => {
        const totalIncome = filteredTransactions.filter(tx => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0);
        const totalExpenses = filteredTransactions.filter(tx => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0);
        return {
            totalIncome,
            totalExpenses,
            balance: totalIncome - totalExpenses,
        };
    }, [filteredTransactions]);

    const formatCurrency = (amount: number) => `₪${amount.toLocaleString()}`;

    const resetFilters = () => {
        setStartDate(formatDateForInput(firstDayOfMonth));
        setEndDate(formatDateForInput(today));
        setTypeFilter('all');
        setCategoryFilter('all');
        setSearchTerm('');
    };

    return (
        <div className="container mx-auto">
            <div className="flex items-center gap-4 mb-6">
                {canGoBack && <BackButton onClick={onGoBack} />}
                <h1 className="text-3xl font-bold text-gray-900">כרטסת תנועות</h1>
            </div>

            <div className="bg-white p-4 rounded-xl shadow-md mb-6">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                    {/* Date Filters */}
                    <div>
                        <label className="text-sm font-medium text-gray-700 block mb-1">מתאריך</label>
                        <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md" />
                    </div>
                    <div>
                        <label className="text-sm font-medium text-gray-700 block mb-1">עד תאריך</label>
                        <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md" />
                    </div>
                    {/* Type Filter */}
                    <div>
                        <label className="text-sm font-medium text-gray-700 block mb-1">סוג תנועה</label>
                        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value as any)} className="w-full p-2 border border-gray-300 rounded-md bg-white">
                            <option value="all">הכל</option>
                            <option value="income">הכנסות</option>
                            <option value="expense">הוצאות</option>
                        </select>
                    </div>
                    {/* Category Filter */}
                    <div>
                        <label className="text-sm font-medium text-gray-700 block mb-1">קטגוריה</label>
                        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md bg-white">
                            <option value="all">כל הקטגוריות</option>
                            <optgroup label="הכנסות">
                                {incomeCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </optgroup>
                            <optgroup label="הוצאות">
                                {expenseCategories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </optgroup>
                        </select>
                    </div>
                    {/* Reset Button */}
                    <div className="self-end">
                         <button onClick={resetFilters} className="w-full p-2 bg-gray-600 text-white rounded-md hover:bg-gray-700">נקה סינון</button>
                    </div>
                </div>
                 <div className="mt-4">
                        <label className="text-sm font-medium text-gray-700 block mb-1">חיפוש בתיאור</label>
                        <input type="text" placeholder="חפש..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full p-2 border border-gray-300 rounded-md" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="סה״כ הכנסות" value={formatCurrency(summary.totalIncome)} color="text-green-500" />
                <StatCard title="סה״כ הוצאות" value={formatCurrency(summary.totalExpenses)} color="text-red-500" />
                <StatCard title="מאזן" value={formatCurrency(summary.balance)} color={summary.balance >= 0 ? "text-sky-600" : "text-red-500"}/>
            </div>

            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                 <table className="min-w-full leading-normal">
                    <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('date')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תאריך
                                    <SortArrowsIcon isActive={sortConfig?.key === 'date'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('type')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סוג
                                    <SortArrowsIcon isActive={sortConfig?.key === 'type'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('category')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    קטגוריה
                                    <SortArrowsIcon isActive={sortConfig?.key === 'category'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('description')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תיאור
                                    <SortArrowsIcon isActive={sortConfig?.key === 'description'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('amount')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    סכום
                                    <SortArrowsIcon isActive={sortConfig?.key === 'amount'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                         {sortedTransactions.length > 0 ? sortedTransactions.map((tx) => (
                            <tr key={tx.id} className="border-b border-gray-200 hover:bg-gray-50">
                                <td className="px-5 py-4 text-sm bg-white">{tx.displayDate}</td>
                                <td className="px-5 py-4 text-sm bg-white">
                                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${tx.type === 'income' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                      {tx.type === 'income' ? 'הכנסה' : 'הוצאה'}
                                    </span>
                                </td>
                                <td className="px-5 py-4 text-sm bg-white">{tx.category}</td>
                                <td className="px-5 py-4 text-sm bg-white">{tx.description}</td>
                                <td className={`px-5 py-4 text-sm bg-white font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="text-center py-10 text-gray-500">
                                    לא נמצאו תנועות התואמות לסינון.
                                </td>
                            </tr>
                        )}
                    </tbody>
                 </table>
            </div>
        </div>
    );
};

export default FinancialLedger;