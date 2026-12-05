import React from 'react';
import { Printer, ShoppingCart } from 'lucide-react';
import { PosState, Quotation } from '../../types';
import { formatDateOnly, formatLkr, formatQtyWithUnit } from '../../utils/format';
import { Button, cardClass, EmptyState } from '../ui';

export const QuotesView: React.FC<{
  state: PosState;
  onPrint: (quote: Quotation) => void;
  onBill: (quote: Quotation) => void;
}> = ({ state, onPrint, onBill }) => (
  <div className="space-y-3 pb-8">
    <p className="text-sm text-slate-600">
      To make a quotation, add items on <span className="font-semibold">New bill</span> and press <span className="font-semibold">Quotation</span>.
    </p>
    {state.quotations.length === 0 && (
      <div className={cardClass}>
        <EmptyState art="trowel" title="No quotations yet" hint="Quotations are price estimates. They do not change stock." />
      </div>
    )}
    {state.quotations.map((q) => {
      const expired = new Date(q.validUntil).getTime() < Date.now();
      return (
        <article key={q.id} className={`${cardClass} flex flex-wrap items-center gap-3 p-4`}>
          <div className="min-w-[220px] flex-1">
            <div className="text-sm font-bold text-slate-900">{q.quoteNumber} · {q.customerName}</div>
            <div className="text-xs text-slate-500">{q.items.map((i) => `${i.name} (${formatQtyWithUnit(i.quantity, i.unit)})`).join(', ')}</div>
            <div className={`mt-1 text-xs font-semibold ${q.convertedInvoice ? 'text-emerald-700' : expired ? 'text-rose-700' : 'text-slate-600'}`}>
              {q.convertedInvoice ? `Billed as ${q.convertedInvoice}` : `${expired ? 'Expired' : 'Valid until'} ${formatDateOnly(q.validUntil)}`}
            </div>
          </div>
          <div className="text-base font-bold">{formatLkr(q.totalLkr)}</div>
          <div className="ml-auto flex gap-1.5">
            <Button variant="secondary" onClick={() => onPrint(q)}><Printer className="h-4 w-4" /> Print</Button>
            {!q.convertedInvoice && <Button onClick={() => onBill(q)}><ShoppingCart className="h-4 w-4" /> Make bill</Button>}
          </div>
        </article>
      );
    })}
  </div>
);
