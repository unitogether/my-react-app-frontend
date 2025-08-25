import React, { useState } from 'react';
import { View, Role, PermissionsConfig } from '../types';
import BackButton from './BackButton';

interface PermissionsProps {
    permissions: PermissionsConfig;
    setPermissions: (config: PermissionsConfig) => void;
    showToast: (message: string, type?: 'success' | 'error') => void;
    onGoBack: () => void;
    canGoBack: boolean;
}

const viewLabels: { [key in View]: string } = {
    [View.Dashboard]: 'לוח בקרה',
    [View.Announcements]: 'הודעות',
    [View.Maintenance]: 'תקלות',
    [View.Payments]: 'הכנסות',
    [View.Expenses]: 'הוצאות',
    [View.Reports]: 'דוחות חודשיים',
    [View.Tenants]: 'ניהול דיירים',
    [View.Settings]: 'הגדרות',
    [View.Permissions]: 'ניהול הרשאות',
    [View.FinancialLedger]: 'כרטסת תנועות',
    [View.CategoryManagement]: 'ניהול קטגוריות',
    [View.Professionals]: 'ניהול בעלי מקצוע',
};

const Permissions: React.FC<PermissionsProps> = ({ permissions, setPermissions, showToast, onGoBack, canGoBack }) => {
    const [localPermissions, setLocalPermissions] = useState<PermissionsConfig>(JSON.parse(JSON.stringify(permissions)));

    const handleCheckboxChange = (view: View, role: Role) => {
        const currentRoles = localPermissions[view] || [];
        const isChecked = currentRoles.includes(role);
        
        let newRoles: Role[];
        if (isChecked) {
            newRoles = currentRoles.filter(r => r !== role);
        } else {
            newRoles = [...currentRoles, role];
        }
        
        setLocalPermissions(prev => ({
            ...prev,
            [view]: newRoles,
        }));
    };
    
    const handleSave = () => {
        setPermissions(localPermissions);
        showToast('ההרשאות עודכנו בהצלחה');
    };

    const orderedViews: View[] = [
        View.Dashboard,
        View.Announcements,
        View.Maintenance,
        View.Payments,
        View.Expenses,
        View.FinancialLedger,
        View.Reports,
        View.Tenants,
        View.Professionals,
        View.Settings,
        View.CategoryManagement,
        View.Permissions,
    ];
    const allRoles = Object.values(Role);

    return (
        <div className="container mx-auto">
            <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">ניהול הרשאות</h1>
                </div>
                <button
                    onClick={handleSave}
                    className="px-6 py-2 bg-sky-500 text-white font-semibold rounded-lg shadow hover:bg-sky-600 transition-colors"
                >
                    שמור שינויים
                </button>
            </div>
            
            <p className="mb-6 text-gray-600">קבע אילו תפקידים יכולים לגשת לכל מסך במערכת. תפקיד ה'אדמין' תמיד יקבל גישה מלאה.</p>

            <div className="bg-white shadow-md rounded-lg overflow-hidden">
                <table className="min-w-full leading-normal">
                    <thead className="bg-gray-50 border-b-2 border-gray-200">
                        <tr>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">מסך</th>
                            {allRoles.map(role => (
                                <th key={role} className="px-5 py-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">{role}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {orderedViews.map(view => (
                            <tr key={view} className="border-b border-gray-200 hover:bg-gray-50">
                                <td className="px-5 py-4 text-sm bg-white font-medium">{viewLabels[view]}</td>
                                {allRoles.map(role => {
                                    const isChecked = localPermissions[view]?.includes(role);
                                    const isAdminRole = role === Role.Admin;
                                    const isPermissionsScreen = view === View.Permissions;
                                    const isCatManagementTenant = view === View.CategoryManagement && role === Role.Tenant;
                                    const isDisabled = isAdminRole || isPermissionsScreen || isCatManagementTenant;
                                    
                                    return (
                                        <td key={`${view}-${role}`} className="px-5 py-4 text-sm text-center bg-white">
                                            <input
                                                type="checkbox"
                                                className="h-5 w-5 rounded border-gray-300 text-sky-600 focus:ring-sky-500 disabled:opacity-50 disabled:cursor-not-allowed"
                                                checked={isChecked}
                                                disabled={isDisabled}
                                                onChange={() => handleCheckboxChange(view, role)}
                                                aria-label={`Grant ${role} access to ${viewLabels[view]}`}
                                            />
                                        </td>
                                    );
                                })}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Permissions;