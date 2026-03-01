import React, { useEffect, useState } from 'react';
import { Bill, AppView } from './types';
import * as Storage from './services/storageService';
import Dashboard from './views/Dashboard';
import BillListView from './views/BillListView';
import ProductListView from './views/ProductListView';
import ChatView from './views/ChatView';
import SettingsView from './views/SettingsView';
import BottomNav from './components/BottomNav';
import AddBillModal from './components/AddBillModal';

const App: React.FC = () => {
  const [currentView, setView] = useState<AppView>(AppView.DASHBOARD);
  const [bills, setBills] = useState<Bill[]>([]);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [totalSpent, setTotalSpent] = useState(0);

  // Load initial data
  useEffect(() => {
    const loadedBills = Storage.getBills();
    setBills(loadedBills);
    setTotalSpent(Storage.calculateTotal(loadedBills));
  }, []);

  const handleSaveBill = (newBill: Bill) => {
    const updatedBills = Storage.saveBill(newBill);
    setBills(updatedBills);
    setTotalSpent(Storage.calculateTotal(updatedBills));
  };

  const handleDeleteBill = (id: string) => {
    if (confirm('Are you sure you want to delete this bill?')) {
        const updatedBills = Storage.deleteBill(id);
        setBills(updatedBills);
        setTotalSpent(Storage.calculateTotal(updatedBills));
    }
  };

  const handleImportBills = (importedBills: Bill[]) => {
      const updated = Storage.saveBills(importedBills);
      setBills(updated);
      setTotalSpent(Storage.calculateTotal(updated));
  };

  const handleClearData = () => {
      Storage.clearData();
      setBills([]);
      setTotalSpent(0);
      setView(AppView.DASHBOARD);
      alert('All data has been successfully deleted.');
  };

  const renderView = () => {
    switch (currentView) {
      case AppView.DASHBOARD:
        return <Dashboard bills={bills} totalSpent={totalSpent} onAddClick={() => setIsAddModalOpen(true)} />;
      case AppView.BILLS:
        return <BillListView bills={bills} onDelete={handleDeleteBill} />;
      case AppView.PRODUCTS:
        return <ProductListView bills={bills} />;
      case AppView.CHAT:
        return <ChatView bills={bills} />;
      case AppView.SETTINGS:
        return <SettingsView bills={bills} onImport={handleImportBills} onClear={handleClearData} />;
      default:
        return <Dashboard bills={bills} totalSpent={totalSpent} onAddClick={() => setIsAddModalOpen(true)} />;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-slate-100">
      
      {/* Main Content Area */}
      <main className="h-full">
        {renderView()}
      </main>

      {/* Navigation */}
      <BottomNav 
        currentView={currentView} 
        setView={setView} 
      />

      {/* Modals */}
      <AddBillModal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        onSave={handleSaveBill} 
      />
      
    </div>
  );
};

export default App;