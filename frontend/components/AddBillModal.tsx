import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, Check, Loader2, FileText, File as FileIcon, Plus, Trash2 } from './Icons';
import { fileToGenerativePart } from '../services/geminiService';
import * as API from '../services/apiService';
import { Bill, BillProduct } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { SharedFilePayload } from '../hooks/useShareTarget';

interface AddBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (bill: Bill) => void;
  /** When set, the modal auto-scans this file immediately on open. */
  sharedFile?: SharedFilePayload | null;
}

const resizeImage = (base64Str: string, maxWidth = 600): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement('canvas');
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height *= maxWidth / width;
        width = maxWidth;
      }

      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, width, height);
        // Use JPEG with 0.6 quality for good compression
        resolve(canvas.toDataURL('image/jpeg', 0.6));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
  });
};

const AddBillModal: React.FC<AddBillModalProps> = ({ isOpen, onClose, onSave, sharedFile }) => {
  const [fileData, setFileData] = useState<{ base64: string, type: string, name: string } | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [step, setStep] = useState<'upload' | 'review'>('upload');
  const [draftBill, setDraftBill] = useState<Partial<Bill>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-process a file shared from the OS share sheet
  useEffect(() => {
    if (!isOpen || !sharedFile) return;
    const processShared = async () => {
      try {
        setIsAnalyzing(true);
        const base64Data = await fileToGenerativePart(sharedFile);

        setFileData({
          base64: `data:${sharedFile.type};base64,${base64Data}`,
          type: sharedFile.type,
          name: sharedFile.name
        });

        const data = await API.scanBill(base64Data, sharedFile.type);
        setDraftBill(data);
        setStep('review');
      } catch (err: any) {
        alert(err.message || 'Failed to scan shared file.');
        setFileData(null);
      } finally {
        setIsAnalyzing(false);
      }
    };
    processShared();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedFile, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      try {
        setIsAnalyzing(true);
        const base64Data = await fileToGenerativePart(file);

        setFileData({
          base64: `data:${file.type};base64,${base64Data}`,
          type: file.type,
          name: file.name
        });

        // Analyze using Backend API
        const data = await API.scanBill(base64Data, file.type);

        setDraftBill(data);
        setStep('review');
      } catch (error: any) {
        alert(error.message);
        console.error(error);
        setFileData(null);
      } finally {
        setIsAnalyzing(false);
      }
    }
  };

  const handleSave = async () => {
    if (draftBill.merchantName && draftBill.totalAmount !== undefined) {
      try {
        setIsSaving(true);
        let finalImage = fileData?.type.startsWith('image/') ? fileData.base64 : undefined;

        // Resize image to save storage space
        if (finalImage) {
          finalImage = await resizeImage(finalImage);
        }

        const newBill: Bill = {
          id: uuidv4(),
          merchantName: draftBill.merchantName,
          date: draftBill.date || new Date().toISOString().split('T')[0],
          totalAmount: draftBill.totalAmount,
          currency: draftBill.currency || 'USD',
          category: draftBill.category || 'Other',
          description: draftBill.description || 'Scanned Bill',
          originalImage: finalImage,
          products: (draftBill.products || []).map(p => ({
            ...p,
            id: p.id || uuidv4()
          })) as BillProduct[],
          decimals: draftBill.decimals,
          mimeType: (draftBill as any).mime_type || fileData?.type
        };
        onSave(newBill);
        reset();
      } catch (error) {
        console.error("Error preparing bill for save:", error);
        alert("Failed to save bill.");
      } finally {
        setIsSaving(false);
      }
    }
  };

  const addProduct = () => {
    const newProduct: BillProduct = {
      id: uuidv4(),
      name: '',
      code: '',
      price: 0,
      quantity: 1
    };
    setDraftBill({
      ...draftBill,
      products: [...(draftBill.products || []), newProduct]
    });
  };

  const updateProduct = (index: number, field: keyof BillProduct, value: any) => {
    const updatedProducts = [...(draftBill.products || [])];
    updatedProducts[index] = { ...updatedProducts[index], [field]: value };
    setDraftBill({ ...draftBill, products: updatedProducts });
  };

  const removeProduct = (index: number) => {
    const updatedProducts = (draftBill.products || []).filter((_, i) => i !== index);
    setDraftBill({ ...draftBill, products: updatedProducts });
  };

  const reset = () => {
    setFileData(null);
    setStep('upload');
    setDraftBill({});
    setIsSaving(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 transition-opacity">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">
            {step === 'upload' ? 'Add Purchase Bill' : 'Review Details'}
          </h2>
          <button onClick={reset} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
            <X size={20} className="text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">

          {step === 'upload' && (
            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors relative">
              {isAnalyzing ? (
                <div className="text-center space-y-3">
                  <Loader2 className="animate-spin text-primary-600 mx-auto" size={48} />
                  <p className="text-slate-500 font-medium animate-pulse">Analyzing file...</p>
                </div>
              ) : (
                <>
                  <input
                    type="file"
                    accept="image/*,application/pdf,.docx"
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    onChange={handleFileChange}
                    ref={fileInputRef}
                  />
                  <div className="bg-white p-4 rounded-full shadow-sm mb-4">
                    <Camera size={32} className="text-primary-600" />
                  </div>
                  <p className="text-slate-600 font-medium">Tap to capture or upload</p>
                  <p className="text-slate-400 text-sm mt-1">Images, PDF, or DOCX</p>
                </>
              )}
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-6">
              {/* File Preview */}
              {fileData && (
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                  {fileData.type.startsWith('image/') ? (
                    <img src={fileData.base64} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                  ) : fileData.type === 'application/pdf' ? (
                    <div className="w-12 h-12 bg-red-100 text-red-600 flex items-center justify-center rounded-lg">
                      <FileText size={24} />
                    </div>
                  ) : (
                    <div className="w-12 h-12 bg-blue-100 text-blue-600 flex items-center justify-center rounded-lg">
                      <FileIcon size={24} />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{fileData.name}</p>
                    <p className="text-xs text-slate-500 uppercase">{fileData.type.split('/')[1]}</p>
                  </div>
                  <button
                    onClick={() => setStep('upload')}
                    className="text-xs text-primary-600 font-semibold hover:underline"
                  >
                    Change
                  </button>
                </div>
              )}

              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Merchant</label>
                    <input
                      type="text"
                      value={draftBill.merchantName || ''}
                      onChange={e => setDraftBill({ ...draftBill, merchantName: e.target.value })}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-800 font-semibold"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Total Amount</label>
                      <input
                        type="number"
                        value={draftBill.totalAmount || ''}
                        onChange={e => setDraftBill({ ...draftBill, totalAmount: parseFloat(e.target.value) })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-800 font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500 mb-1">Date</label>
                      <input
                        type="date"
                        value={draftBill.date || ''}
                        onChange={e => setDraftBill({ ...draftBill, date: e.target.value })}
                        className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-slate-800"
                      />
                    </div>
                  </div>
                </div>

                {/* Products Section */}
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <h3 className="text-sm font-bold text-slate-700">Products</h3>
                    <button
                      onClick={addProduct}
                      className="text-xs flex items-center gap-1 text-primary-600 font-bold hover:text-primary-700"
                    >
                      <Plus size={14} /> Add Item
                    </button>
                  </div>

                  <div className="space-y-3">
                    {(draftBill.products || []).map((product, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 relative group">
                        <button
                          onClick={() => removeProduct(idx)}
                          className="absolute top-2 right-2 p-1 text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 size={14} />
                        </button>
                        <input
                          type="text"
                          placeholder="Product Name"
                          value={product.name}
                          onChange={e => updateProduct(idx, 'name', e.target.value)}
                          className="w-full bg-transparent border-none p-0 focus:ring-0 text-sm font-bold text-slate-800 placeholder:text-slate-400"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Code</label>
                            <input
                              type="text"
                              value={product.code}
                              onChange={e => updateProduct(idx, 'code', e.target.value)}
                              className="w-full bg-transparent border-none p-0 focus:ring-0 text-xs text-slate-600"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Price</label>
                            <input
                              type="number"
                              value={product.price}
                              onChange={e => updateProduct(idx, 'price', parseFloat(e.target.value))}
                              className="w-full bg-transparent border-none p-0 focus:ring-0 text-xs text-slate-600"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Qty</label>
                            <input
                              type="number"
                              value={product.quantity}
                              onChange={e => updateProduct(idx, 'quantity', parseInt(e.target.value))}
                              className="w-full bg-transparent border-none p-0 focus:ring-0 text-xs text-slate-600"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                    {(draftBill.products || []).length === 0 && (
                      <p className="text-center py-4 text-slate-400 text-xs italic">No products extracted. Add them manually.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {step === 'review' && (
          <div className="p-4 bg-slate-50 border-t border-slate-200">
            <button
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-3.5 bg-primary-600 hover:bg-primary-700 text-white rounded-xl font-bold flex items-center justify-center gap-2 shadow-lg shadow-primary-500/30 active:scale-[0.98] transition-all disabled:opacity-70 disabled:active:scale-100"
            >
              {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Check size={20} />}
              {isSaving ? 'Saving...' : 'Save Purchase Bill'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default AddBillModal;
