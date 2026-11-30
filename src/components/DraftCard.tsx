import { MessageCircle, Minus, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { formatPaise } from '../lib/hindi-numbers';
import { generateBillText, getWhatsAppLink } from '../lib/whatsapp';
import type { SaleDraft } from '../types';
import { ConfirmButton } from './ConfirmButton';

interface DraftCardProps {
  draft: SaleDraft;
  shopName: string;
  onUpdate: (updated: SaleDraft) => void;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
}

export function DraftCard({
  draft,
  shopName,
  onUpdate,
  onConfirm,
  onCancel,
}: DraftCardProps) {
  const [isConfirming, setIsConfirming] = useState(false);

  const handleQtyChange = (index: number, delta: number) => {
    const items = draft.items
      .map((item, idx) =>
        idx === index ? { ...item, qty: Math.max(1, item.qty + delta) } : item
      );
    onUpdate({ ...draft, items });
  };

  const handleCashChange = (rupeesStr: string) => {
    const rupees = Math.max(0, Number(rupeesStr) || 0);
    onUpdate({ ...draft, cash_paise: Math.round(rupees * 100) });
  };

  const handleUpiChange = (rupeesStr: string) => {
    const rupees = Math.max(0, Number(rupeesStr) || 0);
    onUpdate({ ...draft, upi_paise: Math.round(rupees * 100) });
  };

  const handleConfirmClick = async () => {
    if (isConfirming) return;
    setIsConfirming(true);
    try {
      await onConfirm();
    } finally {
      setIsConfirming(false);
    }
  };

  const billText = generateBillText(shopName, draft);
  const waUrl = getWhatsAppLink(draft.customer_phone ?? '', billText);

  return (
    <div className="rounded-2xl border-2 border-navy dark:border-amber-400 bg-white dark:bg-slate-900 p-4 shadow-md space-y-4">
      <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-2 gap-2">
        <div className="min-w-0 flex-1">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {draft.intent === 'reservation' ? 'Reservation Draft' : 'Sale Draft'}
          </span>
          <input
            type="text"
            value={draft.customer_name ?? ''}
            onChange={(e) =>
              onUpdate({
                ...draft,
                customer_name: e.target.value || null,
                customer_id: null,
              })
            }
            placeholder="Walk-in Customer (type name)"
            className="w-full mt-0.5 text-lg font-bold text-navy dark:text-slate-100 bg-transparent border-b border-dashed border-slate-300 dark:border-slate-700 focus:outline-none focus:border-navy"
          />
        </div>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel draft"
          className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Items */}
      <div className="space-y-2">
        {draft.items.map((item, idx) => (
          <div
            key={item.product_id}
            className="flex items-center justify-between bg-slate-50 rounded-xl p-2.5 gap-2"
          >
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-slate-900 truncate">{item.product_name}</p>
              <p className="text-sm text-slate-600">
                {formatPaise(item.unit_price_paise)} × {item.qty} ={' '}
                <span className="font-bold text-navy">
                  {formatPaise(item.unit_price_paise * item.qty)}
                </span>
              </p>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleQtyChange(idx, -1)}
                aria-label="Decrease quantity"
                className="min-h-[48px] min-w-[48px] rounded-xl bg-white border border-slate-300 flex items-center justify-center"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center font-bold">{item.qty}</span>
              <button
                type="button"
                onClick={() => handleQtyChange(idx, 1)}
                aria-label="Increase quantity"
                className="min-h-[48px] min-w-[48px] rounded-xl bg-white border border-slate-300 flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Payment Breakdown */}
      {draft.intent !== 'reservation' && (
        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Cash (₹)
            </label>
            <input
              type="number"
              min={0}
              value={draft.cash_paise / 100}
              onChange={(e) => handleCashChange(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2 text-base font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              UPI (₹) <span className="text-amber-600">(unverified)</span>
            </label>
            <input
              type="number"
              min={0}
              value={draft.upi_paise / 100}
              onChange={(e) => handleUpiChange(e.target.value)}
              className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2 text-base font-semibold"
            />
          </div>
        </div>
      )}

      {/* Totals */}
      <div className="rounded-xl bg-navy/5 p-3 space-y-1">
        <div className="flex justify-between text-base font-bold text-navy">
          <span>Total Bill</span>
          <span>{formatPaise(draft.total_paise)}</span>
        </div>
        {draft.credit_paise > 0 && (
          <div className="flex justify-between text-sm font-semibold text-red-600">
            <span>Udhaar / Credit</span>
            <span>{formatPaise(draft.credit_paise)}</span>
          </div>
        )}
        {draft.return_paise > 0 && (
          <div className="flex justify-between text-sm font-semibold text-green-700">
            <span>Change Return</span>
            <span>{formatPaise(draft.return_paise)}</span>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-col sm:flex-row gap-2">
        <ConfirmButton onConfirm={() => void handleConfirmClick()} disabled={isConfirming} />
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="min-h-[48px] rounded-xl border-2 border-green-600 text-green-700 font-semibold px-4 py-3 flex items-center justify-center gap-2"
        >
          <MessageCircle className="w-5 h-5" />
          <span>WhatsApp Bill</span>
        </a>
      </div>
    </div>
  );
}
