import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPlus,
  ShieldCheck,
  ShieldAlert,
  X,
} from 'lucide-react';
import { PosState, WarrantyRecord } from '../types';
import { formatDateOnly, formatDateTime } from '../utils/format';
import { HeaderSearch } from './layout/HeaderSlots';

interface WarrantiesViewProps {
  state: PosState;
  onRecordClaim: (params: {
    warrantyId: string;
    issue: string;
    resolution: string;
  }) => { error?: string };
}

export const WarrantiesView: React.FC<WarrantiesViewProps> = ({
  state,
  onRecordClaim,
}) => {
  const [query, setQuery] = useState('');
  const [claimTarget, setClaimTarget] = useState<WarrantyRecord | null>(null);
  const [issueText, setIssueText] = useState('');
  const [resolutionText, setResolutionText] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const filteredWarranties = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.warranties;
    return state.warranties.filter(
      (w) =>
        w.serialNumber.toLowerCase().includes(q) ||
        w.invoiceNumber.toLowerCase().includes(q) ||
        w.productName.toLowerCase().includes(q) ||
        w.customerName.toLowerCase().includes(q)
    );
  }, [state.warranties, query]);

  const handleOpenClaim = (warranty: WarrantyRecord) => {
    setClaimTarget(warranty);
    setIssueText('');
    setResolutionText('');
    setClaimError(null);
  };

  const handleSubmitClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimTarget) return;
    const res = onRecordClaim({
      warrantyId: claimTarget.id,
      issue: issueText,
      resolution: resolutionText,
    });
    if (res.error) {
      setClaimError(res.error);
      return;
    }
    setBanner(`Sample warranty claim recorded for serial ${claimTarget.serialNumber}.`);
    setClaimTarget(null);
  };

  return (
    <div className="space-y-5 pb-8">
      <HeaderSearch
        value={query}
        onChange={setQuery}
        placeholder="Search serial or invoice number..."
      />
      {state.warranties[0] && (
        <button
          type="button"
          onClick={() => setQuery(state.warranties[0].serialNumber)}
          className="min-h-[44px] rounded-xl border border-teal-200 bg-teal-50 px-4 text-sm font-semibold text-teal-800 hover:bg-teal-100"
        >
          Try seeded serial: {state.warranties[0].serialNumber}
        </button>
      )}

      {banner && (
        <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3 text-sm font-medium text-teal-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-teal-700" />
            <span>{banner}</span>
          </div>
          <button type="button" onClick={() => setBanner(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Warranty Cards */}
      {filteredWarranties.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-slate-400" />
          <p className="mt-2 text-base font-semibold text-slate-800">
            No warranty records found
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Check the serial number or invoice number, or sell a Cordless drill from New bill.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredWarranties.map((warranty) => {
            const isActive = new Date(warranty.warrantyEndDate).getTime() >= Date.now();
            return (
              <div
                key={warranty.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                        {warranty.productName}
                      </div>
                      <div className="mt-0.5 font-mono text-lg font-extrabold text-slate-900">
                        {warranty.serialNumber}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                        isActive
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {isActive ? 'Under Warranty' : 'Expired'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <div className="text-slate-500">Invoice Number</div>
                      <div className="font-bold text-slate-900">
                        {warranty.invoiceNumber}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Customer</div>
                      <div className="font-bold text-slate-900">
                        {warranty.customerName}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Sale Date</div>
                      <div className="font-semibold text-slate-800">
                        {formatDateOnly(warranty.saleDate)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Warranty Ends</div>
                      <div className="font-semibold text-teal-800">
                        {formatDateOnly(warranty.warrantyEndDate)}
                      </div>
                    </div>
                  </div>

                  {/* Claims history */}
                  <div className="space-y-2">
                    <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Service / Claim History ({warranty.claims.length})
                    </div>
                    {warranty.claims.length === 0 ? (
                      <div className="text-xs text-slate-500 italic">
                        No claims recorded for this serial.
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {warranty.claims.map((claim) => (
                          <div
                            key={claim.id}
                            className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs space-y-1"
                          >
                            <div className="flex justify-between gap-2 font-semibold text-slate-900">
                              <span>{claim.issue}</span>
                              <span className="text-slate-500 font-normal">
                                {formatDateTime(claim.createdAt)}
                              </span>
                            </div>
                            <div className="text-slate-700">
                              Resolution: {claim.resolution}
                            </div>
                            <div className="text-[11px] text-slate-500">
                              Recorded by {claim.recordedBy}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleOpenClaim(warranty)}
                  className="min-h-[46px] w-full flex items-center justify-center gap-2 rounded-xl border border-teal-600 bg-white px-4 text-sm font-semibold text-teal-700 hover:bg-teal-50 active:scale-[0.99]"
                >
                  <ClipboardPlus className="h-4 w-4" />
                  Record sample claim
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Record Claim Modal */}
      {claimTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 no-print"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitClaim}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Record Warranty Claim
                </h2>
                <p className="text-xs text-slate-500">
                  {claimTarget.productName} • Serial{' '}
                  <span className="font-mono font-semibold text-slate-800">
                    {claimTarget.serialNumber}
                  </span>{' '}
                  • {claimTarget.invoiceNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setClaimTarget(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Reported Issue *
              </label>
              <textarea
                rows={3}
                required
                value={issueText}
                onChange={(e) => {
                  setIssueText(e.target.value);
                  setClaimError(null);
                }}
                placeholder="e.g. Trigger switch intermittent under load"
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Action / Resolution
              </label>
              <input
                type="text"
                value={resolutionText}
                onChange={(e) => setResolutionText(e.target.value)}
                placeholder="e.g. Sent to service centre / replaced switch assembly"
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            {claimError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-800">
                {claimError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setClaimTarget(null)}
                className="min-h-[48px] rounded-xl border border-slate-300 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700"
              >
                Save Claim
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
