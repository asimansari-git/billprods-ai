import React from 'react';
import { Bill } from '../types';
import { Store, Receipt, Trash2, Calendar, ShoppingBag } from './Icons';

interface BillCardProps {
  bill: Bill;
  onDelete?: (id: string) => void;
}

const BillCard: React.FC<BillCardProps> = ({ bill, onDelete }) => {
  const merchantInitial = bill.merchantName?.trim() ? bill.merchantName.trim().charAt(0).toUpperCase() : 'B';
  const itemCount = bill.productCount ?? (bill.products?.length || 0);

  return (
    <div className="bg-white p-4 rounded-2xl shadow-xs border border-slate-100 hover:border-slate-200/80 hover:shadow-sm transition-all duration-200 flex items-start gap-3.5 group">
      {/* Store Avatar / Initials */}
      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100/60 flex items-center justify-center flex-shrink-0 text-primary-600 font-bold text-base shadow-2xs">
        {merchantInitial}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start gap-2">
          <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate">
            {bill.merchantName || 'Unnamed Bill'}
          </h3>
          <span className="font-bold text-slate-900 text-sm sm:text-base tracking-tight whitespace-nowrap">
            {bill.currency || '₹'}{bill.totalAmount?.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '0.00'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1.5 mt-1.5">
          <div className="flex items-center gap-1 text-slate-400 text-xs font-medium">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>{bill.date}</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100/90 px-2.5 py-0.5 rounded-full">
              <ShoppingBag className="w-3 h-3 text-slate-400" />
              {itemCount} {itemCount === 1 ? 'item' : 'items'}
            </span>
            {bill.category && (
              <span className="text-[11px] font-semibold text-primary-600 bg-blue-50/80 px-2.5 py-0.5 rounded-full border border-blue-100/40">
                {bill.category}
              </span>
            )}
          </div>
        </div>

        {bill.description && (
          <p className="text-xs text-slate-500 mt-2 line-clamp-2 leading-relaxed">
            {bill.description}
          </p>
        )}
      </div>

      {onDelete && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(bill.id);
          }}
          className="p-1.5 text-slate-300 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all self-center -mr-1"
          title="Delete bill"
          aria-label="Delete bill"
        >
          <Trash2 size={16} />
        </button>
      )}
    </div>
  );
};

export default BillCard;
