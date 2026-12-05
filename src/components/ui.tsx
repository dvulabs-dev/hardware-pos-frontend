import React from 'react';
import { X } from 'lucide-react';
import { ArtKind, PosState } from '../types';
import { Illustration } from './ProductArt';

export type Run = <T extends { nextState: PosState; error?: string }>(
  action: (state: PosState) => T
) => T;

export const inputClass =
  'min-h-[46px] w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20';

export const cardClass = 'rounded-2xl border border-slate-100 bg-white shadow-sm';

const VARIANTS = {
  primary: 'bg-teal-600 text-white hover:bg-teal-700',
  secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
  soft: 'bg-teal-50 text-teal-800 hover:bg-teal-100',
  danger: 'bg-rose-50 text-rose-700 hover:bg-rose-100',
};

export const Button: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }
> = ({ variant = 'primary', className = '', type = 'button', ...props }) => (
  <button
    type={type}
    className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    {...props}
  />
);

export const Field: React.FC<{ label: string; className?: string; children: React.ReactNode }> = ({
  label,
  className = '',
  children,
}) => (
  <label className={`block ${className}`}>
    <span className="mb-1 block text-xs font-semibold text-slate-600">{label}</span>
    {children}
  </label>
);

export const Modal: React.FC<{
  title: string;
  subtitle?: string;
  onClose: () => void;
  onSubmit?: () => void;
  wide?: boolean;
  children: React.ReactNode;
}> = ({ title, subtitle, onClose, onSubmit, wide, children }) => (
  <div
    className="fixed inset-0 z-50 !m-0 flex items-center justify-center bg-slate-900/50 p-3 no-print"
    role="dialog"
    aria-modal="true"
    aria-label={title}
  >
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit?.();
      }}
      className={`max-h-[94vh] w-full space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl ${
        wide ? 'max-w-2xl' : 'max-w-md'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">{title}</h2>
          {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
          aria-label="Close"
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      {children}
    </form>
  </div>
);

export const ErrorText: React.FC<{ children: React.ReactNode }> = ({ children }) =>
  children ? (
    <div role="alert" className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
      {children}
    </div>
  ) : null;

export const EmptyState: React.FC<{ art: ArtKind; title: string; hint: string }> = ({
  art,
  title,
  hint,
}) => (
  <div className="flex flex-col items-center px-4 py-8 text-center">
    <Illustration kind={art} className="h-20 w-20" />
    <p className="mt-2 text-sm font-semibold text-slate-800">{title}</p>
    <p className="mt-1 max-w-xs text-xs text-slate-500">{hint}</p>
  </div>
);

export const StatCard: React.FC<{ label: string; value: string; note?: string }> = ({
  label,
  value,
  note,
}) => (
  <div className={`${cardClass} p-4`}>
    <div className="text-xs text-slate-500">{label}</div>
    <div className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">{value}</div>
    {note && <div className="mt-1 text-[11px] text-slate-500">{note}</div>}
  </div>
);

export const Chip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={`min-h-[40px] shrink-0 rounded-xl px-3.5 text-xs font-semibold ${
      active ? 'bg-teal-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
    }`}
  >
    {children}
  </button>
);

export function downloadCsv(filename: string, rows: (string | number)[][]): void {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          let text = String(cell);
          // Stop spreadsheet apps treating user-entered text as a formula.
          if (typeof cell === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
          return `"${text.replace(/"/g, '""')}"`;
        })
        .join(',')
    )
    .join('\r\n');
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
