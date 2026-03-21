import React from 'react';
import { Bill } from '../types';
import { Receipt, Trash2 } from './Icons';

interface BillCardProps {
  bill: Bill;
  onDelete?: (id: string) => void;
}

const BillCard: React.FC<BillCardProps> = ({ bill, onDelete }) => {
  return (
    <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-start gap-4 mb-3">
      <div className="bg-blue-50 p-3 rounded-xl flex-shrink-0 text-primary-600">
        <Receipt size={24} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start">
          <h3 className="font-bold text-slate-800 truncate pr-2">{bill.merchantName}</h3>
          <span className="font-bold text-slate-900 whitespace-nowrap">
            {bill.currency || '₹'}{bill.totalAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
          </span>
        </div>
        <div className="flex justify-between items-center mt-1">
          <p className="text-xs text-slate-500">{bill.date}</p>
          <div className="flex gap-2">
            <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full uppercase">
              {bill.productCount ?? (bill.products?.length || 0)} Items
            </span>
            <span className="text-xs font-medium text-primary-600 bg-primary-50 px-2 py-0.5 rounded-full">
              {bill.category}
            </span>
          </div>
        </div>
        <p className="text-xs text-slate-400 mt-2 line-clamp-2 leading-relaxed">
          {bill.description}
        </p>
      </div>
      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(bill.id);
          }}
          className="text-slate-300 hover:text-red-500 transition-colors self-center"
        >
          <Trash2 size={18} />
        </button>
      )}
    </div>
  );
};

export default BillCard;
