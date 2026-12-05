import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from 'lucide-react';
import { DemoUser, LogoPreset, PosState, Role, Sale, ShopSnapshot } from '../types';
import { ThermalReceiptContent } from './PrintViews';
import { ShopLogo } from './ShopLogo';

interface SettingsViewProps {
  state: PosState;
  onSaveSettings: (settings: ShopSnapshot) => void;
  onAddUser: (name: string, role: Role) => void;
  onToggleUser: (userId: string) => void;
  onDeleteUser: (userId: string) => void;
  onRequestReset: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onSaveSettings,
  onAddUser,
  onToggleUser,
  onDeleteUser,
  onRequestReset,
}) => {
  const [draft, setDraft] = useState<ShopSnapshot>(state.settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<Role>('Cashier');

  useEffect(() => {
    setDraft(state.settings);
  }, [state.settings]);

  const handleSaveShop = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      ...draft,
      shopName: draft.shopName.trim() || 'Sri Construction',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, logoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim()) return;
    onAddUser(newUserName.trim(), newUserRole);
    setNewUserName('');
  };

  const previewSale: Sale = state.sales[0] || {
    id: 'preview',
    invoiceNumber: 'INV-0099',
    createdAt: new Date().toISOString(),
    cashierName: 'Kasun Fernando',
    customerName: 'Nimal Perera',
    items: [
      { productId: 'prod-bolt-m8', name: 'M8 bolt', sku: 'HW-BOLT-M8', unit: 'piece', unitPriceLkr: 35, unitCostLkr: 27, quantity: 10, lineTotalLkr: 350 },
    ],
    subtotalLkr: 350,
    discountLkr: 0,
    totalLkr: 350,
    paymentMethod: 'cash',
    cashReceivedLkr: 500,
    changeLkr: 150,
    creditLkr: 0,
    shopSnapshot: draft,
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Shop & Receipt Customisation + Live Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveShop}
          className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Shop & Receipt Settings
              </h2>
              <p className="text-xs text-slate-500">
                Updates apply to future receipts and A4 invoices. Past invoices keep their original snapshot.
              </p>
            </div>
            {savedNotice && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Shop Name
              </label>
              <input
                type="text"
                required
                value={draft.shopName}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, shopName: e.target.value }))
                }
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Contact Number
              </label>
              <input
                type="text"
                value={draft.contactNumber}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, contactNumber: e.target.value }))
                }
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Shop Address
              </label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, address: e.target.value }))
                }
                className="min-h-[46px] w-full rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Shop Logo
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <ShopLogo shop={draft} size="lg" />

                <label className="min-h-[44px] cursor-pointer inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-4 w-4 text-teal-700" />
                  Upload image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>

                {draft.logoDataUrl && (
                  <button
                    type="button"
                    onClick={() =>
                      setDraft((prev) => ({ ...prev, logoDataUrl: null }))
                    }
                    className="min-h-[44px] rounded-xl border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                  >
                    Remove uploaded logo
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {(['wrench', 'hammer', 'bolt', 'none'] as LogoPreset[]).map(
                  (preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          logoDataUrl: null,
                          logoPreset: preset,
                        }))
                      }
                      className={`min-h-[44px] flex items-center gap-2 rounded-xl border px-3 text-xs font-semibold capitalize ${
                        !draft.logoDataUrl && draft.logoPreset === preset
                          ? 'border-teal-600 bg-teal-50 text-teal-800 shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {preset !== 'none' && (
                        <ShopLogo
                          shop={{
                            shopName: draft.shopName,
                            logoDataUrl: null,
                            logoPreset: preset,
                          }}
                          size="sm"
                        />
                      )}
                      {preset === 'none' ? 'No icon' : `${preset} badge`}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1">
                Receipt Footer Message
              </label>
              <textarea
                rows={3}
                value={draft.receiptFooter}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, receiptFooter: e.target.value }))
                }
                className="w-full rounded-xl border border-slate-300 p-3 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              className="min-h-[48px] flex items-center gap-2 rounded-xl bg-teal-600 px-6 text-sm font-semibold text-white hover:bg-teal-700"
            >
              <Save className="h-4 w-4" />
              Save Shop Settings
            </button>
          </div>
        </form>

        {/* Live Receipt Preview */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-slate-50 p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide text-slate-600">
              Live Receipt Preview
            </h3>
            <span className="rounded-md bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
              Updates as you type
            </span>
          </div>
          <ThermalReceiptContent
            sale={previewSale}
            shopOverride={draft}
            isPreview
          />
        </div>
      </div>

      {/* Demo Users & Role Management */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Demo Users</h2>
              <p className="text-xs text-slate-500">
                Manage staff profiles for this browser demo. Production authentication & RBAC belong on a backend server.
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleCreateUser} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            required
            value={newUserName}
            onChange={(e) => setNewUserName(e.target.value)}
            placeholder="Staff member name (e.g. Dilshan Jayawardena)"
            className="min-h-[46px] flex-1 rounded-xl border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
          />
          <select
            value={newUserRole}
            onChange={(e) => setNewUserRole(e.target.value as Role)}
            className="min-h-[46px] rounded-xl border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-900 focus:border-teal-600 focus:outline-none"
          >
            <option value="Cashier">Cashier</option>
            <option value="Stock Clerk">Stock Clerk</option>
            <option value="Owner">Owner</option>
          </select>
          <button
            type="submit"
            className="min-h-[46px] flex items-center justify-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white hover:bg-teal-700"
          >
            <UserPlus className="h-4 w-4" />
            Add user
          </button>
        </form>

        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {state.users.map((user: DemoUser) => (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <div>
                <div className="text-sm font-bold text-slate-900">{user.name}</div>
                <div className="text-xs text-slate-500">Role: {user.role}</div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleUser(user.id)}
                  className={`min-h-[38px] rounded-lg px-3 text-xs font-semibold ${
                    user.active
                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {user.active ? 'Active' : 'Disabled'}
                </button>
                {state.users.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteUser(user.id)}
                    className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Remove ${user.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reset Demo Data */}
      <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Reset Demo Data</h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Restore the sample hardware catalogue, customers, suppliers, the seeded drill warranty and default shop details.
          </p>
        </div>
        <button
          type="button"
          onClick={onRequestReset}
          className="min-h-[48px] shrink-0 flex items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <RotateCcw className="h-4 w-4" />
          Reset demo data
        </button>
      </div>
    </div>
  );
};
