import React, { useState } from 'react';
import { Download, Pencil, Plus } from 'lucide-react';
import { PosState, Product, Supplier } from '../../types';
import { isLowStock, saveSupplier } from '../../store/posEngine';
import { formatLkr, formatQtyWithUnit, roundMoney, roundQty } from '../../utils/format';
import { ProductArt } from '../ProductArt';
import { Button, cardClass, downloadCsv, EmptyState, ErrorText, Field, inputClass, Modal, Run } from '../ui';

/** Enough to bring stock back to twice the reorder level. */
const suggested = (p: Product) => Math.max(1, Math.ceil(roundQty(p.reorderLevel * 2 - p.stock)));

export const SuppliersView: React.FC<{ state: PosState; run: Run }> = ({ state, run }) => {
  const [form, setForm] = useState<(Omit<Supplier, 'id'> & { id?: string }) | null>(null);
  const [error, setError] = useState('');
  const low = state.products.filter(isLowStock);
  const groups: Supplier[] = [...state.suppliers];
  if (low.some((p) => !p.supplierId)) groups.push({ id: '', name: 'No supplier set', contactPerson: '', phone: '' });

  const itemsFor = (id: string) => low.filter((p) => (p.supplierId || '') === id);
  const sorted = groups.sort((a, b) => itemsFor(b.id).length - itemsFor(a.id).length);

  const exportOrder = (supplier: Supplier) =>
    downloadCsv(`order-${supplier.name.replace(/\W+/g, '-')}.csv`, [
      ['Product', 'SKU', 'In stock', 'Order quantity', 'Unit', 'Estimated cost LKR'],
      ...itemsFor(supplier.id).map((p) => [p.name, p.sku, p.stock, suggested(p), p.unit, roundMoney(suggested(p) * p.costPriceLkr)]),
    ]);

  const save = () => {
    if (!form) return;
    const res = run((s) => saveSupplier(s, form));
    if (res.error) return setError(res.error);
    setForm(null);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className={`${cardClass} flex flex-wrap items-center justify-between gap-3 p-4`}>
        <p className="text-sm text-slate-700">
          <span className="font-bold">{low.length} items</span> need reordering. Download a list for each supplier, then use Products &gt; Add stock when goods arrive.
        </p>
        <Button onClick={() => { setError(''); setForm({ name: '', contactPerson: '', phone: '' }); }}><Plus className="h-4 w-4" /> Add supplier</Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2 md:items-start lg:gap-4">
        {sorted.map((s) => {
          const items = itemsFor(s.id);
          const cost = roundMoney(items.reduce((sum, p) => sum + suggested(p) * p.costPriceLkr, 0));
          return (
            <section key={s.id || 'none'} className={`${cardClass} space-y-3 p-4`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">{s.name}</h2>
                  {s.id && (
                    <p className="text-xs text-slate-500">
                      {s.contactPerson}{' '}
                      {s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`} className="font-semibold text-teal-700">{s.phone}</a>}
                    </p>
                  )}
                  <p className="text-xs text-slate-500">{state.products.filter((p) => !p.archived && (p.supplierId || '') === s.id).length} products</p>
                </div>
                {s.id && <Button variant="secondary" aria-label={`Edit ${s.name}`} onClick={() => { setError(''); setForm(s); }}><Pencil className="h-4 w-4" /></Button>}
              </div>
              {items.length === 0 ? (
                <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">Nothing to reorder</p>
              ) : (
                <>
                  <ul className="divide-y divide-slate-100">
                    {items.map((p) => (
                      <li key={p.id} className="flex items-center gap-3 py-2">
                        <ProductArt product={p} className="h-10 w-10 shrink-0" />
                        <span className="min-w-0 flex-1 text-sm">
                          <span className="block font-semibold text-slate-900">{p.name}</span>
                          <span className="text-xs text-slate-500">{formatQtyWithUnit(p.stock, p.unit)} left</span>
                        </span>
                        <span className="text-right text-xs font-bold text-teal-800">Order {formatQtyWithUnit(suggested(p), p.unit)}</span>
                      </li>
                    ))}
                  </ul>
                  <Button variant="soft" className="w-full" onClick={() => exportOrder(s)}>
                    <Download className="h-4 w-4" /> Download order list (about {formatLkr(cost)})
                  </Button>
                </>
              )}
            </section>
          );
        })}
        {sorted.length === 0 && <EmptyState art="cement" title="No suppliers yet" hint="Add the companies you buy from." />}
      </div>

      {form && (
        <Modal title={form.id ? 'Edit supplier' : 'Add supplier'} onClose={() => setForm(null)} onSubmit={save}>
          <Field label="Company name"><input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field>
          <Field label="Contact person"><input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className={inputClass} /></Field>
          <Field label="Phone"><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Save supplier</Button>
        </Modal>
      )}
    </div>
  );
};
