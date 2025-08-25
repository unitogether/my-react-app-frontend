import React, { useState, useEffect } from 'react';
import { BuildingDetails, View, Tenant, PermissionsConfig } from '../types';
import UserGroupIcon from './icons/UserGroupIcon';
import ShieldCheckIcon from './icons/ShieldCheckIcon';
import BackButton from './BackButton';
import BriefcaseIcon from './icons/BriefcaseIcon';

interface SettingsProps {
    setActiveView: (view: View) => void;
    buildingDetails: BuildingDetails;
    setBuildingDetails: (details: BuildingDetails) => void;
    showToast: (message: string, type?: 'success' | 'error') => void;
    currentUser: Tenant;
    permissions: PermissionsConfig;
    onGoBack: () => void;
    canGoBack: boolean;
}

const Settings: React.FC<SettingsProps> = ({ setActiveView, buildingDetails, setBuildingDetails, showToast, currentUser, permissions, onGoBack, canGoBack }) => {
    const [details, setDetails] = useState<BuildingDetails>(buildingDetails);
    const [isEditing, setIsEditing] = useState(false);

    useEffect(() => {
        setDetails(buildingDetails);
    }, [buildingDetails]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setDetails(prevDetails => ({
            ...prevDetails,
            [name]: name === 'totalApartments' ? parseInt(value) || 0 : value,
        }));
    };

    const handleSave = () => {
        setBuildingDetails(details);
        setIsEditing(false);
        showToast("פרטי הבניין עודכנו בהצלחה");
    };

    const handleCancel = () => {
        setDetails(buildingDetails); // Revert changes to original
        setIsEditing(false);
    };

    const DetailRow: React.FC<{ label: string; name: keyof BuildingDetails; value: string | number, type?: string }> = ({ label, name, value, type = 'text' }) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
            <input
                type={type}
                id={name}
                name={name}
                value={value}
                onChange={handleInputChange}
                disabled={!isEditing}
                className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                aria-readonly={!isEditing}
            />
        </div>
    );
    
    const canManagePermissions = permissions[View.Permissions]?.includes(currentUser.role);
    const canManageTenants = permissions[View.Tenants]?.includes(currentUser.role);
    const canManageProfessionals = permissions[View.Professionals]?.includes(currentUser.role);

    return (
        <div className="container mx-auto">
            <div className="flex items-center gap-4 mb-6">
                {canGoBack && <BackButton onClick={onGoBack} />}
                <h1 className="text-3xl font-bold text-gray-900">הגדרות</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-xl shadow-md">
                    <div className="flex justify-between items-center mb-6 border-b pb-4">
                        <h2 className="text-xl font-bold text-gray-800">פרטי הבניין</h2>
                        {!isEditing && (
                            <button
                                onClick={() => setIsEditing(true)}
                                className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600 transition-colors"
                            >
                                ערוך פרטים
                            </button>
                        )}
                    </div>
                    
                    <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
                        <div className="space-y-4">
                           <DetailRow label="רחוב" name="address" value={details.address} />
                           <DetailRow label="מספר בניין" name="buildingNumber" value={details.buildingNumber} />
                           <DetailRow label="עיר" name="city" value={details.city} />
                           <DetailRow label="סה״כ דירות" name="totalApartments" value={details.totalApartments} type="number" />
                        </div>
                        {isEditing && (
                             <div className="flex justify-end space-x-3 mt-6">
                                <button type="button" onClick={handleCancel} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">
                                    ביטול
                                </button>
                                <button type="submit" className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600">
                                    שמור שינויים
                                </button>
                             </div>
                        )}
                    </form>
                </div>

                 <div className="bg-white p-6 rounded-xl shadow-md flex flex-col">
                    <div>
                        <h2 className="text-xl font-bold text-gray-800 mb-4 border-b pb-4">ניהול מערכת</h2>
                        <p className="text-gray-600 mb-6">גישה מהירה לאזורי הניהול המרכזיים של המערכת.</p>
                        <div className="space-y-4">
                            {canManageTenants && (
                                <button
                                    onClick={() => setActiveView(View.Tenants)}
                                    className="w-full px-4 py-3 bg-sky-500 text-white font-semibold rounded-lg hover:bg-sky-600 transition-colors flex items-center justify-center shadow"
                                >
                                    <UserGroupIcon className="h-6 w-6 ml-3" />
                                    <span>עבור לניהול דיירים</span>
                                </button>
                            )}
                             {canManageProfessionals && (
                                <button
                                    onClick={() => setActiveView(View.Professionals)}
                                    className="w-full px-4 py-3 bg-teal-500 text-white font-semibold rounded-lg hover:bg-teal-600 transition-colors flex items-center justify-center shadow"
                                >
                                    <BriefcaseIcon className="h-6 w-6 ml-3" />
                                    <span>עבור לניהול בעלי מקצוע</span>
                                </button>
                            )}
                            {canManagePermissions && (
                                <button
                                    onClick={() => setActiveView(View.Permissions)}
                                    className="w-full px-4 py-3 bg-slate-500 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors flex items-center justify-center shadow"
                                >
                                    <ShieldCheckIcon className="h-6 w-6 ml-3" />
                                    <span>עבור לניהול הרשאות</span>
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;