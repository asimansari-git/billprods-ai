import React from 'react';
import { Home, Receipt, MessageSquare, Settings, Package, Sparkles } from './Icons';
import { AppView } from '../types';

interface BottomNavProps {
  currentView: AppView;
  setView: (view: AppView) => void;
}

const NAV_ITEMS = [
  { view: AppView.DASHBOARD, label: 'Home', icon: Home },
  { view: AppView.BILLS, label: 'Bills', icon: Receipt },
  { view: AppView.PRODUCTS, label: 'Products', icon: Package },
  { view: AppView.CHAT, label: 'Ask AI', icon: MessageSquare },
  { view: AppView.SETTINGS, label: 'Settings', icon: Settings },
];

const BottomNav: React.FC<BottomNavProps> = ({ currentView, setView }) => {
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-md border-t border-slate-100 h-[72px] shadow-[0_-4px_24px_-2px_rgba(0,0,0,0.05)] z-40">
      <div className="flex justify-around items-center h-full px-2 max-w-md mx-auto">
        {NAV_ITEMS.map(({ view, label, icon: Icon }) => {
          const isActive = currentView === view;
          return (
            <button
              key={view}
              onClick={() => setView(view)}
              className={`flex flex-col items-center justify-center py-1.5 px-3 rounded-2xl transition-all duration-200 relative ${
                isActive
                  ? 'text-primary-600 bg-blue-50/90 font-bold shadow-2xs'
                  : 'text-slate-400 hover:text-slate-700 font-medium hover:bg-slate-50/70'
              }`}
              aria-label={label}
            >
              <Icon
                size={21}
                strokeWidth={isActive ? 2.5 : 1.8}
                className={`transition-transform duration-200 ${isActive ? 'scale-105' : 'scale-100'}`}
              />
              <span className={`text-[10px] tracking-tight mt-0.5 leading-tight ${isActive ? 'font-bold text-primary-600' : 'font-medium text-slate-500'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default BottomNav;