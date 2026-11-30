import { ArrowLeft, ChevronRight, Download, Plus, Truck, X } from 'lucide-react';
import { useState } from 'react';
import { dataLayer } from '../lib/data';
import { downloadCsv } from '../lib/export';
import { formatPaise } from '../lib/hindi-numbers';
import type { LedgerEntry, Supplier } from '../types';

interface SupplierLedgerProps {
  shopId: string;
  suppliers: Supplier[];
  ledgerEntries: LedgerEntry[];
  onRefresh: () => Promise<void>;
}

export default function SupplierLedger({
  shopId,
  suppliers,
  ledgerEntries,
  onRefresh,
}: SupplierLedgerProps) {
  const [selected, setSelected] = useState<Supplier | null>(null);
  const [amountRupees, setAmountRupees] = useState('');
  const [note, setNote] = useState('');
  const [txError, setTxError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const selectedSupplier = selected
    ? suppliers.find((s) => s.id === selected.id) ?? selected
    : null;

  const handleTx = async (entryType: 'purchase' | 'payment') => {
    if (!selectedSupplier) return;
    setTxError(null);
    const cleaned = amountRupees.replace(/[^\d.]/g, '');
    const numeric = Number(cleaned);
    if (!cleaned || Number.isNaN(numeric) || numeric <= 0) {
      setTxError('Please enter a valid numeric amount in ₹ (e.g. 500)');
      return;
    }
    const amountPaise = Math.round(numeric * 100);

    setSaving(true);
    try {
      await dataLayer.recordSupplierTransaction(
        shopId,
        selectedSupplier.id,
        entryType,
        amountPaise,
        note.trim() || (entryType === 'purchase' ? 'Stock purchase' : 'Supplier payout')
      );
      setAmountRupees('');
      setNote('');
      await onRefresh();
    } catch (err) {
      setTxError(err instanceof Error ? err.message : 'Failed to save transaction');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSupplier = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      await dataLayer.addSupplier(shopId, {
        name: newName.trim(),
        phone: newPhone.trim(),
      });
      setNewName('');
      setNewPhone('');
      setShowAddModal(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  if (selectedSupplier) {
    const entries = ledgerEntries.filter((e) => e.entity_id === selectedSupplier.id);
    const totalPurchased = entries
      .filter((e) => e.entry_type === 'purchase')
      .reduce((sum, e) => sum + e.amount_paise, 0);
    const totalPaid = entries
      .filter((e) => e.entry_type === 'payment')
      .reduce((sum, e) => sum + Math.abs(e.amount_paise), 0);

    const handleExportSupplierBook = () => {
      downloadCsv(
        `${selectedSupplier.name.replace(/\s+/g, '_')}_ledger.csv`,
        ['Date & Time', 'Type', 'Note', 'Amount (₹)', 'Running Balance (₹)'],
        entries.map((e) => [
          new Date(e.created_at).toLocaleString('en-IN'),
          e.entry_type,
          e.note,
          (e.amount_paise / 100).toFixed(2),
          (e.running_balance_paise / 100).toFixed(2),
        ])
      );
    };

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              setSelected(null);
              setTxError(null);
            }}
            className="min-h-[48px] inline-flex items-center gap-2 font-bold text-navy dark:text-amber-400"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Suppliers</span>
          </button>
          <button
            type="button"
            onClick={handleExportSupplierBook}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export Book</span>
          </button>
        </div>

        <div className="rounded-2xl bg-navy dark:bg-slate-900 dark:border dark:border-slate-800 text-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-heading">{selectedSupplier.name}</h1>
              <p className="text-sm text-white/75">{selectedSupplier.phone || 'No phone'}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-white/70 block">Payable Balance</span>
              <span className="text-2xl font-extrabold text-amber-300">
                {formatPaise(selectedSupplier.balance_due_paise)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15 text-xs">
            <div>
              <p className="text-white/70">Total Purchases</p>
              <p className="font-bold text-sm text-white">{formatPaise(totalPurchased)}</p>
            </div>
            <div>
              <p className="text-white/70">Total Paid</p>
              <p className="font-bold text-sm text-green-300">{formatPaise(totalPaid)}</p>
            </div>
            <div>
              <p className="text-white/70">Entries</p>
              <p className="font-bold text-sm text-amber-300">{entries.length}</p>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={amountRupees}
            onChange={(e) => {
              setAmountRupees(e.target.value);
              setTxError(null);
            }}
            placeholder="Amount in ₹ (numbers only, e.g. 500)"
            className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (e.g., 10 boxes bolts)"
            className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
          />
          {txError && (
            <p className="text-xs font-semibold text-red-600 dark:text-red-400">{txError}</p>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleTx('purchase')}
              className="min-h-[48px] rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-bold disabled:opacity-60"
            >
              + Add Purchase
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleTx('payment')}
              className="min-h-[48px] rounded-xl bg-green-600 text-white font-bold disabled:opacity-60"
            >
              Pay Supplier
            </button>
          </div>
        </div>

        <div className="space-y-2">
          <h2 className="font-bold text-navy dark:text-slate-100">
            Supplier Book ({entries.length})
          </h2>
          {entries.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No transactions yet.</p>
          ) : (
            entries.map((e) => (
              <div
                key={e.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold capitalize">{e.entry_type}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{e.note}</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {new Date(e.created_at).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`font-bold ${
                      e.amount_paise > 0 ? 'text-red-600' : 'text-green-700'
                    }`}
                  >
                    {e.amount_paise > 0 ? '+' : ''}
                    {formatPaise(e.amount_paise)}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Bal: {formatPaise(e.running_balance_paise)}
                  </p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const handleExportSuppliers = () => {
    downloadCsv(
      'suppliers_ledger.csv',
      ['Supplier Name', 'Phone', 'Payable Balance (₹)'],
      suppliers.map((s) => [s.name, s.phone, (s.balance_due_paise / 100).toFixed(2)])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-heading text-navy dark:text-amber-400">Supplier Ledger</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportSuppliers}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="min-h-[40px] px-3 rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-bold flex items-center gap-1"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {suppliers.map((sup) => (
          <button
            key={sup.id}
            type="button"
            onClick={() => setSelected(sup)}
            className="w-full min-h-[64px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 dark:text-slate-100">{sup.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{sup.phone || 'No phone'}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-navy dark:text-amber-400">
                {formatPaise(sup.balance_due_paise)}
              </span>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </div>
          </button>
        ))}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy dark:text-amber-400">Add Supplier</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Supplier Name"
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone Number"
              className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleAddSupplier()}
              className="w-full min-h-[48px] rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-bold"
            >
              Save Supplier
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
