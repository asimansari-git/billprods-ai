import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Product } from '../types';
import * as API from '../services/apiService';
import { Loader2 } from '../components/Icons';
import { useVirtualizer } from '@tanstack/react-virtual';

const ProductListView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialProducts();
  }, []);

  const fetchInitialProducts = async () => {
    try {
      setIsLoading(true);
      const data = await API.getProducts(undefined, 20);
      setProducts(data.products);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch products", e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNextPage = useCallback(async () => {
    if (!nextCursor || isFetchingNextPage) return;
    try {
      setIsFetchingNextPage(true);
      const data = await API.getProducts(nextCursor, 20);
      setProducts(prev => [...prev, ...data.products]);
      setNextCursor(data.nextCursor);
    } catch (e) {
      console.error("Failed to fetch next page", e);
    } finally {
      setIsFetchingNextPage(false);
    }
  }, [nextCursor, isFetchingNextPage]);

  // Client-side filtering applies to currently loaded products
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.code && product.code.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const hasNextPage = !!nextCursor;

  // We add 1 to the count if there's a next page to render the loading indicator
  const rowVirtualizer = useVirtualizer({
    count: hasNextPage ? filteredProducts.length + 1 : filteredProducts.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 180, // Approximate height of a product card
    overscan: 5,
  });

  const virtualItems = rowVirtualizer.getVirtualItems();

  useEffect(() => {
    const [lastItem] = [...virtualItems].reverse();
    if (!lastItem) return;

    // If the user scrolled to the last item and we aren't fetching, get more
    if (
      lastItem.index >= filteredProducts.length - 1 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [virtualItems, filteredProducts.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  return (
    <div className="pb-24 px-6 pt-6 h-screen overflow-y-auto" ref={parentRef}>
      <h1 className="text-2xl font-bold text-slate-900 mb-6">All Products</h1>

      <div className="relative mb-6">
        <input
          type="text"
          placeholder="Search by name or code..."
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
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl shadow-sm border border-slate-100">
            <p className="text-slate-400">No products found.</p>
          </div>
        ) : (
          <div
            className="relative w-full"
            style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
          >
            {virtualItems.map((virtualRow) => {
              const isLoaderRow = virtualRow.index > filteredProducts.length - 1;
              const product = filteredProducts[virtualRow.index];

              return (
                <div
                  key={virtualRow.key}
                  className="absolute top-0 left-0 w-full"
                  style={{
                    transform: `translateY(${virtualRow.start}px)`,
                    paddingBottom: '16px' // Simulating gap between cards
                  }}
                  ref={rowVirtualizer.measureElement}
                  data-index={virtualRow.index}
                >
                  {isLoaderRow ? (
                    <div className="flex justify-center items-center text-primary-600 py-4">
                      <Loader2 className="animate-spin" size={24} />
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-5 space-y-3 overflow-hidden flex flex-col">
                      {/* Header */}
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-slate-800 text-lg">{product.name}</h3>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {product.code && <span className="font-mono">{product.code}</span>}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] text-slate-500 uppercase tracking-wide font-bold">Total Qty</p>
                          <p className="font-bold text-primary-600 text-lg">{product.totalQuantity}</p>
                        </div>
                      </div>

                      {/* Price History */}
                      {(product.history && product.history.length > 0) && (
                        <div className="mt-auto pt-3 border-t border-slate-100 space-y-2">
                          <p className="text-xs font-semibold text-slate-500 uppercase">Purchase History</p>
                          <div className="space-y-1.5 flex flex-col gap-1 max-h-[150px] overflow-y-auto">
                            {product.history.map((historyItem, idx) => (
                              <div key={idx} className="flex justify-between items-center bg-slate-50 border border-slate-100 p-2 rounded-lg text-sm shrink-0">
                                <div className="flex items-center gap-3">
                                  <span className="text-slate-500 text-xs font-mono">{historyItem.date}</span>
                                  <span className="text-slate-700 font-medium">Qty: {historyItem.quantity}</span>
                                </div>
                                <span className="font-bold text-slate-800">₹{historyItem.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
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

export default ProductListView;
