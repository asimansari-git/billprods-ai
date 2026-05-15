import React, { useState, useEffect } from 'react';
import * as API from '../services/apiService';
import { ProductCategory, CategoryKeyword } from '../types';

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
        // Update basic info
        await API.updateCategory(categoryToEdit.id, { name, color });
        
        // Handle keywords diff (naive approach: wait, API has add/delete keyword, 
        // but since we don't have a bulk update for keywords, let's just use the ones we have. 
        // For simplicity in edit mode, if they want to manage keywords, they can do it.
        // Actually, the API has /keywords endpoints.
        // To keep it simple, if editing, we might need to delete all and add new, or diff.
        // Let's do a simple diff.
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
        // Create new
        await API.createCategory({ name, color, keywords });
      }
      onSaved();
      onClose();
    } catch (e) {
      console.error("Failed to save category", e);
      alert("Failed to save category");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-xl w-full max-w-md overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-800">{categoryToEdit ? 'Edit Category' : 'New Category'}</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          {/* Name */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Category Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Back Panel"
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
            />
          </div>

          {/* Color Picker */}
          <div className="space-y-2">
            <label className="text-sm font-bold text-slate-700">Color Tag</label>
            <div className="flex gap-3 flex-wrap">
              {COLORS.map(c => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-transform ${color === c ? 'scale-110 ring-2 ring-offset-2 ring-slate-800' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }}
                >
                  {color === c && (
                    <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Keywords */}
          <div className="space-y-3">
            <label className="text-sm font-bold text-slate-700">Auto-Tag Keywords</label>
            <p className="text-xs text-slate-500">Products containing these words will be automatically assigned to this category.</p>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
                placeholder="e.g., Glass Matt"
                className="flex-1 px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm text-slate-800"
              />
              <button 
                onClick={handleAddKeyword}
                className="px-4 py-2 bg-slate-800 text-white rounded-xl text-sm font-bold hover:bg-slate-700 transition-colors"
              >
                Add
              </button>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {keywords.map(kw => (
                <div key={kw} className="flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                  <span className="text-sm font-medium text-slate-700">{kw}</span>
                  <button onClick={() => removeKeyword(kw)} className="text-slate-400 hover:text-red-500 ml-1">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              {keywords.length === 0 && (
                <span className="text-sm text-slate-400 italic">No keywords added yet.</span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-slate-100 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 py-3 px-4 bg-slate-100 text-slate-700 font-bold rounded-xl hover:bg-slate-200 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            disabled={!name.trim() || isSaving}
            className="flex-1 py-3 px-4 bg-primary-600 text-white font-bold rounded-xl shadow-lg shadow-primary-500/30 hover:bg-primary-700 transition-all disabled:opacity-50 flex justify-center items-center"
          >
            {isSaving ? (
               <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                 <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                 <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
               </svg>
            ) : 'Save Category'}
          </button>
        </div>
      </div>
    </div>
  );
};
