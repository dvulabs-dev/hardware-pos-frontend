import React, { useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { PosState } from '../../types';
import { addExpense, summarisePeriod } from '../../store/posEngine';
import { formatDateTime, formatLkr, roundMoney, roundQty } from '../../utils/format';
import { Button, cardClass, Chip, downloadCsv, EmptyState, ErrorText, Field, inputClass, Modal, Run, StatCard } from '../ui';

const PERIODS = [
  { label: 'Today', days: 1 },
  { label: 'Last 7 days', days: 7 },
  { label: 'Last 30 days', days: 30 },
  { label: 'All time', days: 0 },
];

const Bars: React.FC<{ title: string; rows: [string, number][] }> = ({ title, rows }) => {
  const max = Math.max(1, ...rows.map(([, v]) => v));
  return (
    <section className={`${cardClass} space-y-3 p-4`}>
      <h2 className="text-sm font-bold">{title}</h2>
      {rows.length === 0 && <EmptyState art="paint" title="No sales in this period" hint="Choose a longer period." />}
      {rows.map(([name, value]) => (
        <div key={name}>
          <div className="flex justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">{name}</span>
            <span className="text-slate-600">{formatLkr(value)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full bg-teal-600" style={{ width: `${(value / max) * 100}%` }} />
          </div>
        </div>
      ))}
    </section>
  );
};

export const ReportsView: React.FC<{ state: PosState; run: Run }> = ({ state, run }) => {
  const [days, setDays] = useState(1);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Transport');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const from = new Date(0);
  if (days > 0) {
    from.setTime(Date.now());
    from.setHours(0, 0, 0, 0);
    from.setDate(from.getDate() - (days - 1));
  }
  const r = summarisePeriod(state, from);
  const sales = state.sales.filter((s) => new Date(s.createdAt) >= from);
  const expenses = state.expenses.filter((e) => new Date(e.createdAt) >= from);

  const byProduct = new Map<string, number>();
  const byCategory = new Map<string, number>();
  for (const sale of sales) {
    const ratio = sale.subtotalLkr ? sale.totalLkr / sale.subtotalLkr : 1;
    for (const item of sale.items) {
      const value = item.unitPriceLkr * roundQty(item.quantity - (item.returnedQty || 0)) * ratio;
      if (value <= 0) continue;
      const cat = state.products.find((p) => p.id === item.productId)?.category || 'Other';
      byProduct.set(item.name, roundMoney((byProduct.get(item.name) || 0) + value));
      byCategory.set(cat, roundMoney((byCategory.get(cat) || 0) + value));
    }
  }
  const top = (map: Map<string, number>) => [...map].sort((a, b) => b[1] - a[1]).slice(0, 6);

  const active = state.products.filter((p) => !p.archived);
  const stockCost = roundMoney(active.reduce((s, p) => s + p.stock * p.costPriceLkr, 0));
  const stockRetail = roundMoney(active.reduce((s, p) => s + p.stock * p.priceLkr, 0));

  const exportSales = () =>
    downloadCsv('sales.csv', [
      ['Invoice', 'Date', 'Customer', 'Cashier', 'Payment', 'Subtotal', 'Discount', 'Total', 'On credit'],
      ...sales.map((s) => [s.invoiceNumber, formatDateTime(s.createdAt), s.customerName, s.cashierName, s.paymentMethod, s.subtotalLkr, s.discountLkr, s.totalLkr, s.creditLkr]),
    ]);

  const saveExpense = () => {
    const res = run((s) => addExpense(s, { category, note, amountLkr: Number(amount) }));
    if (res.error) return setError(res.error);
    setExpenseOpen(false);
  };

  return (
    <div className="space-y-4 pb-8">
      <div className="flex flex-wrap items-center gap-2">
        {PERIODS.map((p) => <Chip key={p.label} active={days === p.days} onClick={() => setDays(p.days)}>{p.label}</Chip>)}
        <div className="ml-auto flex gap-2">
          <Button variant="secondary" onClick={exportSales}><Download className="h-4 w-4" /> Export sales</Button>
          <Button onClick={() => { setAmount(''); setNote(''); setError(''); setExpenseOpen(true); }}><Plus className="h-4 w-4" /> Add expense</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Net sales" value={formatLkr(r.netSalesLkr)} note={`${r.bills} bills, returns ${formatLkr(r.returnsLkr)}`} />
        <StatCard label="Gross profit" value={formatLkr(r.grossProfitLkr)} note="Sales less cost of goods" />
        <StatCard label="Expenses" value={formatLkr(r.expensesLkr)} />
        <StatCard label="Net profit" value={formatLkr(r.netProfitLkr)} />
        <StatCard label="Cash movement" value={formatLkr(r.cashInDrawerLkr)} note="Cash in, less refunds and expenses" />
        <StatCard label="Card and bank" value={formatLkr(r.cardAndBankLkr)} />
        <StatCard label="Sold on credit" value={formatLkr(r.creditGivenLkr)} />
        <StatCard label="Stock value now" value={formatLkr(stockCost)} note={`Selling value ${formatLkr(stockRetail)}`} />
      </div>

      <div className="grid gap-3 md:grid-cols-2 md:items-start lg:gap-4">
        <Bars title="Best selling products" rows={top(byProduct)} />
        <Bars title="Sales by category" rows={top(byCategory)} />
      </div>

      <section className={`${cardClass} p-4`}>
        <h2 className="mb-2 text-sm font-bold">Expenses</h2>
        {expenses.length === 0 ? (
          <p className="text-xs text-slate-500">No expenses recorded in this period.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {expenses.map((e) => (
              <li key={e.id} className="flex justify-between gap-3 py-2 text-sm">
                <span>{e.category}{e.note && `: ${e.note}`}<span className="block text-xs text-slate-500">{formatDateTime(e.createdAt)} · {e.recordedBy}</span></span>
                <span className="font-bold">{formatLkr(e.amountLkr)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {expenseOpen && (
        <Modal title="Add expense" subtitle="Money paid out of the shop" onClose={() => setExpenseOpen(false)} onSubmit={saveExpense}>
          <Field label="Amount (LKR)"><input autoFocus type="number" min="0" step="any" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} className={inputClass} /></Field>
          <Field label="Type">
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {['Transport', 'Wages', 'Utilities', 'Rent', 'Supplies', 'Other'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </Field>
          <Field label="Note"><input value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Save expense</Button>
        </Modal>
      )}
    </div>
  );
};
