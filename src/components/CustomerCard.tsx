import { ChevronRight, User } from 'lucide-react';
import { formatPaise } from '../lib/hindi-numbers';
import type { Customer } from '../types';

interface CustomerCardProps {
  customer: Customer;
  onSelect: (customer: Customer) => void;
}

export function CustomerCard({ customer, onSelect }: CustomerCardProps) {
  const hasDue = customer.balance_due_paise > 0;

  return (
    <button
      type="button"
      onClick={() => onSelect(customer)}
      className="w-full min-h-[64px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm flex items-center justify-between gap-3 text-left active:bg-slate-50 dark:active:bg-slate-800"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-11 h-11 rounded-full bg-navy/10 dark:bg-amber-400/15 text-navy dark:text-amber-400 flex items-center justify-center shrink-0">
          <User className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate">{customer.name}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{customer.phone || 'No phone'}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <div className="text-right">
          <p className="text-xs text-slate-500">Bakaya</p>
          <p className={`font-bold ${hasDue ? 'text-red-600' : 'text-green-700'}`}>
            {formatPaise(customer.balance_due_paise)}
          </p>
        </div>
        <ChevronRight className="w-5 h-5 text-slate-400" />
      </div>
    </button>
  );
}
