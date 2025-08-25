import React, { useState, useMemo } from 'react';
import { INITIAL_PAYMENTS, INITIAL_EXPENSES, STORAGE_KEYS } from '../mockData';
import { getFromStorage } from '../services/storageService';
import { PaymentStatus } from '../types';
import ChevronLeftIcon from './icons/ChevronLeftIcon';
import ChevronRightIcon from './icons/ChevronRightIcon';
import CalendarIcon from './icons/CalendarIcon';
import BackButton from './BackButton';

interface ReportsProps {
    onGoBack: () => void;
    canGoBack: boolean;
}

const formatCurrency = (amount: number) => `₪${amount.toLocaleString()}`;

const StatCard: React.FC<{ title: string; value: string | number; color: string }> = ({ title, value, color }) => (
    <div className="bg-white p-6 rounded-xl shadow-md flex flex-col justify-between">
        <div>
            <h3 className="text-lg font-semibold text-gray-500">{title}</h3>
            <p className={`text-4xl font-bold ${color}`}>{value}</p>
        </div>
    </div>
);

const MonthNavigator: React.FC<{
    currentDate: Date;
    onPrev: () => void;
    onNext: () => void;
}> = ({ currentDate, onPrev, onNext }) => {
    const hebrewFormattedDate = currentDate.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
    
    return (
        <div className="mb-8 flex justify-start items-center">
            <span className="mr-4 text-base font-semibold text-gray-600">חודש</span>
            <div className="flex items-stretch bg-white border border-gray-300 rounded-md shadow-sm w-auto overflow-hidden">
                <button 
                    onClick={onPrev} 
                    className="p-3 text-black bg-yellow-400 hover:bg-yellow-500 transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:z-10"
                    aria-label="החודש הקודם"
                >
                    <ChevronLeftIcon className="h-5 w-5" />
                </button>
                <div className="p-3 flex items-center text-gray-600 border-l border-r border-gray-300 bg-white">
                    <CalendarIcon className="h-6 w-6"/>
                </div>
                <div className="flex-1 px-4 flex items-center justify-center text-center text-lg font-medium text-gray-800 tracking-wide min-w-[180px] bg-white">
                    {hebrewFormattedDate}
                </div>
                <button 
                    onClick={onNext} 
                    className="p-3 text-black bg-yellow-400 hover:bg-yellow-500 transition-colors focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:z-10 border-l border-gray-300"
                    aria-label="החודש הבא"
                >
                    <ChevronRightIcon className="h-5 w-5" />
                </button>
            </div>
        </div>
    );
};

const CategoryBreakdownCard: React.FC<{
    title: string;
    data: { name: string; amount: number }[];
    total: number;
    colorClass: string;
}> = ({ title, data, total, colorClass }) => {
    if (data.length === 0) {
      return (
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-4">{title}</h3>
            <p className="text-gray-500">אין נתונים להצגה בחודש זה.</p>
        </div>
      );
    }

    return (
        <div className="bg-white p-6 rounded-xl shadow-md">
            <h3 className="text-xl font-bold text-gray-800 mb-4">{title}</h3>
            <div className="space-y-4">
                {data.sort((a,b) => b.amount - a.amount).map(item => {
                    const percentage = total > 0 ? (item.amount / total) * 100 : 0;
                    return (
                        <div key={item.name}>
                            <div className="flex justify-between items-center text-sm mb-1">
                                <span className="font-medium text-gray-700">{item.name}</span>
                                <span className="font-semibold text-gray-800">{formatCurrency(item.amount)}</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2.5">
                                <div className={`${colorClass} h-2.5 rounded-full`} style={{ width: `${percentage}%` }}></div>
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};


const formatMonth = (monthStr: string) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
};

const Reports: React.FC<ReportsProps> = ({ onGoBack, canGoBack }) => {
    const [currentDate, setCurrentDate] = useState(new Date());
    
    const allPayments = getFromStorage(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS);
    const allExpenses = getFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);

    const handlePreviousMonth = () => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate);
            newDate.setMonth(newDate.getMonth() - 1);
            return newDate;
        });
    };

    const handleNextMonth = () => {
        setCurrentDate(prevDate => {
            const newDate = new Date(prevDate);
            newDate.setMonth(newDate.getMonth() + 1);
            return newDate;
        });
    };
    
    const { payments: filteredPayments, expenses: filteredExpenses } = useMemo(() => {
        const selectedYear = currentDate.getFullYear();
        const selectedMonth = currentDate.getMonth() + 1; // getMonth() is 0-indexed

        const payments = allPayments.filter(p => {
            const [year, month] = p.month.split('-').map(Number);
            return year === selectedYear && month === selectedMonth;
        });

        const expenses = allExpenses.filter(e => {
            const [day, month, year] = e.date.split('.').map(Number);
            return year === selectedYear && month === selectedMonth;
        });

        return { payments, expenses };
    }, [currentDate, allPayments, allExpenses]);

    const totalIncome = filteredPayments
        .filter(p => p.status === PaymentStatus.Paid)
        .reduce((sum, p) => sum + p.amount, 0);
        
    const totalExpenses = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);
    const balance = totalIncome - totalExpenses;
    
    const incomeByCategory = useMemo(() => {
        const categoryMap: { [key: string]: number } = {};
        filteredPayments
            .filter(p => p.status === PaymentStatus.Paid)
            .forEach(p => {
                categoryMap[p.category] = (categoryMap[p.category] || 0) + p.amount;
            });
        return Object.entries(categoryMap).map(([name, amount]) => ({ name, amount }));
    }, [filteredPayments]);

    const expensesByCategory = useMemo(() => {
        const categoryMap: { [key: string]: number } = {};
        filteredExpenses.forEach(e => {
            categoryMap[e.category] = (categoryMap[e.category] || 0) + e.amount;
        });
        return Object.entries(categoryMap).map(([name, amount]) => ({ name, amount }));
    }, [filteredExpenses]);


    const incomeTransactions = filteredPayments
        .filter(p => p.status === PaymentStatus.Paid)
        .map(p => ({
            id: `payment-${p.id}`,
            dateForSort: new Date(p.month),
            displayDate: formatMonth(p.month),
            description: `${p.category} - דירה ${p.apartment}`,
            amount: p.amount,
            type: 'income' as const
        }));
    
    const expenseTransactions = filteredExpenses.map(e => ({
        id: `expense-${e.id}`,
        dateForSort: new Date(e.date.split('.').reverse().join('-')),
        displayDate: e.date,
        description: `${e.category}: ${e.description}`,
        amount: e.amount,
        type: 'expense' as const
    }));

    const allTransactions = [...incomeTransactions, ...expenseTransactions]
        .sort((a, b) => b.dateForSort.getTime() - a.dateForSort.getTime());

    return (
        <div className="container mx-auto">
            <div className="flex items-center gap-4 mb-2">
                {canGoBack && <BackButton onClick={onGoBack} />}
                <h1 className="text-3xl font-bold text-gray-900">דוחות כספיים חודשיים</h1>
            </div>

            <MonthNavigator 
                currentDate={currentDate} 
                onPrev={handlePreviousMonth}
                onNext={handleNextMonth}
            />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <StatCard title="סה״כ הכנסות" value={formatCurrency(totalIncome)} color="text-green-500" />
                <StatCard title="סה״כ הוצאות" value={formatCurrency(totalExpenses)} color="text-red-500" />
                <StatCard title="יתרה חודשית" value={balance >= 0 ? formatCurrency(balance) : `(${formatCurrency(Math.abs(balance))})`} color={balance >= 0 ? "text-sky-600" : "text-red-500"}/>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <CategoryBreakdownCard
                    title="פירוט הכנסות לפי קטגוריה"
                    data={incomeByCategory}
                    total={totalIncome}
                    colorClass="bg-green-500"
                />
                <CategoryBreakdownCard
                    title="פירוט הוצאות לפי קטגוריה"
                    data={expensesByCategory}
                    total={totalExpenses}
                    colorClass="bg-red-500"
                />
            </div>

            <h2 className="text-2xl font-bold text-gray-800 mb-4">פירוט תנועות לחודש הנבחר</h2>
            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <table className="min-w-full leading-normal">
                    <thead>
                        <tr className="bg-gray-50 border-b-2 border-gray-200">
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">תאריך</th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">תיאור</th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">סכום</th>
                        </tr>
                    </thead>
                    <tbody>
                        {allTransactions.length > 0 ? allTransactions.map((tx) => (
                            <tr key={tx.id} className="border-b border-gray-200 hover:bg-gray-50">
                                <td className="px-5 py-4 text-sm bg-white">{tx.displayDate}</td>
                                <td className="px-5 py-4 text-sm bg-white">{tx.description}</td>
                                <td className={`px-5 py-4 text-sm bg-white font-semibold ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                                    {tx.type === 'income' ? '+' : '-'}{formatCurrency(tx.amount)}
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={3} className="text-center py-10 text-gray-500">
                                    אין תנועות להצגה בחודש זה.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

        </div>
    );
};

export default Reports;
