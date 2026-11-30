import { MessageCircle, Receipt, RotateCcw } from 'lucide-react';
import { formatPaise } from '../lib/hindi-numbers';
import { generateBillTextFromSale, getWhatsAppLink } from '../lib/whatsapp';
import type { Sale } from '../types';

interface SaleCardProps {
  sale: Sale;
  shopName?: string;
  onReverse?: (saleId: string) => Promise<void>;
}

export function SaleCard({ sale, shopName = 'BusinessOne', onReverse }: SaleCardProps) {
  const timeStr = new Date(sale.created_at).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  const isReversed = sale.status === 'reversed';

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm space-y-2 ${
        isReversed
          ? 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/30 opacity-75'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
      }`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-navy dark:text-amber-400" />
          <span className="font-bold text-slate-900 dark:text-slate-100">
            {sale.customer_name || 'Walk-in Customer'}
          </span>
          {isReversed && (
            <span className="text-[11px] font-bold uppercase px-2 py-0.5 rounded bg-red-100 text-red-700">
              Reversed
            </span>
          )}
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">{timeStr}</span>
      </div>

      {sale.items && sale.items.length > 0 && (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          {sale.items.map((i) => `${i.product_name ?? 'Item'} ×${i.qty}`).join(', ')}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 dark:border-slate-800">
        <span className="font-bold text-navy dark:text-amber-400">
          {formatPaise(sale.total_paise)}
        </span>
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          {sale.cash_paise > 0 && (
            <span className="px-2 py-0.5 rounded bg-green-100 text-green-800">
              Cash {formatPaise(sale.cash_paise)}
            </span>
          )}
          {sale.upi_paise > 0 && (
            <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800">
              UPI (unverified) {formatPaise(sale.upi_paise)}
            </span>
          )}
          {sale.credit_paise > 0 && (
            <span className="px-2 py-0.5 rounded bg-red-100 text-red-700">
              Udhaar {formatPaise(sale.credit_paise)}
            </span>
          )}
          {!isReversed && (
            <a
              href={getWhatsAppLink('', generateBillTextFromSale(shopName, sale))}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Send WhatsApp bill"
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-green-600 text-green-700 dark:text-green-400 flex items-center gap-1"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Bill</span>
            </a>
          )}
          {!isReversed && onReverse && (
            <button
              type="button"
              onClick={() => void onReverse(sale.id)}
              aria-label="Reverse sale"
              className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reverse</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
