import React, { useEffect, useState, useCallback } from 'react';
import { Bill, AppView, SummaryStats, DashboardData } from './types';
import * as API from './services/apiService';
import { useAuth } from './contexts/AuthContext';
import Dashboard from './views/Dashboard';
import BillListView from './views/BillListView';
import ProductListView from './views/ProductListView';
import ChatView from './views/ChatView';
import SettingsView from './views/SettingsView';
import LoginView from './views/LoginView';
import VerifyView from './views/VerifyView';
import { ResetPasswordView } from './views/ResetPasswordView';
import SubscriptionExpiredView from './views/SubscriptionExpiredView';
import BottomNav from './components/BottomNav';
import AddBillModal from './components/AddBillModal';
import { useShareTarget, SharedFilePayload } from './hooks/useShareTarget';
import { NotificationPoller } from './components/NotificationPoller';

import { ToastProvider, useToast } from './components/Toast';

const AppContent: React.FC = () => {
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const { showToast, showConfirm } = useToast();
  const [currentView, setView] = useState<AppView>(AppView.DASHBOARD);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sharedFiles, setSharedFiles] = useState<SharedFilePayload | null>(null);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

  // Handle files shared to the app via the OS share sheet
  const handleSharedFiles = useCallback((payload: SharedFilePayload) => {
    setSharedFiles(payload);
    setIsAddModalOpen(true);
  }, []);
  useShareTarget(handleSharedFiles);

  useEffect(() => {
    if (isAuthenticated) {
      fetchDashboard();
    }
  }, [isAuthenticated]);

  const fetchDashboard = async () => {
    try {
      const [dashData, loadedStats] = await Promise.all([
        API.getDashboardData(),
        API.getStats()
      ]);
      setDashboardData(dashData);
      setStats(loadedStats);
    } catch (e) {
      console.error("Failed to fetch dashboard data", e);
    }
  };

  const handleDeleteBill = async (id: string) => {
    const confirmed = await showConfirm({
      title: 'Delete Receipt',
      message: 'Are you sure you want to delete this bill? This will also update your product catalog quantities.',
      confirmText: 'Delete',
      isDestructive: true
    });

    if (confirmed) {
      try {
        await API.deleteBill(id);
        await fetchDashboard();
        showToast('Receipt deleted successfully', 'success');
      } catch (e) {
        console.error("Failed to delete bill", e);
        showToast('Error deleting bill. Please try again.', 'error');
      }
    }
  };

  const handleImportBills = async (importedBills: Bill[]) => {
    try {
      const result = await API.importBackup(importedBills);
      await fetchDashboard();
      showToast(result.message || 'Bills imported successfully', 'success');
    } catch (e) {
      console.error("Import error", e);
      showToast('Failed to import bills. Please try again.', 'error');
    }
  };

  const handleLogout = () => {
    logout();
    setView(AppView.DASHBOARD);
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  // Handle verify route before checking authentication
  if (window.location.pathname === '/verify') {
    return <VerifyView />;
  }

  // Handle password reset route before checking authentication
  if (window.location.pathname === '/reset-password') {
    return <ResetPasswordView />;
  }

  if (!isAuthenticated) {
    return <LoginView />;
  }

  // Handle global subscription expiration
  if (user?.subscription_end_date) {
    const end = new Date(user.subscription_end_date);
    const now = new Date();
    if (end < now) {
      return <SubscriptionExpiredView />;
    }
  }

  const renderView = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return <Dashboard recentBills={dashboardData?.recent_bills || []} recentProducts={dashboardData?.recent_products || []} stats={stats} onAddClick={() => setIsAddModalOpen(true)} />;
      case AppView.BILLS:
        return <BillListView onDelete={handleDeleteBill} />;
      case AppView.PRODUCTS:
        return <ProductListView />;
      case AppView.CHAT:
        return <ChatView />;
      case AppView.SETTINGS:
        return <SettingsView onImport={handleImportBills} onLogout={handleLogout} />;
      default:
        return <Dashboard recentBills={dashboardData?.recent_bills || []} recentProducts={dashboardData?.recent_products || []} stats={stats} onAddClick={() => setIsAddModalOpen(true)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-slate-100">
      <main className="h-full">
        {renderView()}
      </main>
      <BottomNav currentView={currentView} setView={setView} />
      {isAuthenticated && <NotificationPoller onFetchNeeded={fetchDashboard} />}
      <AddBillModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setSharedFiles(null); }}
        sharedFiles={sharedFiles}
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <ToastProvider>
      <AppContent />
    </ToastProvider>
  );
};

export default App;