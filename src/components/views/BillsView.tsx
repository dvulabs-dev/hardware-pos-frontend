import React, { useState } from 'react';
import { Printer, Undo2 } from 'lucide-react';
import { PosState, Sale } from '../../types';
import { returnSaleItems } from '../../store/posEngine';
import { formatDateTime, formatLkr, formatQtyWithUnit, roundQty } from '../../utils/format';
import { HeaderSearch } from '../layout/HeaderSlots';
import { A4InvoiceContent, ThermalReceiptContent } from '../PrintViews';
import { Button, cardClass, Chip, EmptyState, ErrorText, Field, inputClass, Modal, Run } from '../ui';

export const BillsView: React.FC<{
  state: PosState;
  run: Run;
  onPrintSale: (sale: Sale, kind: 'receipt' | 'a4') => void;
}> = ({ state, run, onPrintSale }) => {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [preview, setPreview] = useState<'receipt' | 'a4'>('receipt');
  const [returning, setReturning] = useState(false);
  const [qtys, setQtys] = useState<Record<string, string>>({});
  const [serials, setSerials] = useState<string[]>([]);
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const q = query.trim().toLowerCase();
  const rows = state.sales.filter(
    (s) =>
      !q ||
      [s.invoiceNumber, s.customerName, s.cashierName, ...s.items.flatMap((i) => [i.name, ...(i.serialNumbers || [])])].some((v) =>
        v.toLowerCase().includes(q)
      )
  );
  const sale = rows.find((s) => s.id === selectedId) || rows[0];
  const returns = sale ? state.returns.filter((r) => r.saleId === sale.id) : [];
  const canReturn = sale?.items.some((i) => i.quantity > (i.returnedQty || 0));

  const submitReturn = () => {
    if (!sale) return;
    const res = run((s) =>
      returnSaleItems(s, {
        saleId: sale.id,
        reason,
        lines: sale.items.map((i) => {
          const picked = serials.filter((sn) => i.serialNumbers?.includes(sn));
          return { productId: i.productId, quantity: i.serialNumbers?.length ? picked.length : Number(qtys[i.productId] || 0), serialNumbers: picked };
        }),
      })
    );
    if (res.error || !res.saleReturn) return setError(res.error || 'Could not record the return.');
    const r = res.saleReturn;
    setNotice(
      `${r.returnNumber} recorded. Give back ${formatLkr(r.cashRefundLkr)} in cash${r.accountCreditLkr ? ` and ${formatLkr(r.accountCreditLkr)} was taken off the account` : ''}.`
    );
    setReturning(false);
  };

  return (
    <div className="space-y-4 pb-8">
      <HeaderSearch value={query} onChange={setQuery} placeholder="Search bill, customer, item, serial..." />
      {notice && (
        <button type="button" onClick={() => setNotice('')} className="w-full rounded-xl bg-teal-50 px-4 py-3 text-left text-sm font-semibold text-teal-900">{notice}</button>
      )}
      <div className="grid gap-3 md:grid-cols-12 md:items-start lg:gap-4">
        <div className="max-h-[45vh] space-y-2 overflow-y-auto md:max-h-[calc(100dvh-6rem)] md:col-span-5">
          {rows.length === 0 && <div className={cardClass}><EmptyState art="tape" title="No bills found" hint="Try an invoice number or customer name." /></div>}
          {rows.map((s) => (
            <button key={s.id} type="button" onClick={() => setSelectedId(s.id)} className={`w-full rounded-2xl border-2 bg-white p-3.5 text-left shadow-sm ${sale?.id === s.id ? 'border-teal-600' : 'border-transparent'}`}>
              <div className="flex justify-between gap-2">
                <span className="text-sm font-bold">{s.invoiceNumber} · {s.customerName}</span>
                <span className="whitespace-nowrap text-sm font-bold">{formatLkr(s.totalLkr)}</span>
              </div>
              <div className="text-xs text-slate-500">
                {formatDateTime(s.createdAt)} · <span className="capitalize">{s.paymentMethod}</span>
                {state.returns.some((r) => r.saleId === s.id) && <span className="font-semibold text-amber-700"> · has return</span>}
              </div>
            </button>
          ))}
        </div>

        {sale && (
          <div className={`${cardClass} min-w-0 space-y-4 overflow-x-auto p-3 md:col-span-7 lg:p-4`}>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onPrintSale(sale, 'receipt')}><Printer className="h-4 w-4" /> Receipt</Button>
              <Button variant="secondary" onClick={() => onPrintSale(sale, 'a4')}><Printer className="h-4 w-4" /> A4 invoice</Button>
              <Button variant="danger" className="ml-auto" disabled={!canReturn} onClick={() => { setQtys({}); setSerials([]); setReason(''); setError(''); setReturning(true); }}>
                <Undo2 className="h-4 w-4" /> Return items
              </Button>
            </div>
            {returns.map((r) => (
              <div key={r.id} className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                <span className="font-bold">{r.returnNumber}</span> · {formatLkr(r.amountLkr)} · {r.lines.map((l) => `${l.name} (${formatQtyWithUnit(l.quantity, l.unit)})`).join(', ')} · {r.reason}
              </div>
            ))}
            <div className="flex gap-2">
              <Chip active={preview === 'receipt'} onClick={() => setPreview('receipt')}>80mm receipt</Chip>
              <Chip active={preview === 'a4'} onClick={() => setPreview('a4')}>A4 invoice</Chip>
            </div>
            {preview === 'receipt' ? <ThermalReceiptContent sale={sale} isPreview /> : <A4InvoiceContent sale={sale} isPreview />}
          </div>
        )}
      </div>

      {returning && sale && (
        <Modal title={`Return from ${sale.invoiceNumber}`} subtitle="Returned goods go back into stock" onClose={() => setReturning(false)} onSubmit={submitReturn}>
          {sale.items.map((i) => {
            const left = roundQty(i.quantity - (i.returnedQty || 0));
            if (left <= 0) return null;
            return (
              <div key={i.productId} className="space-y-2 rounded-xl border border-slate-200 p-3">
                <div className="text-sm font-semibold">{i.name} <span className="text-xs font-normal text-slate-500">({formatQtyWithUnit(left, i.unit)} can be returned)</span></div>
                {i.serialNumbers?.length ? (
                  // Serials still covered by a warranty record have not been returned yet.
                  i.serialNumbers
                    .filter((sn) => state.warranties.some((w) => w.serialNumber === sn) || !i.warrantyMonths)
                    .map((sn) => (
                      <label key={sn} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={serials.includes(sn)} onChange={(e) => { setError(''); setSerials((list) => (e.target.checked ? [...list, sn] : list.filter((x) => x !== sn))); }} className="h-4 w-4" />
                        {sn}
                      </label>
                    ))
                ) : (
                  <input type="number" min="0" max={left} step="any" aria-label={`${i.name} quantity to return`} placeholder="Quantity to return" value={qtys[i.productId] || ''} onChange={(e) => { setError(''); setQtys({ ...qtys, [i.productId]: e.target.value }); }} className={inputClass} />
                )}
              </div>
            );
          })}
          <Field label="Reason"><input value={reason} onChange={(e) => { setReason(e.target.value); setError(''); }} placeholder="e.g. Wrong size" className={inputClass} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Confirm return</Button>
        </Modal>
      )}
    </div>
  );
};
