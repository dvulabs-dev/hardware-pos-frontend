import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, CheckCircle2, FileText, Minus, PauseCircle, Plus, Printer, ShoppingCart, Trash2, X } from 'lucide-react';
import { BillDraft, PaymentMethod, PosState, Product, Sale } from '../../types';
import {
  addToCart,
  calculateCartTotal,
  calculateDiscount,
  completeSale,
  createQuotation,
  emptyDraft,
  holdBill,
  removeFromCart,
  removeHeldBill,
  setCartQuantity,
  updateCartSerial,
} from '../../store/posEngine';
import { resolveBarcodeOrSku } from '../../utils/barcode';
import { formatDateTime, formatLkr, formatQtyWithUnit, roundMoney, roundQty } from '../../utils/format';
import { BarcodeScannerModal } from '../BarcodeScannerModal';
import { HeaderActions, HeaderSearch } from '../layout/HeaderSlots';
import { A4InvoiceContent, ThermalReceiptContent } from '../PrintViews';
import { ProductArt } from '../ProductArt';
import { Button, cardClass, Chip, EmptyState, ErrorText, Field, inputClass, Modal, Run } from '../ui';

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'card', label: 'Card' },
  { id: 'bank', label: 'Bank transfer' },
  { id: 'credit', label: 'On credit' },
];

/** Quantity box that lets the cashier type partial values such as "2." before they are valid. */
const QtyInput: React.FC<{ product: Product; quantity: number; onCommit: (qty: number) => void }> = ({
  product,
  quantity,
  onCommit,
}) => {
  const [text, setText] = useState(String(quantity));
  useEffect(() => {
    setText((t) => (Number(t) === quantity ? t : String(quantity)));
  }, [quantity]);
  return (
    <input
      type="text"
      inputMode={product.allowDecimal ? 'decimal' : 'numeric'}
      value={text}
      onChange={(e) => {
        const value = e.target.value;
        if (!(product.allowDecimal ? /^\d*\.?\d*$/ : /^\d*$/).test(value)) return;
        setText(value);
        if (Number(value) > 0) onCommit(Number(value));
      }}
      onBlur={() => setText(String(quantity))}
      aria-label={`${product.name} quantity`}
      onFocus={(e) => e.target.select()}
      className="h-10 w-12 bg-transparent text-center text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30"
    />
  );
};

export const BillingView: React.FC<{
  state: PosState;
  run: Run;
  draft: BillDraft;
  setDraft: React.Dispatch<React.SetStateAction<BillDraft>>;
  onPrintSale: (sale: Sale, kind: 'receipt' | 'a4') => void;
}> = ({ state, run, draft, setDraft, onPrintSale }) => {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [heldOpen, setHeldOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [paid, setPaid] = useState('');
  const [payError, setPayError] = useState('');
  const [done, setDone] = useState<Sale | null>(null);
  const [preview, setPreview] = useState<'receipt' | 'a4'>('receipt');
  const searchRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const [lastAdded, setLastAdded] = useState<{ id: string } | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [discountOpen, setDiscountOpen] = useState(false);

  const products = useMemo(() => state.products.filter((p) => !p.archived), [state.products]);
  const categories = ['All', ...Array.from(new Set(products.map((p) => p.category)))];
  const q = query.trim().toLowerCase();
  // A search looks through every category.
  const visible = products.filter((p) =>
    q
      ? [p.name, p.sku, p.barcode, p.boxBarcode || '', p.category].some((v) => v.toLowerCase().includes(q))
      : category === 'All' || p.category === category
  );

  const subtotal = calculateCartTotal(draft.cart, state.products);
  const discount = calculateDiscount(subtotal, draft.discountValue, draft.discountType);
  const total = roundMoney(subtotal - discount);
  const customer = state.customers.find((c) => c.id === draft.customerId);
  const missingSerial = draft.cart.some((line) => {
    const p = state.products.find((x) => x.id === line.productId);
    return p?.requiresSerial && line.serialNumbers.some((sn) => !sn.trim());
  });
  const itemCount = `${draft.cart.length} ${draft.cart.length === 1 ? 'item' : 'items'}`;
  const showName = !draft.customerId && (nameOpen || draft.customerName !== '');
  const showDiscount = discountOpen || draft.discountValue !== '';

  // Keep the item just added in view, however long the bill is.
  useEffect(() => {
    const list = listRef.current;
    const row = list?.querySelector<HTMLElement>(`[data-line="${lastAdded?.id}"]`);
    if (!list || !row) return;
    const box = list.getBoundingClientRect();
    const line = row.getBoundingClientRect();
    if (line.bottom > box.bottom) list.scrollTop += Math.min(line.bottom - box.bottom, line.top - box.top);
    else if (line.top < box.top) list.scrollTop -= box.top - line.top;
  }, [lastAdded, drawerOpen]);

  const focusMissingSerial = () => {
    const empty = Array.from(listRef.current?.querySelectorAll<HTMLInputElement>('input[data-serial]') || []).find(
      (input) => !input.value.trim()
    );
    empty?.scrollIntoView({ block: 'nearest' });
    empty?.focus();
  };

  const patch = (changes: Partial<BillDraft>) => setDraft((d) => ({ ...d, ...changes }));

  // Holds the newest cart so back-to-back scans do not overwrite each other.
  const cartRef = useRef(draft.cart);
  cartRef.current = draft.cart;

  const add = (product: Product, qty: number): { ok: boolean; message: string } => {
    const res = addToCart(cartRef.current, product, qty);
    const text = res.error || `Added ${formatQtyWithUnit(qty, product.unit)} of ${product.name}`;
    if (!res.error) {
      cartRef.current = res.cart;
      patch({ cart: res.cart });
      setLastAdded({ id: product.id });
    }
    setMessage({ ok: !res.error, text });
    return { ok: !res.error, message: text };
  };

  const scan = (code: string) => {
    const found = resolveBarcodeOrSku(code, products);
    if (!found) {
      const text = `No product matches "${code}".`;
      setMessage({ ok: false, text });
      return { ok: false, message: text };
    }
    return add(found.product, found.quantityToAdd);
  };

  const setQty = (product: Product, qty: number) => {
    if (qty <= 0) {
      patch({ cart: removeFromCart(draft.cart, product.id) });
      return;
    }
    const res = setCartQuantity(draft.cart, product, qty);
    if (res.error) setMessage({ ok: false, text: res.error });
    else patch({ cart: res.cart });
  };

  // Keyboard-mode barcode scanners type fast and finish with Enter.
  const wedge = useRef({ text: '', at: 0 });
  useEffect(() => {
    if (done || scannerOpen || payOpen || heldOpen) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      const now = Date.now();
      if (now - wedge.current.at > 120) wedge.current.text = '';
      if (e.key === 'Enter') {
        const code = wedge.current.text.trim();
        wedge.current.text = '';
        if (code.length >= 4) {
          e.preventDefault();
          scan(code);
        }
      } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        wedge.current = { text: wedge.current.text + e.key, at: now };
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const reset = () => {
    setDraft(emptyDraft());
    setDrawerOpen(false);
    setLastAdded(null);
    setNameOpen(false);
    setDiscountOpen(false);
  };

  const clearBill = () => {
    if (draft.cart.length > 1 && !window.confirm(`Remove all ${itemCount} from this bill?`)) return;
    reset();
  };

  const hold = () => {
    const res = run((s) => holdBill(s, draft));
    if (res.error) return setMessage({ ok: false, text: res.error });
    reset();
    setMessage({ ok: true, text: 'Bill put on hold. Use "Held bills" to continue it.' });
  };

  const quote = () => {
    const res = run((s) => createQuotation(s, draft));
    if (res.error || !res.quote) return setMessage({ ok: false, text: res.error || 'Could not save.' });
    reset();
    setMessage({ ok: true, text: `Quotation ${res.quote.quoteNumber} saved. Print it from Quotations.` });
  };

  const openPayment = () => {
    setMethod('cash');
    setPaid('');
    setPayError('');
    setPayOpen(true);
  };

  const paidNumber = paid.trim() === '' ? (method === 'credit' ? 0 : NaN) : Number(paid);

  const confirmPayment = () => {
    const res = run((s) =>
      completeSale(s, {
        cart: draft.cart,
        cashReceivedLkr: paidNumber,
        customerName: draft.customerName,
        customerId: draft.customerId || undefined,
        discountLkr: discount,
        paymentMethod: method,
        quoteId: draft.quoteId,
      })
    );
    if (res.error || !res.sale) return setPayError(res.error || 'Could not complete the sale.');
    setPayOpen(false);
    setDone(res.sale);
    setPreview('receipt');
    setMessage(null);
    reset();
  };

  if (done) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 pb-8">
        <div className={`${cardClass} p-6 text-center`}>
          <CheckCircle2 className="mx-auto h-14 w-14 text-teal-600" />
          <h2 className="mt-2 text-xl font-bold text-slate-900">Sale complete: {done.invoiceNumber}</h2>
          <p className="mt-1 text-3xl font-bold text-slate-900">{formatLkr(done.totalLkr)}</p>
          {done.paymentMethod === 'cash' && (
            <p className="mt-1 text-base font-semibold text-teal-800">Give change: {formatLkr(done.changeLkr)}</p>
          )}
          {done.creditLkr > 0 && (
            <p className="mt-1 text-base font-semibold text-amber-800">
              {formatLkr(done.creditLkr)} added to {done.customerName}'s account
            </p>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2.5">
            <Button variant="secondary" onClick={() => onPrintSale(done, 'receipt')}>
              <Printer className="h-4 w-4" /> Print receipt
            </Button>
            <Button variant="secondary" onClick={() => onPrintSale(done, 'a4')}>
              <Printer className="h-4 w-4" /> Print A4 invoice
            </Button>
            <Button onClick={() => setDone(null)}>
              <Plus className="h-4 w-4" /> Next customer
            </Button>
          </div>
        </div>
        <div className={`${cardClass} space-y-3 p-4`}>
          <div className="flex gap-2">
            <Chip active={preview === 'receipt'} onClick={() => setPreview('receipt')}>80mm receipt</Chip>
            <Chip active={preview === 'a4'} onClick={() => setPreview('a4')}>A4 invoice</Chip>
          </div>
          {preview === 'receipt' ? <ThermalReceiptContent sale={done} isPreview /> : <A4InvoiceContent sale={done} isPreview />}
        </div>
      </div>
    );
  }

  return (
    <>
      <HeaderSearch
        value={query}
        onChange={setQuery}
        inputRef={searchRef}
        placeholder="Search item or scan barcode..."
        onKeyDown={(e) => {
          if (e.key === 'Enter' && resolveBarcodeOrSku(query, products)) {
            e.preventDefault();
            scan(query);
            setQuery('');
          }
        }}
      />
      <HeaderActions>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open current bill"
          className="relative flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 md:hidden"
        >
          <ShoppingCart className="h-5 w-5" />
          {draft.cart.length > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white">
              {draft.cart.length}
            </span>
          )}
        </button>
      </HeaderActions>

      <div className="pb-28 md:grid md:grid-cols-[minmax(0,1fr)_300px] md:items-start md:gap-3 md:pb-4 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-4 xl:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        {/* Step 1: pick items */}
        <section aria-label="Products" className="min-w-0 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1" onClick={() => setScannerOpen(true)}>
              <Camera className="h-4 w-4" /> Scan barcode
            </Button>
            <Button variant="soft" onClick={() => setHeldOpen(true)}>
              <PauseCircle className="h-4 w-4" /> Held bills ({state.heldBills.length})
            </Button>
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] lg:flex-wrap">
            {categories.map((name) => (
              <Chip
                key={name}
                active={!q && category === name}
                onClick={() => {
                  setCategory(name);
                  setQuery('');
                }}
              >
                {name}
              </Chip>
            ))}
          </div>

          {message && (
            <div role="status" className={`flex items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm font-medium ${message.ok ? 'bg-teal-50 text-teal-900' : 'bg-rose-50 text-rose-800'}`}>
              <span>{message.text}</span>
              <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss message">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {visible.length === 0 ? (
            <div className={cardClass}>
              <EmptyState art="box" title="No matching products" hint="Try another name, or clear the search." />
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2.5">
              {visible.map((p) => {
                const inCart = draft.cart.find((c) => c.productId === p.id);
                const out = p.stock <= 0;
                return (
                  <div key={p.id} className={`flex flex-col rounded-2xl border-2 bg-white shadow-sm ${inCart ? 'border-teal-500' : 'border-transparent'} ${out ? 'opacity-60' : ''}`}>
                    <button
                      type="button"
                      disabled={out}
                      onClick={() => add(p, 1)}
                      aria-label={`Add ${p.name}`}
                      className="flex flex-1 flex-col p-2 text-left disabled:cursor-not-allowed"
                    >
                      <span className="relative block w-full">
                        <ProductArt product={p} className="aspect-[4/3] w-full" />
                        {inCart && (
                          <span className="absolute right-1 top-1 rounded-full bg-teal-700 px-2 py-0.5 text-xs font-bold text-white">
                            {roundQty(inCart.quantity)}
                          </span>
                        )}
                      </span>
                      <span className="mt-2 block text-sm font-semibold leading-snug text-slate-900">{p.name}</span>
                      <span className={`block text-[11px] ${out ? 'text-rose-700' : p.stock <= p.reorderLevel ? 'text-amber-700' : 'text-slate-500'}`}>
                        {out ? 'Out of stock' : `${formatQtyWithUnit(p.stock, p.unit)} left`}
                      </span>
                      <span className="mt-auto flex w-full items-end justify-between gap-1 pt-1.5">
                        <span className="text-sm font-bold text-slate-900">
                          {formatLkr(p.priceLkr)}
                          <span className="block text-[11px] font-normal text-slate-500">per {p.unit}</span>
                        </span>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white">
                          <Plus className="h-5 w-5" />
                        </span>
                      </span>
                    </button>
                    {p.boxSize && (
                      <button
                        type="button"
                        disabled={p.stock < p.boxSize}
                        onClick={() => add(p, p.boxSize!)}
                        className="mx-2 mb-2 min-h-[36px] rounded-lg bg-teal-50 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-40"
                      >
                        + 1 box ({p.boxSize})
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Step 2: check the bill and take payment */}
        <section
          aria-label="Current bill"
          className={`min-w-0 flex-col overflow-y-auto bg-white md:sticky md:top-3 md:z-auto md:flex md:h-[calc(100dvh-5.75rem)] md:rounded-2xl md:border md:border-slate-100 md:shadow-sm ${drawerOpen ? 'fixed inset-0 z-40 flex' : 'hidden'}`}
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-1.5">
            <h2 className="text-base font-bold text-slate-900">
              Current bill <span className="text-xs font-medium text-slate-500">({itemCount})</span>
            </h2>
            <div className="flex gap-1">
              {draft.cart.length > 0 && (
                <button type="button" onClick={clearBill} className="min-h-[40px] rounded-lg px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50">
                  Clear
                </button>
              )}
              {drawerOpen && (
                <Button variant="secondary" className="md:hidden" onClick={() => setDrawerOpen(false)}>Add items</Button>
              )}
            </div>
          </div>

          <div className="space-y-1.5 px-3 py-2">
            <div className="flex gap-1.5">
              <select
                aria-label="Customer"
                value={draft.customerId}
                onChange={(e) => patch({ customerId: e.target.value })}
                className={`${inputClass} !min-h-[40px] min-w-0 flex-1`}
              >
                <option value="">Walk-in customer</option>
                {state.customers.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              {!draft.customerId && !showName && (
                <Button variant="secondary" className="!min-h-[40px] !px-3 !text-xs" onClick={() => setNameOpen(true)}>
                  + Name
                </Button>
              )}
            </div>
            {showName && (
              <input
                aria-label="Walk-in customer name"
                autoFocus={nameOpen}
                value={draft.customerName}
                onChange={(e) => patch({ customerName: e.target.value })}
                placeholder="Customer name (optional)"
                className={`${inputClass} !min-h-[40px]`}
              />
            )}
            {customer && (
              <div className="text-xs text-slate-600">
                Owes {formatLkr(customer.balanceLkr)} of {formatLkr(customer.creditLimitLkr)} limit
              </div>
            )}
          </div>

          <div ref={listRef} className="min-h-[150px] flex-1 overflow-y-auto overscroll-contain border-t border-slate-100">
            {draft.cart.length === 0 ? (
              <EmptyState art="box" title="The bill is empty" hint="Tap a product or scan its barcode." />
            ) : (
              <ol className="divide-y divide-slate-100">
                {draft.cart.map((line, index) => {
                  const p = state.products.find((x) => x.id === line.productId);
                  if (!p) return null;
                  return (
                    <li key={p.id} data-line={p.id} className={`space-y-1.5 px-3 py-2 transition-colors ${lastAdded?.id === p.id ? 'bg-teal-50' : ''}`}>
                      <div className="flex items-start gap-2">
                        <span className="mt-0.5 w-4 shrink-0 text-right text-xs font-semibold text-slate-400">{index + 1}</span>
                        <div className="min-w-0 flex-1 text-sm font-semibold leading-snug text-slate-900">{p.name}</div>
                        <div className="whitespace-nowrap text-sm font-bold text-slate-900">{formatLkr(roundMoney(p.priceLkr * line.quantity))}</div>
                      </div>
                      <div className="flex items-center gap-1.5 pl-6">
                        <div className="min-w-0 flex-1 text-[11px] leading-tight text-slate-500">
                          <div className="whitespace-nowrap">{formatLkr(p.priceLkr)}</div>
                          <div>per {p.unit}</div>
                        </div>
                        <div className="flex shrink-0 items-center rounded-lg border border-slate-200 bg-white">
                          <button type="button" onClick={() => setQty(p, roundQty(line.quantity - 1))} aria-label={`Decrease ${p.name}`} className="flex h-10 w-10 items-center justify-center rounded-l-lg bg-slate-50 hover:bg-slate-100">
                            <Minus className="h-4 w-4" />
                          </button>
                          <QtyInput product={p} quantity={line.quantity} onCommit={(n) => setQty(p, n)} />
                          <button type="button" onClick={() => setQty(p, roundQty(line.quantity + 1))} aria-label={`Increase ${p.name}`} className="flex h-10 w-10 items-center justify-center rounded-r-lg bg-slate-50 hover:bg-slate-100">
                            <Plus className="h-4 w-4" />
                          </button>
                        </div>
                        <button type="button" onClick={() => patch({ cart: removeFromCart(draft.cart, p.id) })} aria-label={`Remove ${p.name}`} className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {p.requiresSerial &&
                        line.serialNumbers.map((sn, i) => (
                          <input
                            key={i}
                            data-serial
                            value={sn}
                            onChange={(e) => {
                              const value = e.target.value;
                              setDraft((d) => ({ ...d, cart: updateCartSerial(d.cart, p.id, i, value) }));
                            }}
                            // Scanners finish with Enter, so move on to the next empty serial.
                            onKeyDown={(e) => {
                              if (e.key !== 'Enter') return;
                              e.preventDefault();
                              e.currentTarget.blur();
                              focusMissingSerial();
                            }}
                            placeholder={`Serial no. ${i + 1} (required)`}
                            aria-label={`${p.name} serial number ${i + 1}`}
                            className={`${inputClass} !min-h-[40px] ${sn.trim() ? '' : '!border-amber-400 !bg-amber-50'}`}
                          />
                        ))}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>

          <div className="space-y-2 border-t border-slate-200 p-3">
            {showDiscount && (
              <div className="flex items-center gap-1.5">
                <span className="min-w-0 flex-1 truncate text-xs text-slate-600">
                  {discount > 0 ? `${formatLkr(subtotal)} - ${formatLkr(discount)}` : 'Discount'}
                </span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  aria-label="Discount"
                  autoFocus={discountOpen}
                  value={draft.discountValue}
                  onChange={(e) => patch({ discountValue: e.target.value })}
                  placeholder="0"
                  className="h-10 w-20 rounded-lg border border-slate-200 px-2 text-right text-sm"
                />
                <select
                  aria-label="Discount type"
                  value={draft.discountType}
                  onChange={(e) => patch({ discountType: e.target.value as BillDraft['discountType'] })}
                  className="h-10 rounded-lg border border-slate-200 bg-white px-1.5 text-sm"
                >
                  <option value="amount">LKR</option>
                  <option value="percent">%</option>
                </select>
                <button
                  type="button"
                  aria-label="Remove discount"
                  onClick={() => {
                    setDiscountOpen(false);
                    patch({ discountValue: '' });
                  }}
                  className="flex h-10 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
            <div className="flex items-center justify-between gap-2 text-slate-900">
              {showDiscount ? (
                <span className="text-base font-bold">Total</span>
              ) : (
                <Button variant="soft" className="!min-h-[36px] !px-3 !text-xs" disabled={!draft.cart.length} onClick={() => setDiscountOpen(true)}>
                  + Discount
                </Button>
              )}
              <span className="text-2xl font-bold xl:text-3xl" aria-label="Total">{formatLkr(total)}</span>
            </div>
            <div className="flex gap-1.5">
              <Button variant="secondary" aria-label="Hold bill" className="!min-h-[52px] w-14 shrink-0 flex-col !gap-0.5 !px-1 !text-[11px]" disabled={!draft.cart.length} onClick={hold}>
                <PauseCircle className="h-4 w-4" /> Hold
              </Button>
              <Button variant="secondary" aria-label="Quotation" className="!min-h-[52px] w-14 shrink-0 flex-col !gap-0.5 !px-1 !text-[11px]" disabled={!draft.cart.length} onClick={quote}>
                <FileText className="h-4 w-4" /> Quote
              </Button>
              <Button
                className={`!min-h-[52px] min-w-0 flex-1 !px-2 text-base ${missingSerial ? '!bg-amber-500 hover:!bg-amber-600' : ''}`}
                disabled={!draft.cart.length}
                onClick={missingSerial ? focusMissingSerial : openPayment}
              >
                {missingSerial ? 'Add serial number' : 'Take payment'}
              </Button>
            </div>
          </div>
        </section>
      </div>

      {!drawerOpen && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 shadow-lg md:hidden">
          <div>
            <div className="text-xs text-slate-500">{draft.cart.length} items</div>
            <div className="text-xl font-bold">{formatLkr(total)}</div>
          </div>
          <Button className="min-h-[50px] px-6" onClick={() => setDrawerOpen(true)}>View bill</Button>
        </div>
      )}

      {payOpen && (
        <Modal title={`Take payment: ${formatLkr(total)}`} subtitle={customer?.name || draft.customerName || 'Walk-in customer'} onClose={() => setPayOpen(false)} onSubmit={confirmPayment}>
          <div className="grid grid-cols-2 gap-2">
            {METHODS.map((m) => (
              <Button
                key={m.id}
                variant={method === m.id ? 'primary' : 'secondary'}
                aria-pressed={method === m.id}
                onClick={() => {
                  setMethod(m.id);
                  setPaid('');
                  setPayError('');
                }}
              >
                {m.label}
              </Button>
            ))}
          </div>
          {(method === 'cash' || method === 'credit') && (
            <Field label={method === 'cash' ? 'Cash received (LKR)' : 'Paid now, if any (LKR)'}>
              <input autoFocus type="number" min="0" step="any" inputMode="decimal" value={paid} onChange={(e) => { setPaid(e.target.value); setPayError(''); }} className={`${inputClass} text-lg font-bold`} />
            </Field>
          )}
          {method === 'cash' && (
            <>
              <div className="flex flex-wrap gap-2">
                <Button variant="soft" onClick={() => setPaid(String(total))}>Exact amount</Button>
                {[500, 1000, 5000, 10000, 20000].filter((a) => a > total).map((a) => (
                  <Button key={a} variant="secondary" onClick={() => setPaid(String(a))}>{formatLkr(a)}</Button>
                ))}
              </div>
              {Number.isFinite(paidNumber) && (
                <div className={`flex justify-between rounded-xl px-4 py-3 text-lg font-bold ${paidNumber >= total ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'}`}>
                  <span>{paidNumber >= total ? 'Change' : 'Still short'}</span>
                  <span>{formatLkr(Math.abs(paidNumber - total))}</span>
                </div>
              )}
            </>
          )}
          {method === 'credit' && !customer && (
            <ErrorText>Choose a saved customer on the bill before selling on credit.</ErrorText>
          )}
          {(method === 'card' || method === 'bank') && (
            <p className="text-sm text-slate-600">Confirm once the {method === 'card' ? 'card machine approves' : 'transfer is received'}. This demo does not connect to a bank.</p>
          )}
          <ErrorText>{payError}</ErrorText>
          <Button
            type="submit"
            className="min-h-[52px] w-full"
            disabled={(method === 'cash' && !(paidNumber >= total)) || (method === 'credit' && !customer)}
          >
            Complete sale
          </Button>
        </Modal>
      )}

      {heldOpen && (
        <Modal title="Held bills" subtitle="Resuming replaces the bill on screen" onClose={() => setHeldOpen(false)}>
          {state.heldBills.length === 0 && <EmptyState art="box" title="Nothing on hold" hint="Use Hold bill when a customer steps away." />}
          {state.heldBills.map((h) => (
            <div key={h.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 p-3">
              <div className="text-sm">
                <div className="font-semibold">
                  {state.customers.find((c) => c.id === h.draft.customerId)?.name || h.draft.customerName || 'Walk-in customer'}
                </div>
                <div className="text-xs text-slate-500">
                  {h.draft.cart.length} items · {formatLkr(calculateCartTotal(h.draft.cart, state.products))} · {formatDateTime(h.createdAt)}
                </div>
              </div>
              <div className="flex gap-1.5">
                <Button
                  onClick={() => {
                    setHeldOpen(false);
                    if (draft.cart.length > 0) {
                      setMessage({ ok: false, text: 'Hold or clear the current bill first.' });
                      return;
                    }
                    setDraft(h.draft);
                    run((s) => ({ nextState: removeHeldBill(s, h.id) }));
                  }}
                >
                  Resume
                </Button>
                <Button variant="danger" aria-label="Delete held bill" onClick={() => run((s) => ({ nextState: removeHeldBill(s, h.id) }))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </Modal>
      )}

      <BarcodeScannerModal open={scannerOpen} products={products.slice(0, 6)} onClose={() => setScannerOpen(false)} onScanCode={scan} />
    </>
  );
};
