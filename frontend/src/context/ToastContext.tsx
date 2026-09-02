import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
  duration?: number;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType, duration?: number) => void;
  hideToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const hideToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = 'info', duration: number = 5000) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const newToast: ToastItem = { id, message, type, duration };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          hideToast(id);
        }, duration);
      }
    },
    [hideToast]
  );

  const getToastStyles = (type: ToastType) => {
    switch (type) {
      case 'success':
        return {
          icon: CheckCircle2,
          containerClass: 'bg-white border-emerald-200 text-emerald-950 shadow-emerald-500/10',
          iconClass: 'text-emerald-600 bg-emerald-50 border-emerald-200',
          progressClass: 'bg-emerald-500',
        };
      case 'error':
        return {
          icon: AlertCircle,
          containerClass: 'bg-white border-red-200 text-red-950 shadow-red-500/10',
          iconClass: 'text-red-600 bg-red-50 border-red-200',
          progressClass: 'bg-red-500',
        };
      case 'warning':
        return {
          icon: AlertTriangle,
          containerClass: 'bg-white border-amber-200 text-amber-950 shadow-amber-500/10',
          iconClass: 'text-amber-600 bg-amber-50 border-amber-200',
          progressClass: 'bg-amber-500',
        };
      case 'info':
      default:
        return {
          icon: Info,
          containerClass: 'bg-white border-blue-200 text-slate-900 shadow-blue-500/10',
          iconClass: 'text-blue-600 bg-blue-50 border-blue-200',
          progressClass: 'bg-blue-500',
        };
    }
  };

  return (
    <ToastContext.Provider value={{ showToast, hideToast }}>
      {children}

      {/* Floating Global Toast Container (Top-Right) */}
      <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-2.5 max-w-md w-full pointer-events-none p-2">
        {toasts.map((toast) => {
          const config = getToastStyles(toast.type);
          const IconComponent = config.icon;

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-2xl border shadow-xl backdrop-blur-md animate-in slide-in-from-top-3 fade-in duration-200 transition-all ${config.containerClass}`}
            >
              <div className={`p-2 rounded-xl border flex-shrink-0 ${config.iconClass}`}>
                <IconComponent className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="flex-1 pt-0.5">
                <p className="text-[0.875rem] font-semibold leading-snug">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => hideToast(toast.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer flex-shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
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
