import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Product, ProductCategory } from '../types';
import * as API from '../services/apiService';
import { Loader2 } from '../components/Icons';
import { useVirtualizer } from '@tanstack/react-virtual';
import { CategoryManagerModal } from '../components/CategoryManagerModal';

const ProductListView: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState<number | null>(null);
  const [isFetchingNextPage, setIsFetchingNextPage] = useState(false);

  const [selectedFilterCategory, setSelectedFilterCategory] = useState<number | 'all' | 'none'>('all');
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedProductIds, setSelectedProductIds] = useState<Set<string>>(new Set());
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [categoryToEdit, setCategoryToEdit] = useState<ProductCategory | null>(null);
  const pressTimer = useRef<NodeJS.Timeout | null>(null);
  const [centeredCarouselIndex, setCenteredCarouselIndex] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  const parentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialProducts();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await API.getCategories();
      setCategories(data);
    } catch (e) {
      console.error(e);
    }
  };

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
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.code && product.code.toLowerCase().includes(searchTerm.toLowerCase()));

    let matchesCategory = true;
    if (selectedFilterCategory === 'none') {
      matchesCategory = product.categoryId == null;
    } else if (selectedFilterCategory !== 'all') {
      matchesCategory = product.categoryId === selectedFilterCategory;
    }

    return matchesSearch && matchesCategory;
  });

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

  const handlePointerDown = (productId: string) => {
    if (isSelectMode) {
      toggleSelection(productId);
      return;
    }
    pressTimer.current = setTimeout(() => {
      setIsSelectMode(true);
      setSelectedProductIds(new Set([productId]));
      if (window.navigator.vibrate) window.navigator.vibrate(50);
    }, 500);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const toggleSelection = (productId: string) => {
    const newSet = new Set(selectedProductIds);
    if (newSet.has(productId)) {
      newSet.delete(productId);
      if (newSet.size === 0) setIsSelectMode(false);
    } else {
      newSet.add(productId);
    }
    setSelectedProductIds(newSet);
  };

  const handleBulkAssign = async (categoryId: number | null) => {
    try {
      const promises = Array.from(selectedProductIds).map(id =>
        API.updateProduct(Number(id), { category_id: categoryId === null ? 0 : categoryId })
      );
      await Promise.all(promises);

      setProducts(prev => prev.map(p =>
        selectedProductIds.has(p.id) ? { ...p, categoryId: categoryId === null ? undefined : categoryId } : p
      ));

      setIsSelectMode(false);
      setSelectedProductIds(new Set());
    } catch (e) {
      console.error(e);
      alert("Failed to assign category");
    }
  };

  // Build the list of carousel options: [null (Set None), ...category ids]
  const carouselOptions: Array<{ id: number | null; name: string; color: string }> = [
    { id: null, name: 'Set None', color: '#64748b' },
    ...categories.map(c => ({ id: c.id, name: c.name, color: c.color }))
  ];

  const handleCarouselScroll = useCallback(() => {
    const el = carouselRef.current;
    if (!el) return;
    const center = el.scrollLeft + el.offsetWidth / 2;
    const children = Array.from(el.children) as HTMLElement[];
    let closestIdx = 0;
    let closestDist = Infinity;
    children.forEach((child, idx) => {
      const childCenter = child.offsetLeft + child.offsetWidth / 2;
      const dist = Math.abs(center - childCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    // child[0] is the left spacer, so pills start at child[1].
    // Subtract 1 to map child-index → carouselOptions index, then clamp.
    const optionIdx = Math.max(0, closestIdx - 1);
    setCenteredCarouselIndex(Math.min(optionIdx, carouselOptions.length - 1));
  }, [carouselOptions.length]);

  return (
    <div className="pb-24 px-4 sm:px-6 pt-6 h-screen flex flex-col relative">
      {/* Header row */}
      <div className="flex justify-between items-center mb-4 shrink-0">
        <h1 className="text-2xl font-bold text-slate-900">All Products</h1>
        {isSelectMode && (
          <div className="flex items-center gap-2 animate-in fade-in duration-200">
            <span className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-full border border-primary-200">{selectedProductIds.size} selected</span>
            <button onClick={() => { setIsSelectMode(false); setSelectedProductIds(new Set()); }} className="text-xs font-bold text-slate-500 hover:text-slate-700 uppercase tracking-wider px-2 py-1 rounded-full hover:bg-slate-100 transition-colors">✕</button>
          </div>
        )}
      </div>

      {/* Categories Top Bar */}
      <div className="flex overflow-x-auto hide-scrollbar gap-2 mb-4 shrink-0 pb-2">
        <button
          onClick={() => setSelectedFilterCategory('all')}
          className={`px-4 py-1.5 rounded-full whitespace-nowrap text-sm font-bold transition-colors ${selectedFilterCategory === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          All
        </button>
        <button
          onClick={() => setSelectedFilterCategory('none')}
          className={`px-4 py-1.5 rounded-full whitespace-nowrap text-sm font-bold transition-colors ${selectedFilterCategory === 'none' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
        >
          None
        </button>
        {categories.map(cat => (
          <button
            key={cat.id}
            onClick={() => setSelectedFilterCategory(cat.id)}
            className={`px-4 py-1.5 rounded-full whitespace-nowrap text-sm font-bold transition-colors`}
            style={{
              backgroundColor: selectedFilterCategory === cat.id ? cat.color : `${cat.color}20`,
              color: selectedFilterCategory === cat.id ? '#fff' : cat.color
            }}
            onDoubleClick={() => { setCategoryToEdit(cat); setIsCategoryModalOpen(true); }}
          >
            {cat.name}
          </button>
        ))}
        <button
          onClick={() => { setCategoryToEdit(null); setIsCategoryModalOpen(true); }}
          className="px-3 py-1.5 rounded-full whitespace-nowrap text-sm font-bold transition-colors bg-primary-100 text-primary-600 hover:bg-primary-200 flex items-center justify-center"
        >
          <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add
        </button>
      </div>

      <div className="relative mb-6 shrink-0">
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

      <div className="flex-1 overflow-y-auto min-h-0 relative" ref={parentRef}>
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
              const isSelected = selectedProductIds.has(product?.id);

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
                    <div
                      onPointerDown={() => handlePointerDown(product.id)}
                      onPointerUp={handlePointerUp}
                      onPointerLeave={handlePointerUp}
                      className={`bg-white rounded-2xl shadow-sm border p-5 space-y-3 overflow-hidden flex flex-col transition-all duration-200 cursor-pointer ${isSelected ? 'border-primary-500 ring-2 ring-primary-200 bg-primary-50' : 'border-slate-100 hover:border-slate-300'}`}
                    >
                      {/* Header */}
                      <div className="flex justify-between items-start">
                        <div className="flex items-start gap-3">
                          {isSelectMode && (
                            <div className={`mt-1 flex-shrink-0 w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${isSelected ? 'bg-primary-500 border-primary-500' : 'border-slate-300 bg-white'}`}>
                              {isSelected && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                            </div>
                          )}
                          <div>
                            <h3 className="font-bold text-slate-800 text-lg leading-tight">{product.name}</h3>
                            <div className="flex items-center gap-2 mt-1">
                              {product.code && <span className="text-xs text-slate-400 font-mono">{product.code}</span>}
                              {product.categoryId && (
                                <span
                                  className="text-[10px] px-2 py-0.5 rounded-full font-bold"
                                  style={{
                                    backgroundColor: `${categories.find(c => c.id === product.categoryId)?.color || '#94a3b8'}20`,
                                    color: categories.find(c => c.id === product.categoryId)?.color || '#94a3b8'
                                  }}
                                >
                                  {categories.find(c => c.id === product.categoryId)?.name || 'Unknown'}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right shrink-0 ml-2">
                          <p className="text-[10px] text-slate-500 uppercase tracking-wide font-bold">Total Qty</p>
                          <p className="font-bold text-primary-600 text-lg leading-none mt-1">{product.totalQuantity}</p>
                        </div>
                      </div>

                      {/* Price History */}
                      {(product.history && product.history.length > 0) && (
                        <div className="mt-auto pt-3 border-t border-slate-100 space-y-2">
                          <p className="text-xs font-semibold text-slate-500 uppercase">Purchase History</p>
                          <div className="space-y-1.5 flex flex-col gap-1 max-h-[150px] overflow-y-auto hide-scrollbar">
                            {product.history.map((historyItem, idx) => (
                              <div key={idx} className={`flex justify-between items-center p-2 rounded-lg text-sm shrink-0 ${isSelected ? 'bg-white/50 border-primary-100' : 'bg-slate-50 border border-slate-100'}`}>
                                <div className="flex items-center gap-3">
                                  <span className="text-slate-500 text-[10px] font-mono">{historyItem.date}</span>
                                  <span className="text-slate-700 font-medium text-xs">Qty: {historyItem.quantity}</span>
                                </div>
                                <span className="font-bold text-slate-800 text-xs">₹{historyItem.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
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

      {/* Bottom Snap Carousel */}
      {isSelectMode && (
        <div className="absolute bottom-20 left-0 right-0 z-40 animate-in slide-in-from-bottom-4 fade-in duration-200">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex overflow-x-auto hide-scrollbar items-center pb-3 pt-1"
            style={{
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {/* Left spacer to allow first pill to center */}
            <div className="shrink-0" style={{ width: 'calc(50% - 60px)' }} />
            {carouselOptions.map((opt, idx) => {
              const isCentered = idx === centeredCarouselIndex;
              const isNone = opt.id === null;
              return (
                <button
                  key={opt.id ?? 'none'}
                  onClick={() => { if (isCentered) handleBulkAssign(opt.id); }}
                  className={`shrink-0 mx-2 px-6 py-2.5 rounded-full whitespace-nowrap text-sm font-bold transition-all duration-300 ${isCentered ? 'scale-110 shadow-lg' : 'scale-90 shadow-sm'}`}
                  style={{
                    scrollSnapAlign: 'center',
                    opacity: isCentered ? 1 : 0.35,
                    backgroundColor: isNone ? '#fff' : opt.color,
                    color: isNone ? '#64748b' : '#fff',
                    border: isNone ? '2px solid #e2e8f0' : '2px solid transparent',
                  }}
                >
                  {opt.name}
                </button>
              );
            })}
            {/* Right spacer to allow last pill to center */}
            <div className="shrink-0" style={{ width: 'calc(50% - 60px)' }} />
          </div>
          {/* Tap hint */}
          <p className="text-center text-[10px] text-slate-400 font-medium -mt-1 mb-1">tap center pill to assign</p>
        </div>
      )}

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categoryToEdit={categoryToEdit}
        onSaved={fetchCategories}
      />
    </div>
  );
};

export default ProductListView;
