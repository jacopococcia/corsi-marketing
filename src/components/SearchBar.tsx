import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';

interface SearchBarProps {
  value?: string;
  onChange?: (val: string) => void;
  onSubmit?: (val: string) => void;
  placeholder?: string;
  buttonLabel?: string;
  id?: string;
  debounceMs?: number;
}

export function SearchBar({
  value = '',
  onChange,
  onSubmit,
  placeholder = 'Cerca corsi, argomenti, strumenti (es. SEO, Google Ads, copywriting)...',
  buttonLabel = 'Cerca',
  id = 'ricerca-corsi',
  debounceMs = 250,
}: SearchBarProps) {
  const [localVal, setLocalVal] = useState(value);

  useEffect(() => {
    setLocalVal(value);
  }, [value]);

  useEffect(() => {
    if (!onChange) return;
    const handle = window.setTimeout(() => {
      if (localVal !== value) {
        onChange(localVal);
      }
    }, debounceMs);
    return () => window.clearTimeout(handle);
  }, [localVal, value, onChange, debounceMs]);

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (onChange) onChange(localVal);
    if (onSubmit) onSubmit(localVal.trim());
  }

  return (
    <form onSubmit={handleFormSubmit} role="search" className="w-full">
      <label htmlFor={id} className="sr-only">
        Cerca corsi o manuali di digital marketing
      </label>
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id={id}
            type="search"
            value={localVal}
            onChange={(e) => setLocalVal(e.target.value)}
            placeholder={placeholder}
            className="w-full min-h-[46px] pl-10 pr-10 py-2.5 text-base sm:text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder:text-[#64748B] focus:border-[#0369A1]"
          />
          {localVal && (
            <button
              type="button"
              onClick={() => {
                setLocalVal('');
                if (onChange) onChange('');
              }}
              aria-label="Cancella ricerca"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#64748B] hover:text-[#0F172A]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 min-h-[46px] text-sm font-semibold text-white bg-[#0369A1] hover:bg-[#075985] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {buttonLabel}
        </button>
      </div>
    </form>
  );
}
