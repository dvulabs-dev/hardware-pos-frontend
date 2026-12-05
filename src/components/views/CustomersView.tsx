import React, { useState } from 'react';
import { Pencil, UserPlus } from 'lucide-react';
import { Customer, CustomerPayment, PosState } from '../../types';
import { recordCustomerPayment, saveCustomer } from '../../store/posEngine';
import { formatDateTime, formatLkr, roundMoney } from '../../utils/format';
import { HeaderSearch } from '../layout/HeaderSlots';
import { Button, cardClass, EmptyState, ErrorText, Field, inputClass, Modal, Run, StatCard } from '../ui';

const BLANK = { name: '', phone: '', address: '', type: 'Retail' as Customer['type'], creditLimit: '0' };

export const CustomersView: React.FC<{ state: PosState; run: Run }> = ({ state, run }) => {
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<(typeof BLANK & { id?: string }) | null>(null);
  const [payFor, setPayFor] = useState('');
  const [historyFor, setHistoryFor] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<CustomerPayment['method']>('cash');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const q = query.trim().toLowerCase();
  const rows = state.customers
    .filter((c) => !q || `${c.name} ${c.phone}`.toLowerCase().includes(q))
    .sort((a, b) => b.balanceLkr - a.balanceLkr);
  const owed = roundMoney(state.customers.reduce((s, c) => s + c.balanceLkr, 0));
  const payer = state.customers.find((c) => c.id === payFor);
  const viewed = state.customers.find((c) => c.id === historyFor);

  const history = viewed
    ? [
        ...state.sales.filter((s) => s.customerId === viewed.id).map((s) => ({ id: s.id, at: s.createdAt, text: `Bill ${s.invoiceNumber}${s.creditLkr ? ` (${formatLkr(s.creditLkr)} on credit)` : ''}`, amount: s.totalLkr })),
        ...state.customerPayments.filter((p) => p.customerId === viewed.id).map((p) => ({ id: p.id, at: p.createdAt, text: `Payment (${p.method})${p.note ? `: ${p.note}` : ''}`, amount: p.amountLkr })),
        ...state.returns.filter((r) => state.sales.find((s) => s.id === r.saleId)?.customerId === viewed.id).map((r) => ({ id: r.id, at: r.createdAt, text: `Return ${r.returnNumber}`, amount: r.amountLkr })),
      ].sort((a, b) => b.at.localeCompare(a.at))
    : [];

  const save = () => {
    if (!form) return;
    const res = run((s) => saveCustomer(s, { id: form.id, name: form.name, phone: form.phone, address: form.address, type: form.type, creditLimitLkr: Number(form.creditLimit) || 0 }));
    if (res.error) return setError(res.error);
    setForm(null);
  };

  const pay = () => {
    const res = run((s) => recordCustomerPayment(s, { customerId: payFor, amountLkr: Number(amount), method, note }));
    if (res.error) return setError(res.error);
    setPayFor('');
  };

  return (
    <div className="space-y-4 pb-8">
      <HeaderSearch value={query} onChange={setQuery} placeholder="Search name or phone..." />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <StatCard label="Customers" value={String(state.customers.length)} />
        <StatCard label="Total owed to you" value={formatLkr(owed)} />
        <Button className="col-span-2 h-full min-h-[56px] sm:col-span-1" onClick={() => { setError(''); setForm({ ...BLANK }); }}>
          <UserPlus className="h-5 w-5" /> Add customer
        </Button>
      </div>

      <ul className="grid gap-3 md:grid-cols-2 xl:block xl:divide-y xl:divide-slate-100 xl:rounded-2xl xl:border xl:border-slate-100 xl:bg-white xl:shadow-sm">
        {rows.length === 0 && (
          <li className={`${cardClass} md:col-span-2 xl:border-0 xl:shadow-none`}>
            <EmptyState art="helmet" title="No customers found" hint="Add a customer to sell on credit." />
          </li>
        )}
        {rows.map((c) => (
          <li key={c.id} className={`${cardClass} flex flex-wrap content-start items-center gap-3 p-3.5 xl:rounded-none xl:border-0 xl:shadow-none`}>
            <div className="min-w-0 flex-1 basis-full xl:min-w-[180px] xl:basis-0">
              <div className="text-sm font-bold text-slate-900">{c.name}</div>
              <div className="text-xs text-slate-500">{c.type} · {c.phone || 'No phone'}</div>
            </div>
            <div className="xl:text-right">
              <div className={`text-sm font-bold ${c.balanceLkr > 0 ? 'text-amber-800' : 'text-emerald-700'}`}>{c.balanceLkr > 0 ? `Owes ${formatLkr(c.balanceLkr)}` : 'Nothing owed'}</div>
              <div className="text-[11px] text-slate-500">Credit limit {formatLkr(c.creditLimitLkr)}</div>
            </div>
            <div className="flex w-full gap-1.5 xl:ml-auto xl:w-auto">
              <Button className="flex-1 whitespace-nowrap !px-3 xl:flex-none" disabled={c.balanceLkr <= 0} onClick={() => { setPayFor(c.id); setAmount(''); setNote(''); setMethod('cash'); setError(''); }}>Receive payment</Button>
              <Button variant="secondary" className="!px-3" onClick={() => setHistoryFor(c.id)}>History</Button>
              <Button variant="secondary" className="!px-3" aria-label={`Edit ${c.name}`} onClick={() => { setError(''); setForm({ id: c.id, name: c.name, phone: c.phone, address: c.address, type: c.type, creditLimit: String(c.creditLimitLkr) }); }}><Pencil className="h-4 w-4" /></Button>
            </div>
          </li>
        ))}
      </ul>

      {form && (
        <Modal title={form.id ? 'Edit customer' : 'Add customer'} onClose={() => setForm(null)} onSubmit={save}>
          <Field label="Name"><input required autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} /></Field>
          <Field label="Phone"><input type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} /></Field>
          <Field label="Address"><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} /></Field>
          <Field label="Type">
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Customer['type'] })} className={inputClass}>
              <option>Retail</option>
              <option>Contractor</option>
            </select>
          </Field>
          <Field label="Credit limit (LKR, 0 = no credit)"><input type="number" min="0" value={form.creditLimit} disabled={state.activeRole !== 'Owner'} onChange={(e) => setForm({ ...form, creditLimit: e.target.value })} className={`${inputClass} disabled:bg-slate-100`} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Save customer</Button>
        </Modal>
      )}

      {payer && (
        <Modal title={`Payment from ${payer.name}`} subtitle={`Owes ${formatLkr(payer.balanceLkr)}`} onClose={() => setPayFor('')} onSubmit={pay}>
          <Field label="Amount (LKR)"><input autoFocus type="number" min="0" step="any" value={amount} onChange={(e) => { setAmount(e.target.value); setError(''); }} className={`${inputClass} text-lg font-bold`} /></Field>
          <Button variant="soft" onClick={() => setAmount(String(payer.balanceLkr))}>Full amount</Button>
          <Field label="Paid by">
            <select value={method} onChange={(e) => setMethod(e.target.value as CustomerPayment['method'])} className={inputClass}>
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="bank">Bank transfer</option>
            </select>
          </Field>
          <Field label="Note (optional)"><input value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} /></Field>
          <ErrorText>{error}</ErrorText>
          <Button type="submit" className="w-full">Record payment</Button>
        </Modal>
      )}

      {viewed && (
        <Modal wide title={`${viewed.name}: history`} subtitle={`Currently owes ${formatLkr(viewed.balanceLkr)}`} onClose={() => setHistoryFor('')}>
          {history.length === 0 && <EmptyState art="tape" title="No activity yet" hint="Bills and payments will show here." />}
          <ul className="divide-y divide-slate-100">
            {history.map((h) => (
              <li key={h.id} className="flex justify-between gap-3 py-2.5 text-sm">
                <span>{h.text}<span className="block text-xs text-slate-500">{formatDateTime(h.at)}</span></span>
                <span className="whitespace-nowrap font-bold">{formatLkr(h.amount)}</span>
              </li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
};
