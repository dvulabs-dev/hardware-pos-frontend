import React, { useState } from 'react';
import { Headphones, Menu, RotateCcw, X } from 'lucide-react';
import { DemoUser, NavTab, Role, ShopSnapshot } from '../../types';
import { ShopLogo } from '../ShopLogo';

export interface NavItem {
  tab: NavTab;
  label: string;
  /** Fits under the icon in the narrow tablet menu. */
  short: string;
  icon: React.FC<{ className?: string }>;
  group: string;
}

interface SidebarProps {
  shop: ShopSnapshot;
  items: NavItem[];
  currentTab: NavTab;
  activeRole: Role;
  activeUser: DemoUser;
  roleUsers: DemoUser[];
  mobileOpen: boolean;
  desktopOpen: boolean;
  onCloseMobile: () => void;
  onOpenMobile: () => void;
  onSelectTab: (tab: NavTab) => void;
  onSwitchRole: (role: Role) => void;
  onSwitchUser: (userId: string) => void;
  onRequestReset: () => void;
}

const ROLES: Role[] = ['Cashier', 'Stock Clerk', 'Owner'];

export const Sidebar: React.FC<SidebarProps> = ({
  shop,
  items,
  currentTab,
  activeRole,
  activeUser,
  roleUsers,
  mobileOpen,
  desktopOpen,
  onCloseMobile,
  onOpenMobile,
  onSelectTab,
  onSwitchRole,
  onSwitchUser,
  onRequestReset,
}) => {
  const [helpOpen, setHelpOpen] = useState(false);
  const initials = activeUser.name
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <>
      <nav
        aria-label="Tablet menu"
        className="fixed inset-y-0 left-0 z-30 hidden w-[88px] flex-col items-stretch gap-1 overflow-y-auto bg-teal-600 px-1.5 py-2 text-white [scrollbar-width:none] md:flex xl:hidden"
      >
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open full menu"
          className="flex min-h-[52px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-semibold hover:bg-white/15"
        >
          <Menu className="h-5 w-5" />
          Menu
        </button>
        {items.map(({ tab, label, short, icon: Icon }) => (
          <button
            key={tab}
            type="button"
            onClick={() => onSelectTab(tab)}
            aria-label={label}
            aria-current={currentTab === tab ? 'page' : undefined}
            className={`flex min-h-[56px] shrink-0 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-semibold leading-none ${
              currentTab === tab ? 'bg-white text-teal-700 shadow-sm' : 'text-white hover:bg-white/15'
            }`}
          >
            <Icon className="h-5 w-5" />
            {short}
          </button>
        ))}
      </nav>
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 xl:hidden" onClick={onCloseMobile} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-60 flex-col gap-4 overflow-y-auto bg-teal-600 p-3 text-white [scrollbar-color:rgba(255,255,255,0.35)_transparent] [scrollbar-width:thin] transition-[transform,visibility] duration-200 ${
          mobileOpen ? 'visible translate-x-0' : 'invisible -translate-x-full'
        } ${desktopOpen ? 'xl:visible xl:translate-x-0' : 'xl:invisible xl:-translate-x-full'}`}
      >
        <div className="flex items-center gap-2.5 px-1 pt-2">
          <div className="shrink-0 rounded-xl ring-2 ring-white/50">
            <ShopLogo shop={shop} size="md" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[15px] font-bold leading-tight">{shop.shopName}</div>
            <div className="text-[11px] font-medium text-teal-50">DVULabs Demo</div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 hover:bg-white/15 xl:hidden"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 pt-1" aria-label="Primary">
          {items.map(({ tab, label, icon: Icon, group }, index) => {
            const isActive = currentTab === tab;
            return (
              <React.Fragment key={tab}>
                {group && group !== items[index - 1]?.group && (
                  <div className="px-3.5 pt-3 text-[11px] font-bold uppercase tracking-wide text-teal-100">{group}</div>
                )}
              <button
                type="button"
                onClick={() => onSelectTab(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3.5 text-sm font-semibold transition ${
                  isActive ? 'bg-white text-teal-700 shadow-sm' : 'text-white hover:bg-white/15'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                {label}
              </button>
              </React.Fragment>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2.5">
          <label className="block rounded-xl bg-teal-700/60 p-2.5">
            <span className="block pb-1 text-[11px] font-semibold text-teal-50">Demo role</span>
            <select
              value={activeRole}
              onChange={(e) => onSwitchRole(e.target.value as Role)}
              className="min-h-[38px] w-full rounded-lg bg-white px-2 text-xs font-semibold text-teal-800"
            >
              {ROLES.map((role) => (
                <option key={role}>{role}</option>
              ))}
            </select>
          </label>

          <div className="rounded-xl border border-white/30">
            <button
              type="button"
              onClick={() => setHelpOpen((open) => !open)}
              aria-expanded={helpOpen}
              className="flex w-full items-center gap-3 p-3 text-left"
            >
              <Headphones className="h-5 w-5 shrink-0" />
              <span>
                <span className="block text-xs font-bold">Need help?</span>
                <span className="block text-[11px] text-teal-50">Quick tips</span>
              </span>
            </button>
            {helpOpen && (
              <ul className="list-disc space-y-1 pb-3 pl-7 pr-3 text-[11px] text-teal-50">
                <li>Selling: open New bill, tap items, press Take payment.</li>
                <li>Delivery arrived: Products &amp; stock, then Add stock.</li>
                <li>Goods brought back: Bills &amp; returns.</li>
              </ul>
            )}
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-teal-700/60 p-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-bold text-teal-700">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              {roleUsers.length > 1 ? (
                <select
                  aria-label="Active demo user"
                  value={activeUser.id}
                  onChange={(e) => onSwitchUser(e.target.value)}
                  className="w-full rounded-md bg-teal-700 text-xs font-bold text-white"
                >
                  {roleUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="truncate text-xs font-bold">{activeUser.name}</div>
              )}
              <div className="text-[11px] text-teal-50">{activeRole}</div>
            </div>
          </div>

          <button
            type="button"
            onClick={onRequestReset}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl text-xs font-semibold hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset demo data
          </button>
        </div>
      </aside>
    </>
  );
};
