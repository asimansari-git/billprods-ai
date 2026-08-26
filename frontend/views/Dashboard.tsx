import React from 'react';
import { Bill, SummaryStats } from '../types';
import BillCard from '../components/BillCard';
import { Plus, Package, Tag, Receipt, Sparkles, Loader2 } from '../components/Icons';

interface DashboardProps {
  recentBills: Bill[];
  recentProducts: any[];
  stats: SummaryStats | null;
  onAddClick: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ recentBills, recentProducts, stats, onAddClick }) => {

  if (!stats) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3 text-slate-400">
        <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
        <p className="text-xs font-medium">Loading spending insights...</p>
      </div>
    );
  }

  return (
    <div className="pb-24 bg-slate-50 min-h-screen">
      {/* Hero Blue Header Section */}
      <div className="bg-gradient-to-br from-primary-600 via-primary-700 to-indigo-800 pt-8 pb-16 px-6 rounded-b-[2.25rem] shadow-xl text-white relative overflow-hidden">
        {/* Subtle Decorative Ambient Glows */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-blue-400/15 rounded-full blur-2xl -ml-16 -mb-16 pointer-events-none" />

        {/* Top Header Row */}
        <div className="flex justify-between items-start mb-6 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-md border border-white/20 text-[11px] font-medium text-blue-100 mb-2">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>Total Purchase Value</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white drop-shadow-xs">
              ₹{stats.total_spent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </h1>
          </div>
          <button
            onClick={onAddClick}
            className="bg-white text-primary-600 hover:bg-blue-50 active:scale-95 transition-all px-3.5 py-2 rounded-2xl font-bold shadow-md shadow-primary-950/20 flex items-center gap-1.5 text-xs sm:text-sm shrink-0"
            aria-label="Scan new bill"
          >
            <Plus className="w-4 h-4 text-primary-600 shrink-0" strokeWidth={2.5} />
            <span>Scan Bill</span>
          </button>
        </div>

        {/* Hero Stat Cards */}
        <div className="grid grid-cols-2 gap-3 relative z-10">
          <div className="bg-white/15 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 shadow-inner">
            <div className="flex items-center gap-1.5 text-emerald-200 mb-1.5">
              <Package size={15} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Total Items</span>
            </div>
            <p className="text-xl font-extrabold text-white">{stats.total_items.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-white/15 backdrop-blur-md p-3.5 rounded-2xl border border-white/20 shadow-inner">
            <div className="flex items-center gap-1.5 text-blue-200 mb-1.5">
              <Tag size={15} />
              <span className="text-[10px] font-bold uppercase tracking-wider">Unique SKUs</span>
            </div>
            <p className="text-xl font-extrabold text-white">{stats.unique_items.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Recent Bills Section */}
      <div className="px-5 mt-6">
        <div className="flex justify-between items-center mb-3">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">Recent Purchase Bills</h2>
          {stats && stats.total_bills > 3 && (
            <span className="text-xs text-primary-600 font-semibold cursor-default">
              {stats.total_bills} total
            </span>
          )}
        </div>

        {recentBills.length === 0 ? (
          <div className="text-center py-10 px-4 bg-white rounded-2xl border border-dashed border-slate-200/80 shadow-2xs">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-400">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-600">No purchase bills yet</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Tap &ldquo;Scan Bill&rdquo; to add your first receipt!</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recentBills.map(bill => (
              <BillCard key={bill.id} bill={bill} />
            ))}
          </div>
        )}
      </div>

      {/* Recent Products Section */}
      {recentProducts.length > 0 && (
        <div className="px-5 mt-7">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-base font-bold text-slate-900 tracking-tight">Latest Products</h2>
            <span className="text-xs text-slate-400 font-medium">Recent items</span>
          </div>
          <div className="bg-white rounded-2xl shadow-xs border border-slate-100 divide-y divide-slate-50 overflow-hidden">
            {recentProducts.map((product, idx) => (
              <div key={idx} className="p-3.5 flex justify-between items-center hover:bg-slate-50/60 transition-colors">
                <div className="flex items-center gap-3 min-w-0 pr-2">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-primary-600 flex items-center justify-center flex-shrink-0 border border-blue-100/50">
                    <Package className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 text-xs sm:text-sm truncate">{product.name}</p>
                    {product.code ? (
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">{product.code}</p>
                    ) : (
                      <p className="text-[10px] text-slate-400 mt-0.5">Tracked item</p>
                    )}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-slate-900 text-xs sm:text-sm">
                    ₹{product.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                  <span className="inline-block mt-0.5 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                    Qty: {product.quantity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
