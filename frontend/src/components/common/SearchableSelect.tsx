import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';

import { sanitizeSearchQuery } from '../../security/inputSanitizer';

export interface SearchableSelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badge?: React.ReactNode;
  keywords?: string[];
  disabled?: boolean;
}

interface SearchableSelectProps {
  options: SearchableSelectOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  className?: string;
  icon?: React.ElementType;
  dropdownPosition?: 'bottom' | 'top' | 'auto';
}

export const SearchableSelect: React.FC<SearchableSelectProps> = ({
  options,
  value,
  onChange,
  placeholder = '-- Seleccionar Opción --',
  searchPlaceholder = 'Buscar...',
  disabled = false,
  className = '',
  icon: Icon,
  dropdownPosition = 'auto',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [openUpwards, setOpenUpwards] = useState(dropdownPosition === 'top');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculate opening direction dynamically if set to 'auto'
  useEffect(() => {
    if (isOpen) {
      if (dropdownPosition === 'auto' && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        // If less than 240px space below and more space above, open upwards
        if (spaceBelow < 250 && rect.top > 250) {
          setOpenUpwards(true);
        } else {
          setOpenUpwards(false);
        }
      } else {
        setOpenUpwards(dropdownPosition === 'top');
      }

      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchQuery('');
    }
  }, [isOpen, dropdownPosition]);

  // Filter options based on query (checks label, sublabel, and custom keywords)
  const filteredOptions = options.filter((option) => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    const matchesLabel = option.label.toLowerCase().includes(query);
    const matchesSublabel = option.sublabel ? option.sublabel.toLowerCase().includes(query) : false;
    const matchesKeywords = option.keywords
      ? option.keywords.some((k) => k.toLowerCase().includes(query))
      : false;

    return matchesLabel || matchesSublabel || matchesKeywords;
  });

  const handleSelect = (option: SearchableSelectOption) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
  };

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {/* Dropdown Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-left transition-all duration-150 cursor-pointer ${
          isOpen
            ? 'ring-2 ring-blue-500/20 border-blue-500 bg-white shadow-xs'
            : 'hover:border-slate-300 hover:bg-slate-100/60'
        } ${disabled ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''}`}
      >
        <div className="flex items-center gap-2.5 overflow-hidden flex-1 pr-2">
          {Icon && <Icon className="w-4.5 h-4.5 text-blue-600 flex-shrink-0" />}
          {selectedOption ? (
            <div className="flex items-center justify-between w-full gap-2">
              <div className="flex items-baseline gap-2 truncate">
                <span className="font-bold text-slate-900 text-[0.9rem] truncate">{selectedOption.label}</span>
                {selectedOption.sublabel && (
                  <span className="font-mono text-xs text-slate-500 font-medium truncate">
                    {selectedOption.sublabel}
                  </span>
                )}
              </div>
              {selectedOption.badge && <div className="flex-shrink-0">{selectedOption.badge}</div>}
            </div>
          ) : (
            <span className="text-slate-400 text-[0.9rem] font-medium">{placeholder}</span>
          )}
        </div>
        <ChevronDown
          className={`w-4.5 h-4.5 text-slate-400 flex-shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-blue-600' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu Container with Integrated Search Bar */}
      {isOpen && (
        <div
          className={`absolute left-0 right-0 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 ${
            openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          {/* Integrated Search Bar */}
          <div className="p-2.5 border-b border-slate-100 bg-slate-50/80">
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder={searchPlaceholder}
                value={searchQuery}
                onChange={(e) => setSearchQuery(sanitizeSearchQuery(e.target.value, 60))}
                className="w-full pl-9 pr-8 py-2 text-[0.85rem] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-slate-800 placeholder:text-slate-400 font-medium shadow-2xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 p-0.5 text-slate-400 hover:text-slate-600 rounded-md transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Options List with Thin Scrollbar */}
          <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 custom-thin-scrollbar p-1">
            {filteredOptions.length === 0 ? (
              <div className="py-5 px-4 text-center text-slate-400 text-[0.85rem] font-medium">
                No se encontraron resultados para &quot;{searchQuery}&quot;
              </div>
            ) : (
              filteredOptions.map((option) => {
                const isSelected = option.value === value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={option.disabled}
                    onClick={() => handleSelect(option)}
                    className={`w-full px-3.5 py-2.5 rounded-xl flex items-center justify-between text-left transition-colors cursor-pointer my-0.5 ${
                      isSelected
                        ? 'bg-blue-50 text-blue-950 font-semibold'
                        : 'hover:bg-slate-50 text-slate-700'
                    } ${option.disabled ? 'opacity-50 cursor-not-allowed bg-slate-50/50' : ''}`}
                  >
                    <div className="space-y-0.5 flex-1 pr-2">
                      <div className="font-bold text-slate-900 text-[0.9rem] flex items-center gap-2">
                        {option.label}
                        {isSelected && <Check className="w-4 h-4 text-blue-600 flex-shrink-0" />}
                      </div>
                      {option.sublabel && (
                        <div className="font-mono text-xs text-slate-500">{option.sublabel}</div>
                      )}
                    </div>
                    {option.badge && <div className="flex-shrink-0">{option.badge}</div>}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SearchableSelect;
