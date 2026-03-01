import React, { useState } from 'react';
import { Bill } from '../types';
import BillCard from '../components/BillCard';

interface BillListViewProps {
  bills: Bill[];
  onDelete: (id: string) => void;
}

const BillListView: React.FC<BillListViewProps> = ({ bills, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredBills = bills.filter(bill => 
    bill.merchantName.toLowerCase().includes(searchTerm.toLowerCase()) || 
    bill.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.products?.some(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="pb-24 px-6 pt-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">My Bills</h1>

      <div className="relative mb-6">
        <input 
          type="text" 
          placeholder="Search merchants, items..." 
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-700 shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <svg className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <div className="space-y-4">
        {filteredBills.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-400">No bills found.</p>
          </div>
        ) : (
          filteredBills.map(bill => (
            <BillCard key={bill.id} bill={bill} onDelete={onDelete} />
          ))
        )}
      </div>
    </div>
  );
};

export default BillListView;
