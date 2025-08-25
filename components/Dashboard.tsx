import React from 'react';
import { View, RequestStatus, PaymentStatus, Tenant } from '../types';
import { INITIAL_ANNOUNCEMENTS, INITIAL_MAINTENANCE_REQUESTS, INITIAL_PAYMENTS, INITIAL_EXPENSES, INITIAL_BUILDING_DETAILS, STORAGE_KEYS, INITIAL_TENANTS } from '../mockData';
import { getFromStorage } from '../services/storageService';
import FinancialChart from './FinancialChart';

interface DashboardProps {
    setActiveView: (view: View) => void;
    currentUser: Tenant;
}

const StatCard: React.FC<{ title: string; value: string | number; color: string, onClick?: () => void, hover?: boolean }> = ({ title, value, color, onClick, hover = false }) => (
    <div
        className={`bg-white p-6 rounded-xl shadow-md flex flex-col justify-between transform transition-transform duration-300 ${hover ? 'hover:scale-105 cursor-pointer' : ''}`}
        onClick={onClick}
    >
        <div>
            <h3 className="text-lg font-semibold text-gray-500">{title}</h3>
            <p className={`text-4xl font-bold ${color}`}>{value}</p>
        </div>
    </div>
);

const RecentItemCard: React.FC<{ title: string, children: React.ReactNode, onViewAll?: () => void }> = ({ title, children, onViewAll }) => (
    <div className="bg-white p-6 rounded-xl shadow-md">
        <div className="flex justify-between items-center mb-4">
            <h3 className="text-xl font-bold text-gray-800">{title}</h3>
            {onViewAll && (
                <button onClick={onViewAll} className="text-sm font-semibold text-sky-600 hover:text-sky-800 transition">
                    הצג הכל &larr;
                </button>
            )}
        </div>
        <div className="space-y-4">
            {children}
        </div>
    </div>
);

const formatMonth = (monthStr: string) => {
    if (!monthStr || !monthStr.includes('-')) return monthStr;
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('he-IL', { month: 'long', year: 'numeric' });
};


const Dashboard: React.FC<DashboardProps> = ({ setActiveView, currentUser }) => {
    const maintenanceRequests = getFromStorage(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE_REQUESTS);
    const payments = getFromStorage(STORAGE_KEYS.PAYMENTS, INITIAL_PAYMENTS);
    const expenses = getFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
    const announcements = getFromStorage(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS);
    const tenants = getFromStorage(STORAGE_KEYS.TENANTS, INITIAL_TENANTS);
    const buildingDetails = getFromStorage(STORAGE_KEYS.BUILDING_DETAILS, INITIAL_BUILDING_DETAILS);

    const openRequests = maintenanceRequests.filter(r => r.status !== RequestStatus.Resolved).length;
    
    const overduePayments = payments.filter(p => p.status === PaymentStatus.Overdue);
    const overduePaymentsCount = overduePayments.length;
    
    const latestAnnouncement = announcements[0];

    const totalIncome = payments
        .filter(p => p.status === PaymentStatus.Paid)
        .reduce((sum, p) => sum + p.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const balance = totalIncome - totalExpenses;
    const formatCurrency = (amount: number) => `₪${amount.toLocaleString()}`;

    return (
        <div className="container mx-auto">
            <h1 className="text-3xl font-bold text-gray-900 mb-6">לוח בקרה</h1>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard title="תקלות פתוחות" value={openRequests} color="text-red-500" onClick={() => setActiveView(View.Maintenance)} hover={true}/>
                <StatCard title="דירות בפיגור תשלום" value={overduePaymentsCount} color="text-yellow-500" onClick={() => setActiveView(View.Payments)} hover={true}/>
                <StatCard title="יתרה בקופה" value={balance >= 0 ? formatCurrency(balance) : `(${formatCurrency(Math.abs(balance))})`} color={balance >= 0 ? "text-sky-500" : "text-red-500"} onClick={() => setActiveView(View.Reports)} hover={true}/>
                <StatCard title="סה״כ דירות" value={buildingDetails.totalApartments} color="text-sky-500" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                <RecentItemCard title="הודעה אחרונה" onViewAll={() => setActiveView(View.Announcements)}>
                     {latestAnnouncement ? (
                         <div className="bg-sky-50 p-4 rounded-lg">
                             <h4 className="font-bold text-sky-800">{latestAnnouncement.title}</h4>
                             <p className="text-gray-600 mt-1 truncate">{latestAnnouncement.content}</p>
                             <p className="text-xs text-gray-400 mt-2">{latestAnnouncement.date}</p>
                         </div>
                     ) : (
                         <p className="text-gray-500">אין הודעות חדשות.</p>
                     )}
                </RecentItemCard>
                
                <div className="bg-white p-6 rounded-xl shadow-md">
                     <h3 className="text-xl font-bold text-gray-800 mb-4">סיכום פיננסי</h3>
                     <FinancialChart income={totalIncome} expenses={totalExpenses} />
                </div>

                <RecentItemCard title="דיירים בפיגור" onViewAll={() => setActiveView(View.Payments)}>
                    {overduePayments.length > 0 ? overduePayments.slice(0, 3).map(p => {
                        const tenant = tenants.find(t => t.apartment === p.apartment);
                        return (
                             <div key={p.id} className="flex justify-between items-center bg-yellow-50 p-3 rounded-lg">
                                <div>
                                    <p className="font-semibold text-gray-700">דירה {p.apartment}{tenant ? `: ${tenant.name}` : ''}</p>
                                    <p className="text-xs text-gray-500">חודש: {formatMonth(p.month)}</p>
                                </div>
                                <span className="font-bold text-yellow-600">{formatCurrency(p.amount)}</span>
                             </div>
                        );
                    }) : <p className="text-gray-500">כל התשלומים עודכנו. כל הכבוד!</p>}
                </RecentItemCard>

                <div className="lg:col-span-2">
                    <RecentItemCard title="תקלות אחרונות" onViewAll={() => setActiveView(View.Maintenance)}>
                        {maintenanceRequests.length > 0 ? maintenanceRequests.slice(0, 2).map(req => (
                             <div key={req.id} className="flex justify-between items-center bg-gray-50 p-3 rounded-lg">
                                <div>
                                    <p className="font-semibold text-gray-700">דירה {req.apartment}: {req.subject}</p>
                                    <p className="text-xs text-gray-500">{req.date}</p>
                                </div>
                                <span className={`px-3 py-1 text-sm rounded-full font-semibold ${req.status === RequestStatus.New ? 'bg-red-100 text-red-700' : req.status === RequestStatus.InProgress ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'}`}>
                                    {req.status}
                                </span>
                             </div>
                        )) : <p className="text-gray-500">אין קריאות שירות פתוחות.</p>}
                    </RecentItemCard>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;