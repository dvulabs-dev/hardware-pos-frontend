import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Boxes,
  ChartColumn,
  FileText,
  House,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
} from 'lucide-react';
import { BillDraft, NavTab, PosState, PrintDocument, Quotation, Role } from './types';
import {
  emptyDraft,
  getActiveUser,
  isLowStock,
  recordWarrantyClaim,
  switchActiveRole,
  updateShopSettings,
} from './store/posEngine';
import { loadPosState, resetPosState, savePosState } from './store/storage';
import { ConfirmModal } from './components/ConfirmModal';
import { PrintRoot } from './components/PrintViews';
import { SettingsView } from './components/SettingsView';
import { WarrantiesView } from './components/WarrantiesView';
import { HeaderSlotsContext } from './components/layout/HeaderSlots';
import { NavItem, Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { Run } from './components/ui';
import { BillingView } from './components/views/BillingView';
import { BillsView } from './components/views/BillsView';
import { CustomersView } from './components/views/CustomersView';
import { HomeView } from './components/views/HomeView';
import { ProductsView } from './components/views/ProductsView';
import { QuotesView } from './components/views/QuotesView';
import { ReportsView } from './components/views/ReportsView';
import { SuppliersView } from './components/views/SuppliersView';

const ROLE_TABS: Record<Role, NavTab[]> = {
  Cashier: ['home', 'sell', 'sales', 'quotes', 'warranties', 'customers'],
  'Stock Clerk': ['home', 'inventory', 'suppliers'],
  Owner: ['home', 'sell', 'sales', 'quotes', 'warranties', 'inventory', 'suppliers', 'customers', 'reports', 'settings'],
};

const PAGES: Record<NavTab, Omit<NavItem, 'tab'> & { subtitle: string }> = {
  home: { label: 'Home', short: 'Home', icon: House, group: '', subtitle: 'Choose what you want to do.' },
  sell: { label: 'New bill', short: 'New bill', icon: ShoppingCart, group: 'Counter', subtitle: 'Tap items, check the bill, take payment.' },
  sales: { label: 'Bills & returns', short: 'Bills', icon: Receipt, group: 'Counter', subtitle: 'Reprint a bill or take goods back.' },
  quotes: { label: 'Quotations', short: 'Quotes', icon: FileText, group: 'Counter', subtitle: 'Price estimates for customers.' },
  warranties: { label: 'Warranties', short: 'Warranty', icon: ShieldCheck, group: 'Counter', subtitle: 'Look up serial numbers and record claims.' },
  inventory: { label: 'Products & stock', short: 'Stock', icon: Boxes, group: 'Stock', subtitle: 'Prices, pictures, stock levels and labels.' },
  suppliers: { label: 'Suppliers', short: 'Suppliers', icon: Truck, group: 'Stock', subtitle: 'Who you buy from and what to reorder.' },
  customers: { label: 'Customers', short: 'Customers', icon: Users, group: 'Business', subtitle: 'Credit accounts and payments.' },
  reports: { label: 'Reports', short: 'Reports', icon: ChartColumn, group: 'Business', subtitle: 'Sales, profit, cash and expenses.' },
  settings: { label: 'Settings', short: 'Settings', icon: Settings, group: 'Business', subtitle: 'Shop details, receipts and users.' },
};

export function App() {
  const [state, setState] = useState<PosState>(() => loadPosState());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [draft, setDraft] = useState<BillDraft>(emptyDraft);
  const [printDoc, setPrintDoc] = useState<PrintDocument>(null);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(true);
  const [searchSlot, setSearchSlot] = useState<HTMLDivElement | null>(null);
  const [actionsSlot, setActionsSlot] = useState<HTMLDivElement | null>(null);
  const headerSlots = useMemo(() => ({ search: searchSlot, actions: actionsSlot }), [searchSlot, actionsSlot]);

  // Engine actions run against the newest state and report their outcome immediately.
  const stateRef = useRef(state);
  stateRef.current = state;
  const run: Run = (action) => {
    const result = action(stateRef.current);
    if (!result.error) {
      stateRef.current = result.nextState;
      setState(result.nextState);
    }
    return result;
  };
  const apply = (change: (s: PosState) => PosState) => run((s) => ({ nextState: change(s) }));

  useEffect(() => {
    savePosState(state);
  }, [state]);

  // Print once the document (including barcode SVGs) has rendered.
  useEffect(() => {
    if (!printDoc) return;
    const timer = window.setTimeout(() => window.print(), 100);
    return () => window.clearTimeout(timer);
  }, [printDoc]);

  useEffect(() => {
    const clear = () => setPrintDoc(null);
    window.addEventListener('afterprint', clear);
    return () => window.removeEventListener('afterprint', clear);
  }, []);

  const allowedTabs = ROLE_TABS[state.activeRole];
  const tab: NavTab = allowedTabs.includes(activeTab) ? activeTab : 'home';
  const user = getActiveUser(state);

  const go = (next: NavTab) => {
    setActiveTab(next);
    setMobileMenuOpen(false);
    window.scrollTo(0, 0);
  };

  const billQuote = (quote: Quotation) => {
    if (draft.cart.length > 0 && !window.confirm('Replace the bill now on screen with this quotation?')) return;
    setDraft({
      cart: quote.items.map((i) => {
        const needsSerial = state.products.find((p) => p.id === i.productId)?.requiresSerial;
        return {
          productId: i.productId,
          quantity: i.quantity,
          serialNumbers: needsSerial ? Array<string>(Math.floor(i.quantity)).fill('') : [],
        };
      }),
      customerId: quote.customerId || '',
      customerName: quote.customerId || quote.customerName === 'Walk-in Customer' ? '' : quote.customerName,
      discountValue: quote.discountLkr ? String(quote.discountLkr) : '',
      discountType: 'amount',
      quoteId: quote.id,
    });
    go('sell');
  };

  return (
    <HeaderSlotsContext.Provider value={headerSlots}>
      <div className="min-h-screen bg-[#f6f9f9] text-slate-900 no-print">
        <Sidebar
          shop={state.settings}
          items={allowedTabs.map((t) => ({ tab: t, ...PAGES[t] }))}
          currentTab={tab}
          activeRole={state.activeRole}
          activeUser={user}
          roleUsers={state.users.filter((u) => u.role === state.activeRole && u.active)}
          mobileOpen={mobileMenuOpen}
          desktopOpen={desktopMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          onOpenMobile={() => setMobileMenuOpen(true)}
          onSelectTab={go}
          onSwitchRole={(role) => {
            apply((s) => switchActiveRole(s, role));
            go('home');
          }}
          onSwitchUser={(id) => apply((s) => switchActiveRole(s, s.activeRole, id))}
          onRequestReset={() => {
            setMobileMenuOpen(false);
            setResetConfirmOpen(true);
          }}
        />

        <div className={`px-3 sm:px-5 md:ml-[88px] md:px-3 lg:px-5 ${desktopMenuOpen ? 'xl:ml-60' : 'xl:ml-0'}`}>
          <div className="mx-auto max-w-7xl">
            <TopBar
              title={tab === 'home' ? `Hello, ${user.name.split(' ')[0]} 👋` : PAGES[tab].label}
              subtitle={PAGES[tab].subtitle}
              lowStock={state.products.filter(isLowStock)}
              onToggleMenu={() => {
                if (window.matchMedia('(min-width: 1280px)').matches) setDesktopMenuOpen((o) => !o);
                else setMobileMenuOpen(true);
              }}
              searchRef={setSearchSlot}
              actionsRef={setActionsSlot}
            />
            <main>
              {tab === 'home' && <HomeView state={state} allowedTabs={allowedTabs} onGo={go} />}
              {tab === 'sell' && (
                <BillingView
                  state={state}
                  run={run}
                  draft={draft}
                  setDraft={setDraft}
                  onPrintSale={(sale, kind) => setPrintDoc({ kind, sale })}
                />
              )}
              {tab === 'sales' && <BillsView state={state} run={run} onPrintSale={(sale, kind) => setPrintDoc({ kind, sale })} />}
              {tab === 'quotes' && <QuotesView state={state} onPrint={(quote) => setPrintDoc({ kind: 'quote', quote })} onBill={billQuote} />}
              {tab === 'inventory' && (
                <ProductsView state={state} run={run} onPrintLabels={(product, count) => setPrintDoc({ kind: 'labels', product, count })} />
              )}
              {tab === 'suppliers' && <SuppliersView state={state} run={run} />}
              {tab === 'customers' && <CustomersView state={state} run={run} />}
              {tab === 'reports' && <ReportsView state={state} run={run} />}
              {tab === 'warranties' && (
                <WarrantiesView state={state} onRecordClaim={(params) => run((s) => recordWarrantyClaim(s, params))} />
              )}
              {tab === 'settings' && (
                <SettingsView
                  state={state}
                  onSaveSettings={(settings) => apply((s) => updateShopSettings(s, settings))}
                  onAddUser={(name, role) =>
                    apply((s) => ({ ...s, users: [...s.users, { id: `user-${Date.now()}`, name, role, active: true }] }))
                  }
                  onToggleUser={(id) =>
                    apply((s) => ({ ...s, users: s.users.map((u) => (u.id === id ? { ...u, active: !u.active } : u)) }))
                  }
                  onDeleteUser={(id) => apply((s) => ({ ...s, users: s.users.filter((u) => u.id !== id) }))}
                  onRequestReset={() => setResetConfirmOpen(true)}
                />
              )}
            </main>
          </div>
        </div>
      </div>

      <PrintRoot printDoc={printDoc} />

      <ConfirmModal
        open={resetConfirmOpen}
        title="Reset demo data?"
        message="This erases all bills, stock changes, products, customers, suppliers, quotations, expenses and shop edits made in this browser, and restores the sample hardware shop."
        confirmLabel="Yes, reset demo data"
        onConfirm={() => {
          apply(() => resetPosState());
          setDraft(emptyDraft());
          setResetConfirmOpen(false);
          go('home');
        }}
        onCancel={() => setResetConfirmOpen(false)}
      />
    </HeaderSlotsContext.Provider>
  );
}

export default App;
