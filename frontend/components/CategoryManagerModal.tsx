import React, { useState, useEffect } from 'react';
import * as API from '../services/apiService';
import { ProductCategory, CategoryKeyword } from '../types';
import { X, Plus, Trash2, Check, Loader2, Tag } from './Icons';
import { useToast } from './Toast';

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved: () => void;
  categoryToEdit?: ProductCategory | null;
}

const COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#14B8A6'
];

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({ isOpen, onClose, onSaved, categoryToEdit }) => {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [keywords, setKeywords] = useState<string[]>([]);
  const [newKeyword, setNewKeyword] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (categoryToEdit) {
      setName(categoryToEdit.name);
      setColor(categoryToEdit.color);
      setKeywords(categoryToEdit.keywords?.map(k => k.keyword) || []);
    } else {
      setName('');
      setColor(COLORS[0]);
      setKeywords([]);
    }
  }, [categoryToEdit, isOpen]);

  if (!isOpen) return null;

  const handleAddKeyword = () => {
    if (newKeyword.trim() && !keywords.includes(newKeyword.trim())) {
      setKeywords([...keywords, newKeyword.trim()]);
      setNewKeyword('');
    }
  };

  const removeKeyword = (kw: string) => {
    setKeywords(keywords.filter(k => k !== kw));
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setIsSaving(true);
    try {
      if (categoryToEdit) {
        await API.updateCategory(categoryToEdit.id, { name, color });
        
        const oldKws = categoryToEdit.keywords?.map(k => k.keyword) || [];
        const toAdd = keywords.filter(k => !oldKws.includes(k));
        const toRemove = categoryToEdit.keywords?.filter(k => !keywords.includes(k.keyword)) || [];

        for (const kw of toAdd) {
          await API.addCategoryKeyword(categoryToEdit.id, kw);
        }
        for (const kw of toRemove) {
          await API.deleteCategoryKeyword(kw.id);
        }
      } else {
        await API.createCategory({ name, color, keywords });
      }
      showToast(categoryToEdit ? 'Category updated' : 'Category created', 'success');
      onSaved();
      onClose();
    } catch (e) {
      console.error("Failed to save category", e);
      showToast("Failed to save category", 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh] border border-slate-100">
        <div className="p-5 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-primary-600 flex items-center justify-center border border-blue-100/60">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 leading-tight">
                {categoryToEdit ? 'Edit Category' : 'New Category'}
              </h2>
              <p className="text-[11px] text-slate-400">Organize products and spending</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5 flex-1">
          {/* Name */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Category Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Groceries, Electronics"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200/80 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none text-xs sm:text-sm text-slate-800"
            />
          </div>

          {/* Color Picker */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Color Tag</label>
            <div className="flex gap-2.5 flex-wrap pt-0.5">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                    color === c ? 'scale-110 ring-2 ring-offset-2 ring-slate-800 shadow-xs' : 'hover:scale-105 opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  type="button"
                >
                  {color === c && <Check className="w-4 h-4 text-white stroke-[3]" />}
                </button>
              ))}
            </div>
          </div>

          {/* Keywords */}
          <div className="space-y-2">
            <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Auto-Tag Keywords</label>
            <p className="text-[11px] text-slate-400">Products with these keywords will automatically map to this category.</p>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
                placeholder="e.g., Milk, Apple, Battery"
                className="flex-1 px-3.5 py-2 bg-slate-50 border border-slate-200/80 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-xs sm:text-sm text-slate-800"
              />
              <button 
                onClick={handleAddKeyword}
                type="button"
                className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1.5">
              {keywords.map(kw => (
                <div key={kw} className="flex items-center gap-1 bg-slate-100/90 px-2.5 py-1 rounded-lg border border-slate-200/80 text-xs">
                  <span className="font-medium text-slate-700">{kw}</span>
                  <button onClick={() => removeKeyword(kw)} className="text-slate-400 hover:text-red-500 ml-0.5" type="button">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {keywords.length === 0 && (
                <span className="text-xs text-slate-400 italic">No keywords added yet.</span>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/50 flex gap-2.5">
          <button 
            onClick={onClose}
            type="button"
            className="flex-1 py-2.5 px-4 bg-white border border-slate-200/80 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 transition-colors shadow-2xs"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={!name.trim() || isSaving}
            type="button"
            className="flex-1 py-2.5 px-4 bg-primary-600 hover:bg-primary-700 active:scale-95 text-white font-semibold text-xs rounded-xl shadow-xs transition-all disabled:opacity-50 flex justify-center items-center gap-1.5"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-white" />
                <span>Saving...</span>
              </>
            ) : (
              'Save Category'
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
