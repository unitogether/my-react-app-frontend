import React, { useState, useEffect } from 'react';
import { Tenant } from '../types';

interface PasswordChangeModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (tenantId: number, newPassword: string) => void;
    tenant: Tenant | null;
    isForceChange?: boolean;
}

const PasswordChangeModal: React.FC<PasswordChangeModalProps> = ({ isOpen, onClose, onSave, tenant, isForceChange = false }) => {
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (isOpen) {
            setNewPassword('');
            setConfirmPassword('');
            setError('');
        }
    }, [isOpen]);

    if (!isOpen || !tenant) return null;

    const handleSave = () => {
        setError('');
        if (!newPassword || !confirmPassword) {
            setError('נא למלא את כל השדות.');
            return;
        }
        if (newPassword !== confirmPassword) {
            setError('הסיסמאות אינן תואמות.');
            return;
        }
        if (newPassword.length < 4) {
             setError('הסיסמה חייבת להכיל לפחות 4 תווים.');
            return;
        }

        onSave(tenant.id, newPassword);
    };
    
    const modalContent = (
      <div className="bg-white p-8 rounded-lg shadow-2xl w-full max-w-md mx-4">
          <h2 className="text-2xl font-bold mb-2">{isForceChange ? 'נדרש שינוי סיסמה' : 'שינוי סיסמה'}</h2>
          {isForceChange ? (
              <p className="text-gray-600 mb-6">מטעמי אבטחה, עליך להגדיר סיסמה חדשה כדי להמשיך.</p>
          ) : (
              <p className="text-gray-600 mb-6">עבור: <span className="font-semibold">{tenant.name}</span> (דירה {tenant.apartment})</p>
          )}
          <div className="space-y-4">
              <div>
                  <label htmlFor="newPassword" className="block text-sm font-medium text-gray-700">סיסמה חדשה</label>
                  <input
                      id="newPassword"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                  />
              </div>
              <div>
                  <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-700">אימות סיסמה חדשה</label>
                  <input
                      id="confirmPassword"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="mt-1 block w-full p-2 border border-gray-300 rounded-md shadow-sm focus:ring-sky-500 focus:border-sky-500"
                  />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
          <div className="flex justify-end space-x-4 mt-6 rtl:space-x-reverse">
              <button onClick={onClose} className="px-4 py-2 bg-gray-200 text-gray-800 rounded-md hover:bg-gray-300">
                {isForceChange ? 'התנתקות' : 'ביטול'}
              </button>
              <button onClick={handleSave} className="px-4 py-2 bg-sky-500 text-white rounded-md hover:bg-sky-600">
                {isForceChange ? 'הגדר סיסמה חדשה' : 'שמור סיסמה'}
              </button>
          </div>
      </div>
    );

    if (isForceChange) {
      return (
        <div className="fixed inset-0 bg-gray-100 flex justify-center items-center z-50">
          {modalContent}
        </div>
      );
    }

    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
           {modalContent}
        </div>
    );
};

export default PasswordChangeModal;