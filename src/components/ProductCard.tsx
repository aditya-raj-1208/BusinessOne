import { AlertTriangle, Edit2, Package } from 'lucide-react';
import { formatPaise } from '../lib/hindi-numbers';
import type { MemberRole, Product } from '../types';

interface ProductCardProps {
  product: Product;
  role: MemberRole;
  onEdit?: (product: Product) => void;
}

export function ProductCard({ product, role, onEdit }: ProductCardProps) {
  const isLowStock = product.stock_qty <= product.reorder_level;

  return (
    <div
      className={`rounded-2xl border p-4 shadow-sm flex items-center justify-between gap-3 ${
        isLowStock
          ? 'border-amber-400 bg-amber-50/40 dark:bg-amber-950/20'
          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
      }`}
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <Package className="w-4 h-4 text-navy dark:text-amber-400 shrink-0" />
          <h3 className="font-bold text-slate-900 dark:text-slate-100 truncate">{product.name}</h3>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-sm">
          <span className="font-semibold text-navy dark:text-amber-300">
            Rate: {formatPaise(product.selling_price_paise)}
          </span>
          {role === 'owner' && product.cost_price_paise !== undefined && (
            <span className="text-slate-500 dark:text-slate-400">
              Cost: {formatPaise(product.cost_price_paise)}
            </span>
          )}
        </div>

        <div className="mt-1.5 flex items-center gap-2 text-sm">
          <span
            className={`inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-lg ${
              isLowStock
                ? 'bg-red-100 text-red-700'
                : 'bg-green-100 text-green-800'
            }`}
          >
            {isLowStock && <AlertTriangle className="w-3.5 h-3.5" />}
            Stock: {product.stock_qty}
          </span>
          <span className="text-xs text-slate-500">Min: {product.reorder_level}</span>
        </div>
      </div>

      {onEdit && (
        <button
          type="button"
          onClick={() => onEdit(product)}
          aria-label={`Edit ${product.name}`}
          className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-navy"
        >
          <Edit2 className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
