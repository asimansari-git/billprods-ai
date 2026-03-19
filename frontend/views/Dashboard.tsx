import React from 'react';
import { Bill, SummaryStats } from '../types';
import BillCard from '../components/BillCard';
import { Plus } from '../components/Icons';
import { Package, Tag } from 'lucide-react';

interface DashboardProps {
  bills: Bill[];
  stats: SummaryStats | null;
  onAddClick: () => void;
}

const Dashboard: React.FC<DashboardProps> = ({ bills, stats, onAddClick }) => {
  const recentBills = bills.slice(0, 3);
  const allProducts = bills.flatMap(b => b.products || []);

  if (!stats) {
    return <div className="p-10 text-center">Loading stats...</div>;
  }

  return (
    <div className="pb-24">
      {/* Blue Header Section */}
      <div className="bg-gradient-to-br from-primary-600 to-primary-800 pt-10 pb-20 px-6 rounded-b-[2.5rem] shadow-xl text-white relative overflow-hidden">
        {/* Decorative Background Elements */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-300 opacity-10 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>

        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-blue-100 text-sm font-medium mb-1">Total Purchase Value</p>
            <h1 className="text-4xl font-bold tracking-tight">₹{stats.total_spent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h1>
          </div>
          <button
            onClick={onAddClick}
            className="bg-white text-primary-600 hover:bg-slate-50 transition-colors px-4 py-2.5 rounded-full font-bold shadow-sm flex items-center gap-1.5 active:scale-95"
            aria-label="Scan new bill"
          >
            <Plus className="text-primary-600 shrink-0" size={20} />
            <span className="text-sm tracking-wide">Scan Bill</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2 text-emerald-200 mb-2">
              <Package size={16} />
              <span className="text-xs font-semibold uppercase tracking-wider">Total Items</span>
            </div>
            <p className="text-xl font-bold">{stats.total_items.toLocaleString('en-IN')}</p>
          </div>
          <div className="bg-white/10 backdrop-blur-md p-4 rounded-2xl border border-white/10">
            <div className="flex items-center gap-2 text-blue-100 mb-2">
              <Tag size={16} />
              <span className="text-xs font-semibold uppercase tracking-wider">Unique SKUs</span>
            </div>
            <p className="text-xl font-bold">{stats.unique_items.toLocaleString('en-IN')}</p>
          </div>
        </div>
      </div>

      {/* Recent Bills Section */}
      <div className="px-6 mt-8">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-slate-900">Recent Purchase Bills</h2>
          {bills.length > 3 && (
            <span className="text-sm text-primary-600 font-medium">View all</span>
          )}
        </div>

        {bills.length === 0 ? (
          <div className="text-center py-10 bg-white rounded-2xl border border-dashed border-slate-300">
            <p className="text-slate-400">No purchase bills yet. Tap + to add one!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {recentBills.map(bill => (
              <BillCard key={bill.id} bill={bill} />
            ))}
          </div>
        )}
      </div>

      {/* Recent Products Section */}
      {allProducts.length > 0 && (
        <div className="px-6 mt-8">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Latest Products</h2>
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-50">
            {allProducts.slice(0, 5).map((product, idx) => (
              <div key={idx} className="p-5 flex justify-between items-center hover:bg-slate-50/50 transition-colors">
                <div>
                  <p className="font-bold text-slate-800">{product.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {product.code && <span className="font-mono">{product.code}</span>}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary-600">₹{product.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Qty: {product.quantity}</p>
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
