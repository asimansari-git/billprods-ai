import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Bill } from '../types';
import * as API from '../services/apiService';
import BillCard from '../components/BillCard';
import { Loader2 } from '../components/Icons';
import { useVirtualizer } from '@tanstack/react-virtual';

interface BillListViewProps {
  onDelete: (id: string) => void;
}

const BillListView: React.FC<BillListViewProps> = ({ onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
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

  // Client-side filtering applies to currently loaded bills
  const filteredBills = bills.filter(bill =>
    bill.merchantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    bill.products?.some(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
  );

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
    <div className="pb-24 px-6 pt-6 h-screen overflow-y-auto" ref={parentRef}>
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
        {isLoading ? (
          <div className="flex justify-center items-center py-12 text-primary-600">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : filteredBills.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-400">No bills found.</p>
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
                    paddingBottom: '16px'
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
