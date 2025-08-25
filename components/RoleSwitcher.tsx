
import React from 'react';
import { Tenant } from '../types';
import SwitchUserIcon from './icons/SwitchUserIcon';

interface RoleSwitcherProps {
    tenants: Tenant[];
    currentUser: Tenant;
    onUserChange: (user: Tenant) => void;
}

const RoleSwitcher: React.FC<RoleSwitcherProps> = ({ tenants, currentUser, onUserChange }) => {
    
    const handleSelectChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
        const selectedUserId = parseInt(event.target.value, 10);
        const selectedUser = tenants.find(t => t.id === selectedUserId);
        if (selectedUser) {
            onUserChange(selectedUser);
        }
    };

    return (
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
            <h4 className="text-sm font-bold text-slate-800 mb-2 flex items-center">
                <SwitchUserIcon className="h-5 w-5 ml-2" />
                כלי בדיקה (אדמין)
            </h4>
            <p className="text-xs text-slate-600 mb-3">החלף משתמש כדי לבדוק הרשאות ותצוגות שונות.</p>
            <div className="flex items-center">
                <label htmlFor="user-switcher" className="ml-2 text-sm font-medium text-slate-700 whitespace-nowrap">הצג בתור:</label>
                <select
                    id="user-switcher"
                    value={currentUser.id}
                    onChange={handleSelectChange}
                    className="flex-grow w-full bg-white border border-gray-300 rounded-md p-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                    {tenants.map(tenant => (
                        <option key={tenant.id} value={tenant.id}>
                            {tenant.name} ({tenant.role})
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
};

export default RoleSwitcher;
