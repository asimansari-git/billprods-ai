import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Product, ProductCategory } from '../types';
import * as API from '../services/apiService';
import { Loader2, Search, X, Plus, Package, Check, Tag, Store } from '../components/Icons';
import { useToast } from '../components/Toast';
import { useVirtualizer } from '@tanstack/react-virtual';
import { CategoryManagerModal } from '../components/CategoryManagerModal';

const ProductListView: React.FC = () => {
  const { showToast } = useToast();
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

  // Virtualizer setup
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

    if (
      lastItem.index >= filteredProducts.length - 1 &&
      hasNextPage &&
      !isFetchingNextPage
    ) {
      fetchNextPage();
    }
  }, [virtualItems, filteredProducts.length, hasNextPage, isFetchingNextPage, fetchNextPage]);

  const handlePointerDown = (productId: string | number) => {
    const idStr = String(productId);
    if (isSelectMode) {
      toggleSelection(idStr);
      return;
    }
    pressTimer.current = setTimeout(() => {
      setIsSelectMode(true);
      setSelectedProductIds(new Set([idStr]));
      if (window.navigator.vibrate) window.navigator.vibrate(50);
    }, 500);
  };

  const handlePointerUp = () => {
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
  };

  const toggleSelection = (productId: string | number) => {
    const idStr = String(productId);
    const newSet = new Set(selectedProductIds);
    if (newSet.has(idStr)) {
      newSet.delete(idStr);
      if (newSet.size === 0) setIsSelectMode(false);
    } else {
      newSet.add(idStr);
    }
    setSelectedProductIds(newSet);
  };

  const handleBulkAssign = async (categoryId: number | null) => {
    if (selectedProductIds.size === 0) return;
    try {
      const idsToUpdate = Array.from(selectedProductIds);
      const promises = idsToUpdate.map(id =>
        API.updateProduct(Number(id), { category_id: categoryId === null ? 0 : categoryId })
      );
      await Promise.all(promises);

      setProducts(prev => prev.map(p =>
        selectedProductIds.has(String(p.id)) || selectedProductIds.has(Number(p.id) as any)
          ? { ...p, categoryId: categoryId === null ? undefined : categoryId }
          : p
      ));

      setIsSelectMode(false);
      setSelectedProductIds(new Set());
      showToast('Category updated successfully', 'success');
    } catch (e) {
      console.error("Failed to assign category:", e);
      showToast("Failed to assign category", 'error');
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
    const parentRect = el.getBoundingClientRect();
    const parentCenter = parentRect.left + parentRect.width / 2;
    const buttons = el.querySelectorAll('button');
    let closestIdx = 0;
    let closestDist = Infinity;
    buttons.forEach((btn, idx) => {
      const rect = btn.getBoundingClientRect();
      const btnCenter = rect.left + rect.width / 2;
      const dist = Math.abs(parentCenter - btnCenter);
      if (dist < closestDist) {
        closestDist = dist;
        closestIdx = idx;
      }
    });
    setCenteredCarouselIndex(closestIdx);
  }, []);

  return (
    <div className="pb-24 px-4 sm:px-6 pt-6 h-screen flex flex-col bg-slate-50 relative">
      {/* Header row */}
      <div className="flex justify-between items-center mb-3 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">All Products</h1>
          <p className="text-xs text-slate-400">
            {filteredProducts.length} {filteredProducts.length === 1 ? 'item' : 'items'} tracked
          </p>
        </div>
        {isSelectMode && (
          <div className="flex items-center gap-2 animate-in fade-in duration-200">
            <span className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1 rounded-full border border-primary-200/80 shadow-2xs">
              {selectedProductIds.size} selected
            </span>
            <button
              onClick={() => { setIsSelectMode(false); setSelectedProductIds(new Set()); }}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 uppercase tracking-wider p-1.5 rounded-full hover:bg-slate-200/60 transition-colors"
              title="Exit selection mode"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Categories Top Bar */}
      <div className="flex overflow-x-auto hide-scrollbar gap-1.5 mb-3 shrink-0 pb-1">
        <button
          onClick={() => setSelectedFilterCategory('all')}
          className={`px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-bold transition-all ${
            selectedFilterCategory === 'all'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100'
          }`}
        >
          All
        </button>
        <button
          onClick={() => setSelectedFilterCategory('none')}
          className={`px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-bold transition-all ${
            selectedFilterCategory === 'none'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100'
          }`}
        >
          Uncategorized
        </button>
        {categories.map(cat => {
          const isActive = selectedFilterCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setSelectedFilterCategory(cat.id)}
              className="px-3.5 py-1 rounded-full whitespace-nowrap text-xs font-bold transition-all border"
              style={{
                backgroundColor: isActive ? cat.color : `${cat.color}15`,
                color: isActive ? '#fff' : cat.color,
                borderColor: isActive ? cat.color : `${cat.color}30`
              }}
              onDoubleClick={() => { setCategoryToEdit(cat); setIsCategoryModalOpen(true); }}
            >
              {cat.name}
            </button>
          );
        })}
        <button
          onClick={() => { setCategoryToEdit(null); setIsCategoryModalOpen(true); }}
          className="px-3 py-1 rounded-full whitespace-nowrap text-xs font-bold transition-all bg-primary-50 text-primary-600 hover:bg-primary-100 border border-primary-100 flex items-center gap-1 shadow-2xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Category</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="relative mb-3 shrink-0">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
        <input
          type="text"
          placeholder="Search by product name or code..."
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

      {/* Virtual Scroll Area */}
      <div className="flex-1 overflow-y-auto min-h-0 relative pr-0.5" ref={parentRef}>
        {isLoading ? (
          <div className="flex flex-col justify-center items-center py-16 text-slate-400 gap-2">
            <Loader2 className="animate-spin text-primary-500" size={28} />
            <span className="text-xs font-medium">Loading products...</span>
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-12 px-4 bg-white rounded-2xl border border-dashed border-slate-200/80 shadow-2xs">
            <div className="w-10 h-10 rounded-full bg-slate-50 flex items-center justify-center mx-auto mb-2 text-slate-400">
              <Package className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold text-slate-600">No products found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {searchTerm || selectedFilterCategory !== 'all'
                ? 'Try adjusting your search query or category filter.'
                : 'Scanned bills will automatically populate your product catalog.'}
            </p>
            {(searchTerm || selectedFilterCategory !== 'all') && (
              <button
                onClick={() => { setSearchTerm(''); setSelectedFilterCategory('all'); }}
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
              const isLoaderRow = virtualRow.index > filteredProducts.length - 1;
              const product = filteredProducts[virtualRow.index];
              const isSelected = product ? (selectedProductIds.has(String(product.id)) || selectedProductIds.has(product.id as any)) : false;
              const category = categories.find(c => c.id === product?.categoryId);

              return (
                <div
                  key={virtualRow.key}
                  className="absolute top-0 left-0 w-full"
                  style={{
                    transform: `translateY(${virtualRow.start}px)`,
                    paddingBottom: '12px'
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
                      className={`bg-white rounded-2xl shadow-xs border p-4 space-y-3 overflow-hidden flex flex-col transition-all duration-200 cursor-pointer ${
                        isSelected
                          ? 'border-primary-500 ring-2 ring-primary-200/70 bg-blue-50/40 shadow-sm'
                          : 'border-slate-100 hover:border-slate-200 hover:shadow-xs'
                      }`}
                    >
                      {/* Card Header */}
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex items-start gap-3 min-w-0">
                          {isSelectMode && (
                            <div className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-lg border flex items-center justify-center transition-colors ${
                              isSelected ? 'bg-primary-600 border-primary-600 text-white' : 'border-slate-300 bg-white'
                            }`}>
                              {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                            </div>
                          )}
                          <div className="min-w-0">
                            <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight truncate">
                              {product.name}
                            </h3>
                            <div className="flex flex-wrap items-center gap-1.5 mt-1">
                              {product.code && (
                                <span className="text-[10px] text-slate-500 font-mono bg-slate-100 px-1.5 py-0.5 rounded">
                                  {product.code}
                                </span>
                              )}
                              {category ? (
                                <span
                                  className="text-[10px] px-2 py-0.5 rounded-full font-bold border"
                                  style={{
                                    backgroundColor: `${category.color}15`,
                                    color: category.color,
                                    borderColor: `${category.color}30`
                                  }}
                                >
                                  {category.name}
                                </span>
                              ) : (
                                <span className="text-[10px] px-2 py-0.5 rounded-full font-medium text-slate-400 bg-slate-100/80">
                                  No category
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="inline-flex flex-col items-end">
                            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Qty</span>
                            <span className="font-extrabold text-primary-600 text-base leading-tight">
                              {product.totalQuantity}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Price History Timeline */}
                      {(product.history && product.history.length > 0) && (
                        <div className="mt-auto pt-2.5 border-t border-slate-100 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                            <span>Purchase History</span>
                            <span className="lowercase font-normal text-slate-400">{product.history.length} records</span>
                          </div>
                          <div className="space-y-1 max-h-[140px] overflow-y-auto hide-scrollbar">
                            {product.history.map((historyItem, idx) => (
                              <div
                                key={idx}
                                className={`flex justify-between items-center px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                                  isSelected ? 'bg-white/80 border border-blue-100' : 'bg-slate-50 border border-slate-100/80'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="text-slate-500 text-[11px] font-mono shrink-0">{historyItem.date}</span>
                                  {historyItem.merchantName && (
                                    <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-semibold text-slate-700 bg-slate-200/70 px-1.5 py-0.5 rounded-md truncate max-w-[100px] sm:max-w-[140px]">
                                      <Store className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                                      <span className="truncate">{historyItem.merchantName}</span>
                                    </span>
                                  )}
                                  <span className="text-slate-500 font-medium text-[11px] shrink-0">Qty: {historyItem.quantity}</span>
                                </div>
                                <span className="font-bold text-slate-900 text-xs shrink-0 ml-2">
                                  ₹{historyItem.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </span>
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

      {/* Bottom Snap Carousel for Bulk Assignment */}
      {isSelectMode && (
        <div className="absolute bottom-20 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-100 shadow-2xl py-3 animate-in slide-in-from-bottom-4 fade-in duration-200">
          <div
            ref={carouselRef}
            onScroll={handleCarouselScroll}
            className="flex overflow-x-auto hide-scrollbar items-center pb-2 pt-1"
            style={{
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {/* Left spacer to allow first pill to center (Firefox & Chromium cross-browser) */}
            <div className="shrink-0 h-1 pointer-events-none" style={{ flex: '0 0 calc(50% - 40px)', width: 'calc(50% - 40px)' }} />
            {carouselOptions.map((opt, idx) => {
              const isCentered = idx === centeredCarouselIndex;
              const isNone = opt.id === null;
              return (
                <button
                  key={opt.id ?? 'none'}
                  type="button"
                  onClick={() => handleBulkAssign(opt.id)}
                  className={`shrink-0 mx-1.5 px-5 py-2 rounded-full whitespace-nowrap text-xs font-bold transition-all duration-200 active:scale-95 cursor-pointer ${
                    isCentered ? 'scale-110 shadow-md ring-2 ring-slate-900/10 opacity-100' : 'scale-95 opacity-60 hover:opacity-100 shadow-2xs'
                  }`}
                  style={{
                    scrollSnapAlign: 'center',
                    backgroundColor: isNone ? '#fff' : opt.color,
                    color: isNone ? '#475569' : '#fff',
                    border: isNone ? '1.5px solid #cbd5e1' : '1.5px solid transparent',
                  }}
                >
                  {opt.name}
                </button>
              );
            })}
            {/* Right spacer to allow last pill to center (Firefox & Chromium cross-browser) */}
            <div className="shrink-0 h-1 pointer-events-none" style={{ flex: '0 0 55%', width: '55%' }} />
          </div>
          <p className="text-center text-[10px] text-slate-400 font-medium -mb-1">
            Tap any category to assign to {selectedProductIds.size} {selectedProductIds.size === 1 ? 'item' : 'items'}
          </p>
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
