import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { CheckCircle, AlertCircle, Info, X, Trash2, HelpCircle } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

export interface ConfirmModalOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
  showConfirm: (options: ConfirmModalOptions | string) => Promise<boolean>;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmModalOptions;
    resolve: (value: boolean) => void;
  } | null>(null);

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, 3500);
  }, [removeToast]);

  const showConfirm = useCallback((options: ConfirmModalOptions | string): Promise<boolean> => {
    const parsedOptions: ConfirmModalOptions = typeof options === 'string'
      ? {
          title: 'Confirm Action',
          message: options,
          isDestructive: options.toLowerCase().includes('delete') ||
                         options.toLowerCase().includes('sign out') ||
                         options.toLowerCase().includes('logout') ||
                         options.toLowerCase().includes('overwrite')
        }
      : options;

    return new Promise<boolean>((resolve) => {
      setConfirmState({
        options: parsedOptions,
        resolve: (val: boolean) => {
          setConfirmState(null);
          resolve(val);
        }
      });
    });
  }, []);

  const handleConfirm = () => {
    if (confirmState) {
      confirmState.resolve(true);
    }
  };

  const handleCancel = () => {
    if (confirmState) {
      confirmState.resolve(false);
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, showConfirm }}>
      {children}

      {/* Floating Toast Container */}
      <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 max-w-sm w-full px-4 pointer-events-none">
        {toasts.map(toast => {
          const isSuccess = toast.type === 'success';
          const isError = toast.type === 'error';
          
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto w-full bg-white/95 backdrop-blur-md border shadow-lg rounded-2xl p-3 flex items-start gap-3 text-xs sm:text-sm font-medium transition-all animate-in fade-in slide-in-from-top-3 duration-200 ${
                isSuccess
                  ? 'border-emerald-200 text-slate-800 shadow-emerald-500/10'
                  : isError
                  ? 'border-red-200 text-slate-800 shadow-red-500/10'
                  : 'border-blue-200 text-slate-800 shadow-blue-500/10'
              }`}
            >
              <div className="shrink-0 mt-0.5">
                {isSuccess ? (
                  <div className="w-6 h-6 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                    <CheckCircle className="w-4 h-4" />
                  </div>
                ) : isError ? (
                  <div className="w-6 h-6 rounded-xl bg-red-50 text-red-600 flex items-center justify-center border border-red-100">
                    <AlertCircle className="w-4 h-4" />
                  </div>
                ) : (
                  <div className="w-6 h-6 rounded-xl bg-blue-50 text-primary-600 flex items-center justify-center border border-blue-100">
                    <Info className="w-4 h-4" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <p className="text-slate-800 text-xs sm:text-sm leading-snug break-words whitespace-pre-line">
                  {toast.message}
                </p>
              </div>

              <button
                onClick={() => removeToast(toast.id)}
                className="shrink-0 text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors"
                aria-label="Dismiss toast"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Confirmation Modal */}
      {confirmState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-100 max-w-sm w-full space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${
                confirmState.options.isDestructive
                  ? 'bg-red-50 text-red-600 border-red-100/80'
                  : 'bg-blue-50 text-primary-600 border-blue-100/80'
              }`}>
                {confirmState.options.isDestructive ? (
                  <Trash2 className="w-5 h-5" />
                ) : (
                  <HelpCircle className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm sm:text-base leading-tight">
                  {confirmState.options.title || 'Confirm Action'}
                </h3>
                <p className="text-[11px] text-slate-400">Please review before continuing</p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {confirmState.options.message}
            </p>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCancel}
                className="flex-1 py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition-colors"
              >
                {confirmState.options.cancelText || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className={`flex-1 py-2.5 px-4 text-white font-semibold text-xs rounded-xl shadow-xs transition-all active:scale-95 ${
                  confirmState.options.isDestructive
                    ? 'bg-red-600 hover:bg-red-700'
                    : 'bg-primary-600 hover:bg-primary-700'
                }`}
              >
                {confirmState.options.confirmText || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = (): ToastContextType => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
