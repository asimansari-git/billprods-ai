import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Bill } from '../types';
import * as API from '../services/apiService';
import BillCard from '../components/BillCard';
import { Loader2, Search, X, Receipt } from '../components/Icons';
import { useVirtualizer } from '@tanstack/react-virtual';

interface BillListViewProps {
  onDelete: (id: string) => void;
}

const BillListView: React.FC<BillListViewProps> = ({ onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [bills, setBills] = useState<Bill[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialBills();
  }, []);

  const fetchInitialBills = async () => {
    try {
      setIsLoading(true);
      const data = await API.getBills(undefined, 20);
      setBills(data.bills);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch bills", e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNextPage = useCallback(async () => {
    if (!nextCursor || isFetchingNextPage) return;
    try {
      setIsFetchingNextPage(true);
      const data = await API.getBills(nextCursor, 20);
      setBills(prev => [...prev, ...data.bills]);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch next page", e);
    } finally {
      setIsFetchingNextPage(false);
    }
  }, [nextCursor, isFetchingNextPage]);

  // Extract unique categories from loaded bills
  const categories = useMemo(() => {
    const set = new Set<string>();
    bills.forEach(b => {
      if (b.category && b.category.trim()) {
        set.add(b.category.trim());
      }
    });
    return Array.from(set);
  }, [bills]);

  // Client-side filtering applies to currently loaded bills
  const filteredBills = useMemo(() => {
    return bills.filter(bill => {
      const q = searchTerm.toLowerCase().trim();
      const matchesSearch = !q ||
        bill.merchantName.toLowerCase().includes(q) ||
        (bill.category && bill.category.toLowerCase().includes(q)) ||
        (bill.description && bill.description.toLowerCase().includes(q));

      const matchesCategory = selectedCategory === 'all' || bill.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [bills, searchTerm, selectedCategory]);

  const hasNextPage = !!nextCursor;

  // Virtualizer setup
  const rowVirtualizer = useVirtualizer({
    count: hasNextPage ? filteredBills.length + 1 : filteredBills.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 140, // Approximate height of a bill card
    overscan: 5,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    const [lastItem] = [...virtualItems].reverse();
    if (!lastItem) return;

    if (
      lastItem.index >= filteredBills.length - 1 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [virtualItems, filteredBills.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handleDelete = async (id: string) => {
    await onDelete(id);
    // Locally remove the bill to keep UI in sync without a full reload
    setBills(prev => prev.filter(b => b.id.toString() !== id.toString()));
  };

  return (
    <div className="pb-24 px-4 sm:px-6 pt-6 h-screen flex flex-col bg-slate-50">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">My Bills</h1>
          <p className="text-xs text-slate-400">
            {filteredBills.length} {filteredBills.length === 1 ? 'bill' : 'bills'} {searchTerm || selectedCategory !== 'all' ? 'found' : 'recorded'}
          </p>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="relative mb-3 shrink-0">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        <input
          type="text"
          placeholder="Search merchants, categories, or notes..."
          className="w-full pl-10 pr-9 py-2.5 bg-white border border-slate-200/80 rounded-2xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-slate-800 placeholder-slate-400 text-xs sm:text-sm shadow-xs transition-all"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="absolute right-3 top-2.5 p-1 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition-colors"
            aria-label="Clear search"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Category Filter Pills Bar */}
      {categories.length > 0 && (
        <div className="flex overflow-x-auto hide-scrollbar gap-1.5 mb-4 shrink-0 pb-1">
          <button
            onClick={() => setSelectedCategory('all')}
            className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
              selectedCategory === 'all'
                ? 'bg-primary-600 text-white shadow-xs shadow-primary-500/20'
                : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
            }`}
          >
            All Categories
          </button>
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                selectedCategory === cat
                  ? 'bg-primary-600 text-white shadow-xs shadow-primary-500/20'
                  : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Virtual Scroll Area */}
      <div className="flex-1 overflow-y-auto min-h-0 relative pr-0.5" ref={parentRef}>
        {isLoading ? (
          <div className="flex flex-col justify-center items-center py-16 text-slate-400 gap-2">
            <Loader2 className="animate-spin text-primary-500" size={28} />
            <span className="text-xs font-medium">Loading bills...</span>
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="text-center py-12 px-4 bg-white rounded-2xl border border-dashed border-slate-200/80 shadow-2xs">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-400">
              <Receipt className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-600">No bills found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {searchTerm || selectedCategory !== 'all'
                ? 'Try adjusting your search query or category filter.'
                : 'Start by scanning your purchase bills.'}
            </p>
            {(searchTerm || selectedCategory !== 'all') && (
              <button
                onClick={() => { setSearchTerm(''); setSelectedCategory('all'); }}
                className="mt-3 px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div
            className="relative w-full"
            style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
          >
            {virtualItems.map((virtualRow) => {
              const isLoaderRow = virtualRow.index > filteredBills.length - 1;
              const bill = filteredBills[virtualRow.index];

              return (
                <div
                  key={virtualRow.key}
                  className="absolute top-0 left-0 w-full"
                  style={{
                    transform: `translateY(${virtualRow.start}px)`,
                    paddingBottom: '12px'
                  }}
                >
                  {isLoaderRow ? (
                    <div className="flex justify-center items-center text-primary-600 py-4">
                      <Loader2 className="animate-spin" size={24} />
                    </div>
                  ) : (
                    <BillCard bill={bill} onDelete={handleDelete} />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default BillListView;
