

import React, { useState, useEffect, useRef } from 'react';
import { Tenant, Role } from '../types';
import { useSortableTable } from '../services/useSortableTable';
import PencilIcon from './icons/PencilIcon';
import TrashIcon from './icons/TrashIcon';
import KeyIcon from './icons/KeyIcon';
import ConfirmationModal from './ConfirmationModal';
import SearchIcon from './icons/SearchIcon';
import BackButton from './BackButton';
import SortArrowsIcon from './icons/SortArrowsIcon';

interface TenantsProps {
    tenants: Tenant[];
    setTenants: (tenants: Tenant[]) => void;
    showToast: (message: string, type?: 'success' | 'error') => void;
    currentUser: Tenant;
    onGoBack: () => void;
    canGoBack: boolean;
    highlightedId?: number;
}

const TenantModal: React.FC<{
    isOpen: boolean;
    onClose: () => void;
    onSave: (tenant: Omit<Tenant, 'password' | 'mustChangePassword'>) => void;
    tenantToEdit?: Tenant | null;
    currentUser: Tenant;
    showToast: (message: string, type?: 'success' | 'error') => void;
}> = ({ isOpen, onClose, onSave, tenantToEdit, currentUser, showToast }) => {
    const [name, setName] = useState('');
    const [apartment, setApartment] = useState('');
    const [phone, setPhone] = useState('');
    const [email, setEmail] = useState('');
    const [role, setRole] = useState<Role>(Role.Tenant);

    useEffect(() => {
        if (tenantToEdit) {
            setName(tenantToEdit.name);
            setApartment(String(tenantToEdit.apartment));
            setPhone(tenantToEdit.phone);
            setEmail(tenantToEdit.email);
            setRole(tenantToEdit.role);
        } else {
            setName('');
            setApartment('');
            setPhone('');
            setEmail('');
            setRole(Role.Tenant);
        }
    }, [tenantToEdit, isOpen]);

    if (!isOpen) return null;

    const handleSave = () => {
        if (!name.trim() || !apartment.trim() || !phone.trim() || !email.trim()) {
            showToast('נא למלא את כל שדות החובה.', 'error');
            return;
        }
        onSave({
            id: tenantToEdit?.id || Date.now(),
            name,
            apartment: parseInt(apartment),
            phone,
            email,
            role,
        });
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
            <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md mx-4">
                <h2 className="text-2xl font-bold mb-6">{tenantToEdit ? 'עריכת פרטי דייר' : 'הוספת דייר חדש'}</h2>
                <div className="space-y-4">
                    <div>
                        <label htmlFor="name" className="block text-sm font-medium text-gray-700">שם מלא <span className="text-red-500">*</span></label>
                        <input id="name" type="text" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="apartment" className="block text-sm font-medium text-gray-700">מספר דירה <span className="text-red-500">*</span></label>
                        <input id="apartment" type="number" value={apartment} onChange={(e) => setApartment(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                     <div>
                        <label htmlFor="phone" className="block text-sm font-medium text-gray-700">טלפון <span className="text-red-500">*</span></label>
                        <input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="email" className="block text-sm font-medium text-gray-700">אימייל <span className="text-red-500">*</span></label>
                        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500" />
                    </div>
                    <div>
                        <label htmlFor="role" className="block text-sm font-medium text-gray-700">תפקיד</label>
                        <select
                            id="role"
                            value={role}
                            onChange={(e) => setRole(e.target.value as Role)}
                            className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500 disabled:bg-gray-100"
                            disabled={currentUser.role !== Role.Admin || (tenantToEdit?.id === currentUser.id)}
                        >
                            {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                        </select>
                        {currentUser.role !== Role.Admin && <p className="text-xs text-gray-500 mt-1">רק אדמין יכול לשנות הרשאות.</p>}
                        {tenantToEdit?.id === currentUser.id && <p className="text-xs text-gray-500 mt-1">לא ניתן לשנות הרשאה עצמית.</p>}
                    </div>
                </div>
                <div className="flex justify-end space-x-4 mt-6 rtl:space-x-reverse">
                    <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">ביטול</button>
                    <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">{tenantToEdit ? 'שמור שינויים' : 'הוסף דייר'}</button>
                </div>
            </div>
        </div>
    );
};

const Tenants: React.FC<TenantsProps> = ({ tenants, setTenants, showToast, currentUser, onGoBack, canGoBack, highlightedId }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [tenantToEdit, setTenantToEdit] = useState<Tenant | null>(null);
    const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);
    const [tenantToDelete, setTenantToDelete] = useState<number | null>(null);
    const [tenantToReset, setTenantToReset] = useState<Tenant | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const tableRef = useRef<HTMLTableSectionElement>(null);


    useEffect(() => {
        if (highlightedId && tableRef.current) {
            const element = tableRef.current.querySelector(`[data-id='${highlightedId}']`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [highlightedId, tenants]);

    const filteredTenants = tenants.filter(tenant => {
        const term = searchTerm.toLowerCase();
        if (!term) return true;
        return (
            tenant.name.toLowerCase().includes(term) ||
            String(tenant.apartment).includes(term) ||
            tenant.phone.includes(term) ||
            tenant.email.toLowerCase().includes(term)
        );
    });
    
    const { items: sortedTenants, requestSort, sortConfig } = useSortableTable(filteredTenants, { key: 'apartment', direction: 'ascending' });

    const handleSaveTenant = (tenantData: Omit<Tenant, 'password' | 'mustChangePassword'>) => {
        const isEditing = tenants.some(t => t.id === tenantData.id);

        if (isEditing) {
            setTenants(tenants.map(t => t.id === tenantData.id ? { ...t, ...tenantData } : t));
        } else {
            const newTenant: Tenant = { ...tenantData, password: '1234', mustChangePassword: true }; // Default password for new users
            setTenants([...tenants, newTenant]);
        }
        showToast("פרטי הדייר נשמרו בהצלחה");
    };
    
    const handleResetPassword = () => {
        if (!tenantToReset) return;

        const tempPassword = Math.floor(100000 + Math.random() * 900000).toString();
        
        setTenants(
            tenants.map(t => 
                t.id === tenantToReset.id 
                    ? { ...t, password: tempPassword, mustChangePassword: true } 
                    : t
            )
        );
        
        showToast(`סיסמת המשתמש אופסה. הסיסמה הזמנית היא: ${tempPassword}`, 'success');
        setTenantToReset(null);
    };

    const openEditModal = (tenant: Tenant) => {
        setTenantToEdit(tenant);
        setIsModalOpen(true);
    };

    const openAddModal = () => {
        setTenantToEdit(null);
        setIsModalOpen(true);
    };

    const openDeleteConfirm = (id: number) => {
        setTenantToDelete(id);
        setIsConfirmDeleteOpen(true);
    };

    const openResetConfirm = (tenant: Tenant) => {
        setTenantToReset(tenant);
    };

    const handleDelete = () => {
        if (tenantToDelete !== null) {
            if(tenantToDelete === currentUser.id) {
                showToast("לא ניתן למחוק את המשתמש הנוכחי", 'error');
                setIsConfirmDeleteOpen(false);
                return;
            }
            setTenants(tenants.filter(t => t.id !== tenantToDelete));
            setTenantToDelete(null);
            setIsConfirmDeleteOpen(false);
            showToast("הדייר נמחק מהמערכת");
        }
    };

    return (
        <div className="container mx-auto">
             <div className="flex justify-between items-center mb-6">
                <div className="flex items-center gap-4">
                    {canGoBack && <BackButton onClick={onGoBack} />}
                    <h1 className="text-3xl font-bold text-gray-900">ניהול דיירים</h1>
                </div>
                 <button 
                    onClick={openAddModal}
                    className="flex items-center px-4 py-2 bg-sky-500 text-white rounded-lg shadow hover:bg-sky-600 transition-colors"
                >
                    <span className="text-xl mr-2">+</span>
                    הוסף דייר חדש
                </button>
            </div>

            <div className="mb-4 relative">
                 <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <SearchIcon className="h-5 w-5 text-gray-400" />
                </div>
                <input
                    type="text"
                    placeholder="חפש לפי שם, דירה, טלפון או אימייל..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full p-3 pr-10 border border-gray-300 rounded-lg shadow-sm focus:ring-sky-500 focus:border-sky-500"
                />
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
                                <button onClick={() => requestSort('name')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    שם
                                    <SortArrowsIcon isActive={sortConfig?.key === 'name'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('phone')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    טלפון
                                    <SortArrowsIcon isActive={sortConfig?.key === 'phone'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('email')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    אימייל
                                    <SortArrowsIcon isActive={sortConfig?.key === 'email'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                            <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                                <button onClick={() => requestSort('role')} className="flex items-center hover:text-gray-900 w-full text-right">
                                    תפקיד
                                    <SortArrowsIcon isActive={sortConfig?.key === 'role'} direction={sortConfig?.direction} />
                                </button>
                            </th>
                             <th className="px-5 py-3 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">פעולות</th>
                        </tr>
                    </thead>
                    <tbody ref={tableRef}>
                         {sortedTenants.length > 0 ? (
                            sortedTenants.map((tenant) => {
                                const isHighlighted = tenant.id === highlightedId;
                                return (
                                <tr key={tenant.id} data-id={tenant.id} className={`border-b border-gray-200 transition-colors duration-1000 ${isHighlighted ? 'bg-yellow-200' : 'hover:bg-gray-50'}`}>
                                    <td className="px-5 py-4 text-sm bg-transparent">{tenant.apartment}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{tenant.name}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{tenant.phone}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">{tenant.email}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent font-medium">{tenant.role}</td>
                                    <td className="px-5 py-4 text-sm bg-transparent">
                                        <div className="flex items-center space-x-3 rtl:space-x-reverse">
                                            <button onClick={() => openEditModal(tenant)} className="text-gray-500 hover:text-sky-600" title="ערוך פרטים">
                                                <PencilIcon className="h-5 w-5" />
                                            </button>
                                            {currentUser.role === Role.Admin && (
                                                <button onClick={() => openResetConfirm(tenant)} className="text-gray-500 hover:text-orange-600" title="אפס סיסמה">
                                                    <KeyIcon className="h-5 w-5" />
                                                </button>
                                            )}
                                            <button onClick={() => openDeleteConfirm(tenant.id)} className="text-gray-500 hover:text-red-600" title="מחק דייר">
                                                <TrashIcon className="h-5 w-5" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            )})
                         ) : (
                            <tr>
                                <td colSpan={6} className="text-center py-10 text-gray-500">
                                    {searchTerm ? `לא נמצאו דיירים התואמים לחיפוש "${searchTerm}".` : 'אין דיירים להצגה.'}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
            <TenantModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveTenant} 
                tenantToEdit={tenantToEdit} 
                currentUser={currentUser}
                showToast={showToast}
            />
            <ConfirmationModal 
                isOpen={!!tenantToReset}
                onClose={() => setTenantToReset(null)}
                onConfirm={handleResetPassword}
                title="אישור איפוס סיסמה"
                message={`האם אתה בטוח שברצונך לאפס את הסיסמה עבור ${tenantToReset?.name}? המשתמש יצטרך להחליף אותה בכניסה הבאה.`}
                confirmButtonText="אפס סיסמה"
                confirmButtonColor="bg-orange-500 hover:bg-orange-600"
            />
            <ConfirmationModal 
                isOpen={isConfirmDeleteOpen}
                onClose={() => setIsConfirmDeleteOpen(false)}
                onConfirm={handleDelete}
                title="אישור מחיקת דייר"
                message="האם אתה בטוח שברצונך למחוק דייר זה? הפעולה תסיר את כל פרטיו מהמערכת."
                confirmButtonText="אישור מחיקה"
            />
        </div>
    );
};

export default Tenants;