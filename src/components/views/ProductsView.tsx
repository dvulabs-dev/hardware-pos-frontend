import React, { useState } from 'react';
import { Download, Pencil, Plus, Printer, Upload } from 'lucide-react';
import { ArtKind, PosState, Product, UnitType } from '../../types';
import { addProduct, adjustStock, isLowStock, receiveStock, setProductArchived, updateProduct } from '../../store/posEngine';
import { generateUniqueInternalBarcode } from '../../utils/barcode';
import { formatDateTime, formatLkr, formatQtyWithUnit, formatUnitLabel, roundQty, UNIT_OPTIONS } from '../../utils/format';
import { BarcodeSvg } from '../BarcodeSvg';
import { HeaderSearch } from '../layout/HeaderSlots';
import { ART_KINDS, Illustration, ProductArt } from '../ProductArt';
import { Button, cardClass, Chip, downloadCsv, EmptyState, ErrorText, Field, inputClass, Modal, Run } from '../ui';

interface Form {
  id?: string;
  name: string;
  category: string;
  unit: UnitType;
  price: string;
  cost: string;
  stock: string;
  reorder: string;
  supplierId: string;
  barcode: string;
  boxSize: string;
  serial: boolean;
  warranty: string;
  art: ArtKind;
  image: string | null;
}

/** Shrinks an uploaded photo so many of them fit in browser storage. */
function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 320 / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('unreadable'));
    };
    img.src = url;
  });
}

type Filter = 'All' | 'Low stock' | 'Out of stock' | 'Hidden';

export const ProductsView: React.FC<{
  state: PosState;
  run: Run;
  onPrintLabels: (product: Product, count: number) => void;
}> = ({ state, run, onPrintLabels }) => {
  const isOwner = state.activeRole === 'Owner';
  const [tab, setTab] = useState<'products' | 'history'>('products');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const [category, setCategory] = useState('All');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [form, setForm] = useState<Form | null>(null);
  const [stockFor, setStockFor] = useState<{ id: string; mode: 'receive' | 'count' } | null>(null);
  const [qty, setQty] = useState('');
  const [note, setNote] = useState('');
  const [asBoxes, setAsBoxes] = useState(false);
  const [labelId, setLabelId] = useState('');
  const [labelCount, setLabelCount] = useState('12');

  const categories = Array.from(new Set(state.products.map((p) => p.category)));
  const q = query.trim().toLowerCase();
  const rows = state.products.filter((p) => {
    if (filter === 'Hidden' ? !p.archived : p.archived) return false;
    if (filter === 'Low stock' && !(isLowStock(p) && p.stock > 0)) return false;
    if (filter === 'Out of stock' && p.stock > 0) return false;
    if (category !== 'All' && p.category !== category) return false;
    return !q || [p.name, p.sku, p.barcode, p.boxBarcode || '', p.category].some((v) => v.toLowerCase().includes(q));
  });
  const movements = state.stockMovements.filter(
    (m) => !q || [m.productName, m.reference, m.actorName].some((v) => v.toLowerCase().includes(q))
  );

  const target = state.products.find((p) => p.id === stockFor?.id);
  const labelProduct = state.products.find((p) => p.id === labelId);
  const labels = Math.min(100, Math.max(1, Math.floor(Number(labelCount) || 1)));

  const openForm = (p?: Product) => {
    setError('');
    setForm({
      id: p?.id,
      name: p?.name || '',
      category: p?.category || (category !== 'All' ? category : 'Hand Tools'),
      unit: p?.unit || 'each',
      price: p ? String(p.priceLkr) : '',
      cost: p ? String(p.costPriceLkr) : '',
      stock: '0',
      reorder: String(p?.reorderLevel ?? 5),
      supplierId: p?.supplierId || '',
      barcode: p?.barcode || generateUniqueInternalBarcode(state.products),
      boxSize: p?.boxSize ? String(p.boxSize) : '',
      serial: p?.requiresSerial || false,
      warranty: String(p?.warrantyMonths || 12),
      art: p?.art || 'box',
      image: p?.imageDataUrl || null,
    });
  };

  const change = (changes: Partial<Form>) => {
    setError('');
    setForm((f) => (f ? { ...f, ...changes } : f));
  };

  const saveForm = () => {
    if (!form) return;
    const shared = {
      name: form.name,
      category: form.category.trim() || 'General',
      priceLkr: Number(form.price),
      costPriceLkr: Number(form.cost) || 0,
      reorderLevel: Number(form.reorder) || 0,
      supplierId: form.supplierId || undefined,
      barcode: form.barcode,
      art: form.art,
      imageDataUrl: form.image,
    };
    const res = form.id
      ? run((s) => updateProduct(s, form.id!, shared))
      : run((s) =>
          addProduct(s, {
            ...shared,
            unit: form.unit,
            allowDecimal: ['metre', 'kg', 'litre', 'cube'].includes(form.unit),
            openingStock: Number(form.stock) || 0,
            requiresSerial: form.serial,
            warrantyMonths: form.serial ? Number(form.warranty) || 12 : 0,
            boxSize: Number(form.boxSize) || undefined,
          })
        );
    if (res.error) return setError(res.error);
    setNotice(`${form.name.trim()} saved.`);
    setForm(null);
  };

  const openStock = (p: Product, mode: 'receive' | 'count') => {
    setStockFor({ id: p.id, mode });
    setQty(mode === 'count' ? String(p.stock) : '');
    setNote('');
    setAsBoxes(false);
    setError('');
  };

  const units = target ? roundQty(Number(qty || 0) * (asBoxes ? target.boxSize || 1 : 1)) : 0;

  const saveStock = () => {
    if (!target || !stockFor) return;
    if (asBoxes && !Number.isInteger(Number(qty))) return setError('Number of boxes must be whole.');
    const res =
      stockFor.mode === 'receive'
        ? run((s) => receiveStock(s, { productId: target.id, quantityToAdd: units, referenceNote: note }))
        : run((s) => adjustStock(s, { productId: target.id, countedQty: qty.trim() === '' ? NaN : Number(qty), reason: note }));
    if (res.error) return setError(res.error);
    setNotice(`${target.name} stock updated.`);
    setStockFor(null);
  };

  const exportCsv = () =>
    downloadCsv('products.csv', [
      ['Name', 'SKU', 'Barcode', 'Category', 'Unit', 'Price LKR', 'Cost LKR', 'Stock', 'Reorder level'],
      ...state.products.filter((p) => !p.archived).map((p) => [p.name, p.sku, p.barcode, p.category, p.unit, p.priceLkr, p.costPriceLkr, p.stock, p.reorderLevel]),
    ]);

  return (
    <div className="space-y-4 pb-8">
      <HeaderSearch value={query} onChange={setQuery} placeholder="Search products or barcode..." />

      <div className={`${cardClass} flex flex-wrap items-center gap-2 p-3`}>
        <Chip active={tab === 'products'} onClick={() => setTab('products')}>Products</Chip>
        <Chip active={tab === 'history'} onClick={() => setTab('history')}>Stock history</Chip>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button variant="secondary" onClick={exportCsv}><Download className="h-4 w-4" /> Export</Button>
          {isOwner && <Button onClick={() => openForm()}><Plus className="h-4 w-4" /> Add product</Button>}
        </div>
      </div>

      {notice && (
        <button type="button" onClick={() => setNotice('')} className="w-full rounded-xl bg-teal-50 px-4 py-2.5 text-left text-sm font-medium text-teal-900">
          {notice}
        </button>
      )}

      {tab === 'products' ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(['All', 'Low stock', 'Out of stock', 'Hidden'] as Filter[]).map((f) => (
              <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>
            ))}
            <select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-[40px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold">
              <option value="All">All categories</option>
              {categories.map((c) => <option key={c}>{c}</option>)}
            </select>
            <span className="ml-auto text-xs text-slate-500">{rows.length} products</span>
          </div>

          <ul className="grid gap-3 md:grid-cols-2 xl:block xl:divide-y xl:divide-slate-100 xl:rounded-2xl xl:border xl:border-slate-100 xl:bg-white xl:shadow-sm">
            {rows.length === 0 && (
              <li className={`${cardClass} md:col-span-2 xl:border-0 xl:shadow-none`}>
                <EmptyState art="box" title="No products here" hint="Change the filter or search." />
              </li>
            )}
            {rows.map((p) => (
              <li key={p.id} className={`${cardClass} flex flex-wrap content-start items-center gap-3 p-3 xl:rounded-none xl:border-0 xl:shadow-none`}>
                <ProductArt product={p} className="h-14 w-14 shrink-0" />
                <div className="min-w-0 flex-1 xl:min-w-[160px]">
                  <div className="text-sm font-bold text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">{p.category} · {p.sku}</div>
                </div>
                <div className="text-right xl:w-28">
                  <div className="text-sm font-bold text-slate-900">{formatLkr(p.priceLkr)}</div>
                  <div className="text-[11px] text-slate-500">per {p.unit}</div>
                </div>
                <span className={`w-full rounded-full xl:w-32 px-2.5 py-1 text-center text-xs font-bold ${p.stock <= 0 ? 'bg-rose-50 text-rose-700' : isLowStock(p) ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-700'}`}>
                  {p.stock <= 0 ? 'Out of stock' : formatQtyWithUnit(p.stock, p.unit)}
                </span>
                <div className="flex w-full gap-1.5 xl:ml-auto xl:w-auto">
                  {p.archived ? (
                    isOwner && <Button variant="soft" className="flex-1 xl:flex-none" onClick={() => run((s) => ({ nextState: setProductArchived(s, p.id, false) }))}>Restore</Button>
                  ) : (
                    <>
                      <Button className="flex-1 whitespace-nowrap !px-3 xl:flex-none" onClick={() => openStock(p, 'receive')}><Plus className="h-4 w-4" /> Add stock</Button>
                      <Button variant="secondary" className="!px-3" onClick={() => openStock(p, 'count')}>Count</Button>
                      <Button variant="secondary" className="!px-3" aria-label={`Print labels for ${p.name}`} onClick={() => setLabelId(p.id)}><Printer className="h-4 w-4" /></Button>
                      {isOwner && <Button variant="secondary" className="!px-3" aria-label={`Edit ${p.name}`} onClick={() => openForm(p)}><Pencil className="h-4 w-4" /></Button>}
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className={`${cardClass} overflow-x-auto`}>
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>{['Date', 'Product', 'Type', 'Change', 'Balance', 'Reference'].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.slice(0, 200).map((m) => (
                <tr key={m.id}>
                  <td className="whitespace-nowrap px-4 py-2.5 text-xs text-slate-600">{formatDateTime(m.createdAt)}</td>
                  <td className="px-4 py-2.5 font-semibold">{m.productName}</td>
                  <td className="px-4 py-2.5 capitalize">{m.type}</td>
                  <td className={`whitespace-nowrap px-4 py-2.5 font-bold ${m.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}>{m.delta > 0 ? '+' : ''}{formatQtyWithUnit(m.delta, m.unit)}</td>
                  <td className="whitespace-nowrap px-4 py-2.5">{formatQtyWithUnit(m.balanceAfter, m.unit)}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{m.reference}<div>{m.actorName}</div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {target && stockFor && (
        <Modal
          title={stockFor.mode === 'receive' ? `Add stock: ${target.name}` : `Stock count: ${target.name}`}
          subtitle={`Now in stock: ${formatQtyWithUnit(target.stock, target.unit)}`}
          onClose={() => setStockFor(null)}
          onSubmit={saveStock}
        >
          {stockFor.mode === 'receive' && target.boxSize && (
            <div className="flex gap-2">
              <Chip active={!asBoxes} onClick={() => setAsBoxes(false)}>Single {formatUnitLabel(target.unit, 2)}</Chip>
              <Chip active={asBoxes} onClick={() => setAsBoxes(true)}>Boxes of {target.boxSize}</Chip>
            </div>
          )}
          <Field label={stockFor.mode === 'count' ? 'Quantity counted on the shelf' : asBoxes ? 'Number of boxes received' : 'Quantity received'}>
            <input autoFocus type="number" min="0" step="any" value={qty} onChange={(e) => { setQty(e.target.value); setError(''); }} className={`${inputClass} text-lg font-bold`} />
          </Field>
          {stockFor.mode === 'receive' && units > 0 && (
            <div className="rounded-xl bg-teal-50 px-4 py-3 text-sm font-bold text-teal-900">
              New stock: {formatQtyWithUnit(target.stock + units, target.unit)}
            </div>
          )}
          <Field label={stockFor.mode === 'count' ? 'Reason (required)' : 'Delivery note (optional)'}>
            <input value={note} onChange={(e) => { setNote(e.target.value); setError(''); }} placeholder={stockFor.mode === 'count' ? 'e.g. Damaged, counting error' : 'e.g. Supplier invoice 402'} className={inputClass} />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Save</Button>
        </Modal>
      )}

      {form && (
        <Modal wide title={form.id ? 'Edit product' : 'Add product'} onClose={() => setForm(null)} onSubmit={saveForm}>
          <div className="flex gap-4">
            <ProductArt product={{ name: form.name, category: form.category, art: form.art, imageDataUrl: form.image }} className="h-24 w-24 shrink-0" />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="text-xs font-semibold text-slate-600">Picture: upload a photo, or pick a drawing</div>
              <div className="flex flex-wrap gap-2">
                <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-teal-50 px-3 text-xs font-semibold text-teal-800">
                  <Upload className="h-4 w-4" /> Upload photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) readPhoto(file).then((image) => change({ image })).catch(() => setError('That file is not a readable image.'));
                    }}
                  />
                </label>
                {form.image && <Button variant="danger" onClick={() => change({ image: null })}>Remove photo</Button>}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {ART_KINDS.map((kind) => (
                  <button key={kind} type="button" aria-label={`Drawing: ${kind}`} aria-pressed={!form.image && form.art === kind} onClick={() => change({ art: kind, image: null })} className={`shrink-0 rounded-lg border-2 p-0.5 ${!form.image && form.art === kind ? 'border-teal-600 bg-teal-50' : 'border-transparent bg-slate-50'}`}>
                    <Illustration kind={kind} className="h-11 w-11" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Product name" className="sm:col-span-2"><input required value={form.name} onChange={(e) => change({ name: e.target.value })} className={inputClass} /></Field>
            <Field label="Selling price (LKR)"><input required type="number" min="0.01" step="any" value={form.price} onChange={(e) => change({ price: e.target.value })} className={inputClass} /></Field>
            <Field label="Cost price (LKR)"><input type="number" min="0" step="any" value={form.cost} onChange={(e) => change({ cost: e.target.value })} className={inputClass} /></Field>
            <Field label="Category">
              <input list="categories" value={form.category} onChange={(e) => change({ category: e.target.value })} className={inputClass} />
              <datalist id="categories">{categories.map((c) => <option key={c} value={c} />)}</datalist>
            </Field>
            <Field label="Supplier">
              <select value={form.supplierId} onChange={(e) => change({ supplierId: e.target.value })} className={inputClass}>
                <option value="">None</option>
                {state.suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </Field>
            <Field label="Warn me when stock reaches"><input type="number" min="0" step="any" value={form.reorder} onChange={(e) => change({ reorder: e.target.value })} className={inputClass} /></Field>
            <Field label="Barcode"><input required value={form.barcode} onChange={(e) => change({ barcode: e.target.value })} className={`${inputClass} font-mono`} /></Field>
            {!form.id && (
              <>
                <Field label="Sold by">
                  <select value={form.unit} onChange={(e) => change({ unit: e.target.value as UnitType })} className={inputClass}>
                    {UNIT_OPTIONS.map((u) => <option key={u}>{u}</option>)}
                  </select>
                </Field>
                <Field label="Opening stock"><input type="number" min="0" step="any" value={form.stock} onChange={(e) => change({ stock: e.target.value })} className={inputClass} /></Field>
                <Field label="Items per box (optional)"><input type="number" min="2" step="1" value={form.boxSize} onChange={(e) => change({ boxSize: e.target.value })} className={inputClass} /></Field>
                <label className="flex items-center gap-2 self-end pb-3 text-sm font-medium">
                  <input type="checkbox" checked={form.serial} onChange={(e) => change({ serial: e.target.checked })} className="h-4 w-4" />
                  Needs serial number and warranty
                </label>
                {form.serial && <Field label="Warranty (months)"><input type="number" min="1" value={form.warranty} onChange={(e) => change({ warranty: e.target.value })} className={inputClass} /></Field>}
              </>
            )}
          </div>
          <ErrorText>{error}</ErrorText>
          <div className="flex gap-2">
            {form.id && (
              <Button variant="danger" onClick={() => { run((s) => ({ nextState: setProductArchived(s, form.id!, true) })); setNotice('Product hidden. Find it under the Hidden filter.'); setForm(null); }}>
                Hide product
              </Button>
            )}
            <Button type="submit" className="flex-1">Save product</Button>
          </div>
        </Modal>
      )}

      {labelProduct && (
        <Modal title={`Barcode labels: ${labelProduct.name}`} onClose={() => setLabelId('')} onSubmit={() => onPrintLabels(labelProduct, labels)}>
          <div className="flex flex-col items-center rounded-xl border border-dashed border-slate-300 p-3">
            <div className="text-xs font-bold">{labelProduct.name} · {formatLkr(labelProduct.priceLkr)}</div>
            <BarcodeSvg value={labelProduct.barcode} height={46} width={1.6} />
          </div>
          <Field label="How many labels? (1-100)"><input type="number" min="1" max="100" value={labelCount} onChange={(e) => setLabelCount(e.target.value)} className={inputClass} /></Field>
          <Button type="submit" className="w-full"><Printer className="h-4 w-4" /> Print {labels} labels</Button>
        </Modal>
      )}
    </div>
  );
};
