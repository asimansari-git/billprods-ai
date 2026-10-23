import React, { useState, useRef, useEffect } from 'react';
import { Camera, X, Loader2, FileText, File as FileIcon, Trash2 } from './Icons';
import { fileToGenerativePart } from '../services/geminiService';
import * as API from '../services/apiService';
import { SharedFilePayload } from '../hooks/useShareTarget';
import { useToast } from './Toast';

interface AddBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  sharedFiles?: SharedFilePayload | null;
}

const resizeImage = (base64Str: string, maxWidth = 800): Promise<string> => {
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
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        resolve(base64Str);
      }
    };
    img.onerror = () => resolve(base64Str);
  });
};

const AddBillModal: React.FC<AddBillModalProps> = ({ isOpen, onClose, sharedFiles }) => {
  const { showToast } = useToast();
  const [filesData, setFilesData] = useState<{ base64: string, type: string, name: string }[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Auto-process files shared from the OS share sheet
  useEffect(() => {
    const processShared = async () => {
      if (!isOpen || !sharedFiles || sharedFiles.length === 0) return;
      try {
        const loadedFiles: {base64: string, type: string, name: string}[] = [];
        for (const file of sharedFiles) {
          try {
            const base64Data = await fileToGenerativePart(file);
            loadedFiles.push({
              base64: `data:${file.type};base64,${base64Data}`,
              type: file.type,
              name: file.name
            });
          } catch (error) {
            console.error("Failed to load shared file", file.name, error);
          }
        }
        setFilesData(prev => [...prev, ...loadedFiles]);
      } catch (err: any) {
        showToast(err.message || 'Failed to prepare shared files.', 'error');
      }
    };
    processShared();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedFiles, isOpen]);

  if (!isOpen) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      
      const loadedFiles: {base64: string, type: string, name: string}[] = [];
      for (const file of newFiles) {
        try {
          const base64Data = await fileToGenerativePart(file);
          loadedFiles.push({
            base64: `data:${file.type};base64,${base64Data}`,
            type: file.type,
            name: file.name
          });
        } catch (error) {
          console.error("Failed to load file", file.name, error);
        }
      }
      setFilesData(prev => [...prev, ...loadedFiles]);
      if (fileInputRef.current) {
         fileInputRef.current.value = "";
      }
    }
  };

  const removeFile = (index: number) => {
    setFilesData(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmitBatch = async () => {
    if (filesData.length === 0) return;
    
    try {
      setIsSubmitting(true);
      const batchPayload = [];
      
      for (const fileData of filesData) {
        let finalImage = fileData.base64;
        if (fileData.type.startsWith('image/')) {
           finalImage = await resizeImage(finalImage);
        }
        batchPayload.push({
          filename: fileData.name,
          image_data: finalImage.split(',')[1] || finalImage, // send true base64 payload
          mime_type: fileData.type
        });
      }

      await API.batchScanBills(batchPayload);
      showToast("🚀 Bills queued for processing! We'll notify you when ready.", 'success');
      reset();
    } catch (error: any) {
      showToast("Failed to submit bills batch: " + error.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setFilesData([]);
    setIsSubmitting(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-4 sm:p-6 transition-opacity">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

        {/* Header */}
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h2 className="text-lg font-bold text-slate-800">
            Submit Bills
          </h2>
          <button onClick={reset} className="p-2 bg-slate-100 rounded-full hover:bg-slate-200">
            <X size={20} className="text-slate-600" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">

          <div className="flex flex-col items-center justify-center py-8 border-2 border-dashed border-slate-300 rounded-2xl bg-slate-50 hover:bg-slate-100 transition-colors relative">
            <input
              type="file"
              multiple
              accept="image/*,application/pdf,.docx"
              className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
              onChange={handleFileChange}
              ref={fileInputRef}
              disabled={isSubmitting}
            />
            <div className="bg-white p-4 rounded-full shadow-sm mb-4">
              <Camera size={32} className="text-primary-600" />
            </div>
            <p className="text-slate-600 font-medium">Capture or Upload More</p>
            <p className="text-slate-400 text-sm mt-1">Select multiple images</p>
          </div>

          <div className="space-y-3">
             {filesData.map((f, i) => (
               <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                 {f.type.startsWith('image/') ? (
                   <img src={f.base64} alt="Preview" className="w-12 h-12 object-cover rounded-lg" />
                 ) : f.type === 'application/pdf' ? (
                   <div className="w-12 h-12 bg-red-100 text-red-600 flex items-center justify-center rounded-lg">
                     <FileText size={24} />
                   </div>
                 ) : (
                   <div className="w-12 h-12 bg-blue-100 text-blue-600 flex items-center justify-center rounded-lg">
                     <FileIcon size={24} />
                   </div>
                 )}
                 <div className="flex-1 min-w-0">
                   <p className="text-sm font-medium text-slate-800 truncate">{f.name}</p>
                   <p className="text-xs text-slate-500 uppercase">{f.type.split('/')[1]}</p>
                 </div>
                 <button
                   onClick={() => removeFile(i)}
                   disabled={isSubmitting}
                   className="text-slate-400 hover:text-red-500 p-2"
                 >
                   <Trash2 size={16} />
                 </button>
               </div>
             ))}
          </div>
        </div>

        {/* Footer */}
        {filesData.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-white">
            <button
              onClick={handleSubmitBatch}
              disabled={isSubmitting}
              className="w-full flex justify-center items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white py-3.5 rounded-xl font-semibold shadow-lg shadow-primary-600/30 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Scheduling {filesData.length} Bills...
                </>
              ) : (
                `Process ${filesData.length} Bills`
              )}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default AddBillModal;
