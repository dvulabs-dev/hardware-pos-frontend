import React, { useState } from 'react';
import { Bell, Menu } from 'lucide-react';
import { Product } from '../../types';
import { formatQtyWithUnit } from '../../utils/format';

interface TopBarProps {
  title: string;
  subtitle: string;
  lowStock: Product[];
  onToggleMenu: () => void;
  searchRef: (node: HTMLDivElement | null) => void;
  actionsRef: (node: HTMLDivElement | null) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  title,
  subtitle,
  lowStock,
  onToggleMenu,
  searchRef,
  actionsRef,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);

  return (
    <header className="flex flex-wrap items-center gap-x-3 gap-y-2 py-4">
      <button
        type="button"
        onClick={onToggleMenu}
        className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 md:hidden xl:flex"
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </button>
      <div className="min-w-0 flex-1">
        <h1 className="text-base font-bold text-slate-900 sm:text-lg">{title}</h1>
        <p className="text-xs text-slate-500 md:truncate">{subtitle}</p>
      </div>

      <div ref={searchRef} className="order-last w-full empty:hidden md:order-none md:w-60 lg:w-72 xl:w-80" />

      <div className="flex items-center gap-1">
        <div className="relative">
          <button
            type="button"
            onClick={() => setAlertsOpen((open) => !open)}
            aria-expanded={alertsOpen}
            aria-label={`Low stock alerts (${lowStock.length})`}
            className="relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100"
          >
            <Bell className="h-5 w-5" />
            {lowStock.length > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white">
                {lowStock.length}
              </span>
            )}
          </button>
          {alertsOpen && (
            <div className="absolute right-0 top-12 z-30 w-64 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
              <div className="mb-2 text-xs font-bold text-slate-900">Low stock</div>
              {lowStock.length === 0 ? (
                <p className="text-xs text-slate-500">All products are well stocked.</p>
              ) : (
                <ul className="max-h-72 space-y-1.5 overflow-y-auto">
                  {lowStock.map((p) => (
                    <li key={p.id} className="flex justify-between gap-2 text-xs">
                      <span className="text-slate-700">{p.name}</span>
                      <span className="font-semibold text-amber-700">
                        {formatQtyWithUnit(p.stock, p.unit)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
        <div ref={actionsRef} className="flex items-center empty:hidden" />
      </div>
    </header>
  );
};
