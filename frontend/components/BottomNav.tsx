import React from 'react';
import { Home, Receipt, MessageSquare, Settings, Package } from './Icons';
import { AppView } from '../types';

interface BottomNavProps {
  currentView: AppView;
  setView: (view: AppView) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ currentView, setView }) => {
  const navItemClass = (view: AppView) => 
    `flex flex-col items-center justify-center w-full h-full space-y-1 ${
      currentView === view ? 'text-primary-600' : 'text-slate-400 hover:text-slate-600'
    }`;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 h-20 pb-2 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-40">
      <div className="flex justify-between items-center h-full px-2 max-w-md mx-auto">
        
        <button onClick={() => setView(AppView.DASHBOARD)} className={navItemClass(AppView.DASHBOARD)}>
          <Home size={24} strokeWidth={currentView === AppView.DASHBOARD ? 2.5 : 2} />
          <span className="text-[10px] font-medium">Home</span>
        </button>

        <button onClick={() => setView(AppView.BILLS)} className={navItemClass(AppView.BILLS)}>
          <Receipt size={24} strokeWidth={currentView === AppView.BILLS ? 2.5 : 2} />
          <span className="text-[10px] font-medium">Bills</span>
        </button>

        <button onClick={() => setView(AppView.PRODUCTS)} className={navItemClass(AppView.PRODUCTS)}>
          <Package size={24} strokeWidth={currentView === AppView.PRODUCTS ? 2.5 : 2} />
          <span className="text-[10px] font-medium">Products</span>
        </button>

        <button onClick={() => setView(AppView.CHAT)} className={navItemClass(AppView.CHAT)}>
          <MessageSquare size={24} strokeWidth={currentView === AppView.CHAT ? 2.5 : 2} />
          <span className="text-[10px] font-medium">Ask AI</span>
        </button>

        <button onClick={() => setView(AppView.SETTINGS)} className={navItemClass(AppView.SETTINGS)}>
          <Settings size={24} strokeWidth={currentView === AppView.SETTINGS ? 2.5 : 2} />
          <span className="text-[10px] font-medium">Settings</span>
        </button>
      </div>
    </div>
  );
};

export default BottomNav;