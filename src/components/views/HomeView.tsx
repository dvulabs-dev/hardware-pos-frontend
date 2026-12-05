import React from 'react';
import {
  BarChart3,
  Boxes,
  ChevronRight,
  ClipboardList,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { NavTab, PosState } from '../../types';
import { isLowStock, summarisePeriod } from '../../store/posEngine';
import { formatDateTime, formatLkr, formatQtyWithUnit, roundMoney } from '../../utils/format';
import { ProductArt } from '../ProductArt';
import { Button, cardClass, EmptyState, StatCard } from '../ui';

interface Shortcut {
  tab: NavTab;
  title: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
  badgeClass: string;
}

const SHORTCUTS: Shortcut[] = [
  {
    tab: 'sell',
    title: 'New bill',
    hint: 'Sell items to a customer',
    icon: ShoppingCart,
    badgeClass: 'bg-white/20 text-white ring-1 ring-white/25',
  },
  {
    tab: 'inventory',
    title: 'Products & stock',
    hint: 'Add items, receive deliveries',
    icon: Boxes,
    badgeClass: 'bg-gradient-to-br from-teal-500 to-emerald-600 text-white shadow-sm',
  },
  {
    tab: 'sales',
    title: 'Returns & reprints',
    hint: 'Find an old bill',
    icon: Receipt,
    badgeClass: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm',
  },
  {
    tab: 'customers',
    title: 'Customer credit',
    hint: 'Who owes money, take payments',
    icon: Users,
    badgeClass: 'bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm',
  },
  {
    tab: 'quotes',
    title: 'Quotations',
    hint: 'Price estimates for jobs',
    icon: ClipboardList,
    badgeClass: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-sm',
  },
  {
    tab: 'suppliers',
    title: 'Reorder from suppliers',
    hint: 'What to buy next',
    icon: Truck,
    badgeClass: 'bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-sm',
  },
  {
    tab: 'warranties',
    title: 'Warranty check',
    hint: 'Search a serial number',
    icon: ShieldCheck,
    badgeClass: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm',
  },
  {
    tab: 'reports',
    title: 'Reports',
    hint: 'Sales, profit and cash',
    icon: BarChart3,
    badgeClass: 'bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-sm',
  },
];

const Panel: React.FC<{
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}> = ({ title, action, onAction, children }) => (
  <section className={`${cardClass} p-4`}>
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="text-sm font-bold text-slate-900">{title}</h2>
      {action && (
        <button type="button" onClick={onAction} className="min-h-[36px] text-xs font-semibold text-teal-700 hover:underline">
          {action}
        </button>
      )}
    </div>
    {children}
  </section>
);

export const HomeView: React.FC<{
  state: PosState;
  allowedTabs: NavTab[];
  onGo: (tab: NavTab) => void;
}> = ({ state, allowedTabs, onGo }) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const today = summarisePeriod(state, startOfDay);
  const lowStock = state.products.filter(isLowStock).sort((a, b) => a.stock - b.stock);
  const owing = state.customers.filter((c) => c.balanceLkr > 0).sort((a, b) => b.balanceLkr - a.balanceLkr);
  const totalOwed = roundMoney(owing.reduce((sum, c) => sum + c.balanceLkr, 0));
  const can = (tab: NavTab) => allowedTabs.includes(tab);
  const showMoney = can('sell');

  return (
    <div className="space-y-5 pb-8">
      <section aria-label="What do you want to do?">
        <h2 className="mb-2.5 text-sm font-bold text-slate-900">What do you want to do?</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
          {SHORTCUTS.filter((s) => can(s.tab)).map((s) => {
            const main = s.tab === 'sell';
            const Icon = s.icon;
            return (
              <button
                key={s.tab}
                type="button"
                onClick={() => onGo(s.tab)}
                className={`group flex flex-col items-start gap-3 rounded-2xl p-4 text-left shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center md:flex-col md:items-start lg:flex-row lg:items-center ${
                  main
                    ? 'bg-gradient-to-br from-teal-600 to-teal-700 text-white'
                    : 'border border-slate-200/80 bg-white text-slate-900 hover:border-teal-400'
                }`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-150 group-hover:scale-105 ${s.badgeClass}`}
                >
                  <Icon className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-bold leading-tight">{s.title}</span>
                  <span className={`mt-0.5 block text-xs ${main ? 'text-teal-50' : 'text-slate-500'}`}>{s.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {showMoney && (
        <section aria-label="Today">
          <h2 className="mb-2 text-sm font-bold text-slate-900">Today</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Sales" value={formatLkr(today.netSalesLkr)} note={`${today.bills} bill${today.bills === 1 ? '' : 's'}, after returns`} />
            <StatCard label="Cash in drawer" value={formatLkr(today.cashInDrawerLkr)} note="From today's cash activity" />
            <StatCard label="Customers owe you" value={formatLkr(totalOwed)} note={`${owing.length} account${owing.length === 1 ? '' : 's'}`} />
            <StatCard label="Items to reorder" value={String(lowStock.length)} note="At or below reorder level" />
          </div>
        </section>
      )}

      <div className="grid gap-3 md:grid-cols-2 md:items-start lg:gap-4">
        <Panel
          title="Running low"
          action={can('suppliers') ? 'See reorder list' : undefined}
          onAction={() => onGo('suppliers')}
        >
          {lowStock.length === 0 ? (
            <EmptyState art="box" title="Stock looks good" hint="Nothing is at its reorder level." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                  <ProductArt product={p} className="h-11 w-11 shrink-0" />
                  <span className="min-w-0 flex-1 text-sm font-semibold text-slate-900">{p.name}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${p.stock <= 0 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-800'}`}>
                    {p.stock <= 0 ? 'Out of stock' : `${formatQtyWithUnit(p.stock, p.unit)} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        {showMoney && (
          <Panel title="Latest bills" action="All bills" onAction={() => onGo('sales')}>
            {state.sales.length === 0 ? (
              <EmptyState art="tape" title="No bills yet" hint="Completed sales appear here." />
            ) : (
              <ul className="divide-y divide-slate-100">
                {state.sales.slice(0, 5).map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900">
                        {s.invoiceNumber} · {s.customerName}
                      </span>
                      <span className="block text-xs text-slate-500">{formatDateTime(s.createdAt)}</span>
                    </span>
                    <span className="whitespace-nowrap text-sm font-bold text-slate-900">{formatLkr(s.totalLkr)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
      </div>

      {can('sell') && state.heldBills.length > 0 && (
        <Button variant="soft" className="w-full justify-between" onClick={() => onGo('sell')}>
          {state.heldBills.length} bill{state.heldBills.length === 1 ? '' : 's'} on hold. Open the billing screen to resume.
          <ChevronRight className="h-4 w-4" />
        </Button>
      )}
    </div>
  );
};
