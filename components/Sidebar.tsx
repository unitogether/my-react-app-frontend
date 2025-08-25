import React, { useState, useEffect } from 'react';
import { View, Tenant, Role, PermissionsConfig } from '../types';
import HomeIcon from './icons/HomeIcon';
import MegaphoneIcon from './icons/MegaphoneIcon';
import WrenchIcon from './icons/WrenchIcon';
import CreditCardIcon from './icons/CreditCardIcon';
import ReceiptIcon from './icons/ReceiptIcon';
import ChartBarIcon from './icons/ChartBarIcon';
import SettingsIcon from './icons/SettingsIcon';
import UserGroupIcon from './icons/UserGroupIcon';
import ShieldCheckIcon from './icons/ShieldCheckIcon';
import ChevronDownIcon from './icons/ChevronDownIcon';
import LogoutIcon from './icons/LogoutIcon';
import RoleSwitcher from './RoleSwitcher';
import LedgerIcon from './icons/LedgerIcon';
import CalendarIcon from './icons/CalendarIcon';
import BriefcaseIcon from './icons/BriefcaseIcon';
import SparklesIcon from './icons/SparklesIcon';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
  currentUser: Tenant;
  realUser: Tenant;
  tenants: Tenant[];
  onUserChange: (user: Tenant) => void;
  permissions: PermissionsConfig;
  onLogout: () => void;
  onSearchClick: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView, currentUser, realUser, tenants, onUserChange, permissions, onLogout, onSearchClick }) => {
  const mainNavItems = [
    { view: View.Dashboard, label: 'לוח בקרה', icon: HomeIcon },
    { view: View.Payments, label: 'הכנסות', icon: CreditCardIcon },
    { view: View.Expenses, label: 'הוצאות', icon: ReceiptIcon },
    { view: View.Announcements, label: 'הודעות', icon: MegaphoneIcon },
    { view: View.Maintenance, label: 'תקלות', icon: WrenchIcon },
  ].filter(item => permissions[item.view]?.includes(currentUser.role));

  const reportsSubItems = [
    { view: View.FinancialLedger, label: 'כרטסת תנועות', icon: LedgerIcon },
    { view: View.Reports, label: 'דוחות חודשיים', icon: CalendarIcon },
  ].filter(item => permissions[item.view]?.includes(currentUser.role));

  const settingsSubItems = [
    { view: View.Settings, label: 'הגדרות כלליות', icon: SettingsIcon },
    { view: View.Tenants, label: 'ניהול דיירים', icon: UserGroupIcon },
    { view: View.Professionals, label: 'בעלי מקצוע', icon: BriefcaseIcon },
    { view: View.Permissions, label: 'ניהול הרשאות', icon: ShieldCheckIcon },
  ].filter(item => permissions[item.view]?.includes(currentUser.role));

  const isReportsGroupActive = [View.FinancialLedger, View.Reports].includes(activeView);
  const isSettingsGroupActive = [View.Settings, View.Tenants, View.Permissions, View.Professionals].includes(activeView);
  
  const [isReportsOpen, setIsReportsOpen] = useState(isReportsGroupActive);
  const [isSettingsOpen, setIsSettingsOpen] = useState(isSettingsGroupActive);

  useEffect(() => {
    if (isReportsGroupActive) {
      setIsReportsOpen(true);
    }
  }, [isReportsGroupActive]);

  useEffect(() => {
    if (isSettingsGroupActive) {
      setIsSettingsOpen(true);
    }
  }, [isSettingsGroupActive]);

  const NavLink: React.FC<{
    view: View;
    label: string;
    Icon: React.FC<{ className?: string }>;
    isSubItem?: boolean;
  }> = ({ view, label, Icon, isSubItem = false }) => {
    const isActive = activeView === view;
    return (
      <a
        href="#"
        onClick={(e) => {
          e.preventDefault();
          setActiveView(view);
        }}
        className={`flex items-center px-4 text-gray-700 hover:bg-sky-200 rounded-lg transition-colors duration-200 ${
          isActive ? 'bg-sky-500 text-white shadow-md' : ''
        } ${isSubItem ? 'py-2 text-sm' : 'py-3'}`}
      >
        <Icon className={`h-6 w-6 mr-3 ${isSubItem ? 'h-5 w-5' : ''}`} />
        <span className="font-medium">{label}</span>
      </a>
    );
  };

  return (
    <div className="flex flex-col w-64 bg-white shadow-lg h-full p-4">
      <div className="flex items-center justify-start mb-8 px-2">
        <div className="bg-gradient-to-br from-sky-500 to-sky-600 p-3 rounded-xl shadow-lg flex-shrink-0">
          <HomeIcon className="h-8 w-8 text-white" />
        </div>
        <div className="mr-4">
           <h1 className="text-xl font-extrabold text-gray-800 tracking-tight">
             <span>ועד בית חכם </span><span className="text-sky-500 font-normal">Plus AI</span>
           </h1>
           <p className="text-sm text-gray-500 mt-1">{currentUser.name} ({currentUser.role})</p>
        </div>
      </div>

      <div className="mb-4">
         <button
            onClick={onSearchClick}
            className="flex items-center justify-center w-full px-4 py-3 text-white bg-gradient-to-r from-sky-500 to-sky-600 hover:from-sky-600 hover:to-sky-700 rounded-lg shadow-lg transition-all duration-300 transform hover:scale-105"
          >
            <SparklesIcon className="h-6 w-6 mr-3" />
            <span className="font-bold text-lg">חיפוש חכם (AI)</span>
          </button>
      </div>

      <nav className="flex-1 space-y-2">
        {mainNavItems.map((item) => (
          <NavLink key={item.view} view={item.view} label={item.label} Icon={item.icon} />
        ))}
        {reportsSubItems.length > 0 && (
          <div>
            <button
              onClick={() => setIsReportsOpen(!isReportsOpen)}
              className={`flex items-center w-full px-4 py-3 text-gray-700 hover:bg-sky-200 rounded-lg transition-colors duration-200 ${
                isReportsGroupActive && !isReportsOpen ? 'bg-sky-100 text-sky-800' : ''
              }`}
              aria-expanded={isReportsOpen}
            >
              <ChartBarIcon className="h-6 w-6 mr-3" />
              <span className="font-medium flex-1 text-right">דוחות</span>
              <ChevronDownIcon className={`h-5 w-5 transition-transform duration-200 ${isReportsOpen ? 'rotate-180' : ''}`} />
            </button>
            {isReportsOpen && (
              <div className="pt-2 pr-4 space-y-2">
                {reportsSubItems.map((item) => (
                  <NavLink key={item.view} view={item.view} label={item.label} Icon={item.icon} isSubItem />
                ))}
              </div>
            )}
          </div>
        )}
        {settingsSubItems.length > 0 && (
          <div>
            <button
              onClick={() => setIsSettingsOpen(!isSettingsOpen)}
              className={`flex items-center w-full px-4 py-3 text-gray-700 hover:bg-sky-200 rounded-lg transition-colors duration-200 ${
                isSettingsGroupActive && !isSettingsOpen ? 'bg-sky-100 text-sky-800' : ''
              }`}
              aria-expanded={isSettingsOpen}
            >
              <SettingsIcon className="h-6 w-6 mr-3" />
              <span className="font-medium flex-1 text-right">הגדרות</span>
              <ChevronDownIcon className={`h-5 w-5 transition-transform duration-200 ${isSettingsOpen ? 'rotate-180' : ''}`} />
            </button>
            {isSettingsOpen && (
              <div className="pt-2 pr-4 space-y-2">
                {settingsSubItems.map((item) => (
                  <NavLink key={item.view} view={item.view} label={item.label} Icon={item.icon} isSubItem />
                ))}
              </div>
            )}
          </div>
        )}
      </nav>
      <div className="mt-auto pt-4 border-t border-gray-200 space-y-4">
         {realUser.role === Role.Admin && (
          <div className="px-1 mb-2">
            <RoleSwitcher tenants={tenants} currentUser={currentUser} onUserChange={onUserChange} />
          </div>
         )}
         <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onLogout();
          }}
          className="flex items-center px-4 py-3 text-gray-700 hover:bg-red-100 hover:text-red-700 rounded-lg transition-colors duration-200"
        >
          <LogoutIcon className="h-6 w-6 mr-3" />
          <span className="font-medium">התנתקות</span>
        </a>
        <div className="text-center text-xs text-gray-400">
          <p>&copy; 2024 ועד בית חכם Plus AI</p>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;