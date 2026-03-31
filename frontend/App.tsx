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

const App: React.FC = () => {
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const [currentView, setView] = useState<AppView>(AppView.DASHBOARD);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [sharedFile, setSharedFile] = useState<SharedFilePayload | null>(null);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

  // Handle files shared to the app via the OS share sheet
  const handleSharedFile = useCallback((payload: SharedFilePayload) => {
    setSharedFile(payload);
    setIsAddModalOpen(true);
  }, []);
  useShareTarget(handleSharedFile);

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



  const handleSaveBill = async (newBill: Bill) => {
    try {
      await API.saveBill(newBill);
      await fetchDashboard();
    } catch (e) {
      console.error("Failed to save bill", e);
      alert("Error saving bill.");
    }
  };

  const handleDeleteBill = async (id: string) => {
    if (confirm('Are you sure you want to delete this bill?')) {
      try {
        await API.deleteBill(id);
        await fetchDashboard();
      } catch (e) {
        console.error("Failed to delete bill", e);
        alert("Error deleting bill");
      }
    }
  };

  const handleImportBills = async (importedBills: Bill[]) => {
    try {
      for (const bill of importedBills) {
        await API.saveBill(bill);
      }
      await fetchDashboard();
      alert('Import successful!');
    } catch (e) {
      console.error("Import error", e);
      alert('Some bills failed to import');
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
      <AddBillModal
        isOpen={isAddModalOpen}
        onClose={() => { setIsAddModalOpen(false); setSharedFile(null); }}
        onSave={handleSaveBill}
        sharedFile={sharedFile}
      />
    </div>
  );
};

export default App;