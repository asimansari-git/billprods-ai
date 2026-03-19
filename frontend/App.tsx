import React, { useEffect, useState } from 'react';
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
import SubscriptionExpiredView from './views/SubscriptionExpiredView';
import BottomNav from './components/BottomNav';
import AddBillModal from './components/AddBillModal';

const App: React.FC = () => {
  const { isAuthenticated, isLoading, logout, user } = useAuth();
  const [currentView, setView] = useState<AppView>(AppView.DASHBOARD);
  const [bills, setBills] = useState<Bill[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);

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

  useEffect(() => {
    if (isAuthenticated && (currentView === AppView.BILLS || currentView === AppView.SETTINGS || currentView === AppView.CHAT)) {
      if (bills.length === 0) {
        API.getBills().then(setBills).catch(e => console.error("Failed to fetch bills", e));
      }
    }
  }, [isAuthenticated, currentView]);

  const handleSaveBill = async (newBill: Bill) => {
    try {
      await API.saveBill(newBill);
      await fetchDashboard();
      if (bills.length > 0) {
        await API.getBills().then(setBills).catch(console.error);
      }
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
        if (bills.length > 0) {
          await API.getBills().then(setBills).catch(console.error);
        }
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
      await API.getBills().then(setBills).catch(console.error);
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
        return <BillListView bills={bills} onDelete={handleDeleteBill} />;
      case AppView.PRODUCTS:
        return <ProductListView />;
      case AppView.CHAT:
        return <ChatView bills={bills} />;
      case AppView.SETTINGS:
        return <SettingsView bills={bills} onImport={handleImportBills} onLogout={handleLogout} />;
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
      <AddBillModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} onSave={handleSaveBill} />
    </div>
  );
};

export default App;