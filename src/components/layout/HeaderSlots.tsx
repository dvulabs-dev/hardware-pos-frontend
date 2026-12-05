import React, { createContext, useContext, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Search, X } from 'lucide-react';

/** DOM nodes in the top header that the active screen can render into. */
export const HeaderSlotsContext = createContext<{
  search: HTMLElement | null;
  actions: HTMLElement | null;
}>({ search: null, actions: null });

export const HeaderActions: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { actions } = useContext(HeaderSlotsContext);
  return actions ? createPortal(children, actions) : null;
};

interface HeaderSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  inputRef?: React.MutableRefObject<HTMLInputElement | null>;
  onKeyDown?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
}

export const HeaderSearch: React.FC<HeaderSearchProps> = ({
  value,
  onChange,
  placeholder,
  inputRef,
  onKeyDown,
}) => {
  const { search } = useContext(HeaderSlotsContext);
  const localRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        localRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  if (!search) return null;

  return createPortal(
    <div className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        ref={(node) => {
          localRef.current = node;
          if (inputRef) inputRef.current = node;
        }}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label={placeholder}
        className="min-h-[46px] w-full rounded-xl border border-slate-200 bg-white pl-10 pr-10 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 xl:pr-16"
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          aria-label="Clear search"
        >
          <X className="h-4 w-4" />
        </button>
      ) : (
        <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md bg-slate-100 px-2 py-0.5 font-sans text-[11px] font-semibold text-slate-500 xl:block">
          Ctrl K
        </kbd>
      )}
    </div>,
    search
  );
};
