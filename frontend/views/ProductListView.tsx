import React, { useState } from 'react';
import { Bill } from '../types';

interface ProductListViewProps {
  bills: Bill[];
}

const ProductListView: React.FC<ProductListViewProps> = ({ bills }) => {
  const [searchTerm, setSearchTerm] = useState('');

  const allProducts = bills.flatMap(b => b.products || []);

  const filteredProducts = allProducts.filter(product => 
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    (product.code && product.code.toLowerCase().includes(searchTerm.toLowerCase())) ||
    product.price.toString().includes(searchTerm)
  );

  return (
    <div className="pb-24 px-6 pt-12">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">All Products</h1>

      <div className="relative mb-6">
        <input 
          type="text" 
          placeholder="Search by name, code, or price..." 
          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-700 shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <svg className="w-5 h-5 text-slate-400 absolute left-3 top-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
        </svg>
      </div>

      <div className="space-y-4">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-slate-400">No products found.</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-100 divide-y divide-slate-50">
            {filteredProducts.map((product, idx) => (
              <div key={idx} className="p-4 flex justify-between items-center">
                <div>
                  <p className="font-bold text-slate-800">{product.name}</p>
                  <p className="text-xs text-slate-400 font-mono">{product.code || 'NO-CODE'}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-primary-600">${product.price.toFixed(2)}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Qty: {product.quantity}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default ProductListView;
