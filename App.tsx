import React, { useState, useEffect } from 'react';
import { View, BuildingDetails, Tenant, PermissionsConfig, Professional, SearchResult, MaintenanceRequest, Expense, Announcement } from './types';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Announcements from './components/Announcements';
import Maintenance from './components/Maintenance';
import Payments from './components/Payments';
import Tenants from './components/Tenants';
import Expenses from './components/Expenses';
import Reports from './components/Reports';
import Settings from './components/Settings';
import Permissions from './components/Permissions';
import Login from './components/Login';
import PasswordChangeModal from './components/PasswordChangeModal';
import { getFromStorage, saveToStorage } from './services/storageService';
import { INITIAL_BUILDING_DETAILS, STORAGE_KEYS, INITIAL_TENANTS, INITIAL_PERMISSIONS, INITIAL_PROFESSIONALS, INITIAL_MAINTENANCE_REQUESTS, INITIAL_EXPENSES, INITIAL_ANNOUNCEMENTS } from './mockData';
import Toast from './components/Toast';
import FinancialLedger from './components/FinancialLedger';
import Professionals from './components/Professionals';
import GlobalSearchModal from './components/GlobalSearchModal';

const App: React.FC = () => {
  const [viewHistory, setViewHistory] = useState<View[]>([View.Dashboard]);
  const activeView = viewHistory[viewHistory.length - 1];

  const [buildingDetails, setBuildingDetails] = useState<BuildingDetails>(() => 
    getFromStorage(STORAGE_KEYS.BUILDING_DETAILS, INITIAL_BUILDING_DETAILS)
  );

  const [tenants, setTenants] = useState<Tenant[]>(() => getFromStorage(STORAGE_KEYS.TENANTS, INITIAL_TENANTS));
  const [professionals, setProfessionals] = useState<Professional[]>(() => getFromStorage(STORAGE_KEYS.PROFESSIONALS, INITIAL_PROFESSIONALS));
  
  const [currentUser, setCurrentUser] = useState<Tenant | null>(null);
  const [realUser, setRealUser] = useState<Tenant | null>(null); // The authenticated user
  const [forcePasswordChangeForUser, setForcePasswordChangeForUser] = useState<Tenant | null>(null);

  const [permissions, setPermissions] = useState<PermissionsConfig>(() =>
    getFromStorage(STORAGE_KEYS.PERMISSIONS, INITIAL_PERMISSIONS)
  );
  
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [highlightedItem, setHighlightedItem] = useState<{ view: View; id: number } | null>(null);


  // Effect for session management
  useEffect(() => {
    try {
      const loggedInUserId = window.sessionStorage.getItem('bb_user_id');
      if (loggedInUserId) {
        const allTenants = getFromStorage(STORAGE_KEYS.TENANTS, INITIAL_TENANTS);
        const user = allTenants.find(t => t.id === parseInt(loggedInUserId));
        if (user) {
          if (user.mustChangePassword) {
            setForcePasswordChangeForUser(user);
          }
          setCurrentUser(user);
          setRealUser(user);
        }
      }
    } catch (error) {
      console.warn("Could not retrieve session.", error);
    }
  }, []); // Run only once on mount

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.TENANTS, tenants);
  }, [tenants]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PROFESSIONALS, professionals);
  }, [professionals]);

  useEffect(() => {
    saveToStorage(STORAGE_KEYS.PERMISSIONS, permissions);
  }, [permissions]);

  useEffect(() => {
    if (highlightedItem) {
      const timer = setTimeout(() => {
        setHighlightedItem(null);
      }, 2500); // Highlight lasts for 2.5 seconds
      return () => clearTimeout(timer);
    }
  }, [highlightedItem]);


  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
  };

  const handleSetBuildingDetails = (newDetails: BuildingDetails) => {
    setBuildingDetails(newDetails);
    saveToStorage(STORAGE_KEYS.BUILDING_DETAILS, newDetails);
  };
  
  const handleSetActiveView = (view: View, isSidebarLink: boolean = false) => {
      if (!currentUser) return; // Guard against navigation when logged out
      if (permissions[view] && permissions[view].includes(currentUser.role)) {
          setViewHistory(prevHistory => {
            if(view === activeView && !highlightedItem) return prevHistory; // Avoid pushing same view unless it's a navigation from search
            if (isSidebarLink) {
                return [view];
            }
            return [...prevHistory, view];
          });
      } else {
          showToast('אין לך הרשאה לגשת לאזור זה', 'error');
      }
  };
  
  const handleGoBack = () => {
    if (viewHistory.length > 1) {
        setViewHistory(prevHistory => prevHistory.slice(0, -1));
    }
  };

  const handleSearchResultClick = (result: SearchResult) => {
    setIsSearchModalOpen(false);
    handleSetActiveView(result.view, true); // Treat as a direct sidebar link to reset history
    setHighlightedItem({ view: result.view, id: result.id });
  };


  // This is for the admin role switcher
  const handleUserChange = (user: Tenant) => {
      setCurrentUser(user);
      showToast(`התצוגה הוחלפה ל: ${user.name} (${user.role})`, 'success');
      // Reset to a view the user can access if current one is not allowed
      if (!permissions[activeView].includes(user.role)) {
        setViewHistory([View.Dashboard]);
      }
  };
  
  const handleLogin = async (apartment: string, password: string): Promise<boolean> => {
    // Find the user from the most up-to-date tenants state
    const user = tenants.find(t => String(t.apartment) === apartment && t.password === password);
    if (user) {
        window.sessionStorage.setItem('bb_user_id', String(user.id));
        if (user.mustChangePassword) {
            setForcePasswordChangeForUser(user);
        }
        setCurrentUser(user);
        setRealUser(user);
        showToast(`ברוך הבא, ${user.name}!`);
        setViewHistory([View.Dashboard]); // Reset view on login
        return true;
    }
    return false;
  };

  const handleLogout = () => {
      showToast('התנתקת בהצלחה.');
      setCurrentUser(null);
      setRealUser(null);
      setForcePasswordChangeForUser(null);
      window.sessionStorage.removeItem('bb_user_id');
  };

  const handleTenantsChange = (newTenants: Tenant[]) => {
      setTenants(newTenants);
       if (realUser) {
        const updatedRealUser = newTenants.find(t => t.id === realUser.id);
        if (!updatedRealUser) {
            // Logged in user was deleted, force logout
             handleLogout();
             return; // Exit early
        }
        setRealUser(updatedRealUser);

        // Now handle the currentUser (which might be an impersonation)
        if (currentUser) {
            const updatedCurrentUser = newTenants.find(t => t.id === currentUser.id);
            if (!updatedCurrentUser) {
                // Impersonated user was deleted, fallback to real user view
                setCurrentUser(updatedRealUser);
            } else {
               setCurrentUser(updatedCurrentUser);
            }
        }
      }
  };
  
  const handleForcedPasswordChange = (tenantId: number, newPassword: string) => {
        const newTenants = tenants.map(t => 
            t.id === tenantId 
                ? { ...t, password: newPassword, mustChangePassword: false } 
                : t
        );
        handleTenantsChange(newTenants);
        setForcePasswordChangeForUser(null);
        showToast("הסיסמה שונתה בהצלחה!");
    };


  const canGoBack = viewHistory.length > 1;

  const renderView = () => {
    if (!currentUser || !realUser) { 
      return null;
    }

    if (!permissions[activeView] || !permissions[activeView].includes(currentUser.role)) {
        return <Dashboard setActiveView={handleSetActiveView} currentUser={currentUser} />;
    }

    const highlightId = highlightedItem?.view === activeView ? highlightedItem.id : undefined;

    switch (activeView) {
      case View.Dashboard:
        return <Dashboard setActiveView={handleSetActiveView} currentUser={currentUser} />;
      case View.Announcements:
        return <Announcements showToast={showToast} currentUser={currentUser} onGoBack={handleGoBack} canGoBack={canGoBack} highlightedId={highlightId} />;
      case View.Maintenance:
        return <Maintenance showToast={showToast} currentUser={currentUser} onGoBack={handleGoBack} canGoBack={canGoBack} permissions={permissions} highlightedId={highlightId} />;
      case View.Payments:
        return <Payments showToast={showToast} currentUser={currentUser} onGoBack={handleGoBack} canGoBack={canGoBack} permissions={permissions} />;
      case View.Tenants:
        return <Tenants tenants={tenants} setTenants={handleTenantsChange} showToast={showToast} currentUser={currentUser} onGoBack={handleGoBack} canGoBack={canGoBack} highlightedId={highlightId} />;
      case View.Expenses:
        return <Expenses 
                    showToast={showToast} 
                    currentUser={currentUser} 
                    onGoBack={handleGoBack} 
                    canGoBack={canGoBack} 
                    permissions={permissions}
                    professionals={professionals}
                    setProfessionals={setProfessionals}
                    highlightedId={highlightId}
                />;
      case View.Reports:
        return <Reports onGoBack={handleGoBack} canGoBack={canGoBack} />;
      case View.FinancialLedger:
        return <FinancialLedger onGoBack={handleGoBack} canGoBack={canGoBack} />;
      case View.Settings:
        return <Settings 
                    setActiveView={handleSetActiveView} 
                    buildingDetails={buildingDetails} 
                    setBuildingDetails={handleSetBuildingDetails} 
                    showToast={showToast} 
                    currentUser={currentUser} 
                    permissions={permissions}
                    onGoBack={handleGoBack} 
                    canGoBack={canGoBack}
                />;
      case View.Permissions:
        return <Permissions permissions={permissions} setPermissions={setPermissions} showToast={showToast} onGoBack={handleGoBack} canGoBack={canGoBack} />;
      case View.Professionals:
        return <Professionals 
                    showToast={showToast} 
                    onGoBack={handleGoBack} 
                    canGoBack={canGoBack} 
                    currentUser={currentUser} 
                    professionals={professionals}
                    setProfessionals={setProfessionals}
                    highlightedId={highlightId}
                />;
      default:
        return <Dashboard setActiveView={handleSetActiveView} currentUser={currentUser} />;
    }
  };
  
  if (forcePasswordChangeForUser) {
    return (
      <>
        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
        <PasswordChangeModal
            isOpen={true}
            onClose={handleLogout}
            onSave={handleForcedPasswordChange}
            tenant={forcePasswordChangeForUser}
            isForceChange={true}
        />
      </>
    );
  }

  if (!currentUser) {
    return (
        <>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <Login onLogin={handleLogin} />
        </>
    );
  }

  return (
    <div className="flex h-screen bg-gray-100">
      <Sidebar 
        activeView={activeView} 
        setActiveView={(view) => handleSetActiveView(view, true)} 
        currentUser={currentUser}
        realUser={realUser}
        tenants={tenants}
        onUserChange={handleUserChange}
        permissions={permissions}
        onLogout={handleLogout}
        onSearchClick={() => setIsSearchModalOpen(true)}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 p-6 lg:p-8">
          {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
          {renderView()}
        </main>
      </div>
       {isSearchModalOpen && (
            <GlobalSearchModal
                isOpen={isSearchModalOpen}
                onClose={() => setIsSearchModalOpen(false)}
                onResultClick={handleSearchResultClick}
                data={{
                    tenants: getFromStorage(STORAGE_KEYS.TENANTS, INITIAL_TENANTS),
                    professionals: getFromStorage(STORAGE_KEYS.PROFESSIONALS, INITIAL_PROFESSIONALS),
                    maintenanceRequests: getFromStorage(STORAGE_KEYS.MAINTENANCE, INITIAL_MAINTENANCE_REQUESTS),
                    expenses: getFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES),
                    announcements: getFromStorage(STORAGE_KEYS.ANNOUNCEMENTS, INITIAL_ANNOUNCEMENTS),
                }}
            />
        )}
    </div>
  );
};

export default App;