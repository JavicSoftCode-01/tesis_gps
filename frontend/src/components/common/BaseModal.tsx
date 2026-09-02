import React, { useEffect, useState, useCallback } from 'react';
import { X } from 'lucide-react';

export interface BaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  children: React.ReactNode;
  scrollable?: boolean;
}

const MAX_WIDTH_MAP = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-xl',
  '2xl': 'max-w-2xl',
  '3xl': 'max-w-3xl',
};

export const BaseModal: React.FC<BaseModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  icon,
  maxWidth = 'md',
  children,
  scrollable = false,
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [isAnimated, setIsAnimated] = useState(false);

  // Cierre animado interno para garantizar los 300ms de desvanecimiento
  const handleAnimatedClose = useCallback(() => {
    setIsAnimated(false);
    setTimeout(() => {
      onClose();
      setShouldRender(false);
    }, 300);
  }, [onClose]);

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;

    if (isOpen) {
      setShouldRender(true);
      timeoutId = setTimeout(() => {
        setIsAnimated(true);
      }, 20);
      document.body.style.overflow = 'hidden';
    } else if (shouldRender) {
      setIsAnimated(false);
      timeoutId = setTimeout(() => {
        setShouldRender(false);
      }, 300);
      document.body.style.overflow = 'unset';
    }

    return () => {
      clearTimeout(timeoutId);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, shouldRender]);

  if (!shouldRender) return null;

  const widthClass = MAX_WIDTH_MAP[maxWidth] || 'max-w-md';

  return (
    <div
      className={`fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 transition-all duration-300 ease-out ${
        isAnimated ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      aria-modal="true"
      role="dialog"
    >
      {/* Modal Card Container: 300ms idénticos tanto al aparecer como al desaparecer */}
      <div
        onClick={(e) => e.stopPropagation()}
        className={`bg-white rounded-3xl ${widthClass} w-full p-6 shadow-2xl border border-slate-100 space-y-5 flex flex-col transform transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          scrollable ? 'max-h-[90vh] overflow-y-auto custom-thin-scrollbar' : 'overflow-visible'
        } ${
          isAnimated
            ? 'opacity-100 scale-100 translate-y-0'
            : 'opacity-0 scale-95 translate-y-2 pointer-events-none'
        }`}
      >
        {/* Header Section */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            {icon && (
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center flex-shrink-0 border border-blue-100/80">
                {icon}
              </div>
            )}
            <div>
              <h3 className="font-bold text-slate-900 text-[1.1rem] leading-snug">{title}</h3>
              {subtitle && <p className="text-[0.85rem] text-slate-400 mt-0.5">{subtitle}</p>}
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnimatedClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer flex-shrink-0"
            aria-label="Cerrar modal"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Dynamic Modal Content (overflow-visible to prevent popover clipping) */}
        <div className={`flex-1 ${scrollable ? 'overflow-y-auto custom-thin-scrollbar -mx-1 px-1' : 'overflow-visible'}`}>
          {children}
        </div>
      </div>
    </div>
  );
};

export default BaseModal;
