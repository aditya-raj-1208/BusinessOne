import { Download, Plus, Search, X } from 'lucide-react';
import { useState } from 'react';
import { ProductCard } from '../components/ProductCard';
import { dataLayer } from '../lib/data';
import { downloadCsv } from '../lib/export';
import type { MemberRole, Product } from '../types';

interface InventoryProps {
  shopId: string;
  role: MemberRole;
  products: Product[];
  onRefresh: () => Promise<void>;
}

export default function Inventory({
  shopId,
  role,
  products,
  onRefresh,
}: InventoryProps) {
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [name, setName] = useState('');
  const [sellingRupees, setSellingRupees] = useState('');
  const [costRupees, setCostRupees] = useState('');
  const [stockQty, setStockQty] = useState('');
  const [reorderLevel, setReorderLevel] = useState('5');
  const [saving, setSaving] = useState(false);

  const filtered = products.filter((p) => {
    if (lowStockOnly && p.stock_qty > p.reorder_level) return false;
    const q = search.toLowerCase();
    return (
      p.name.toLowerCase().includes(q) ||
      p.aliases.some((a) => a.toLowerCase().includes(q))
    );
  });

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSellingRupees('');
    setCostRupees('');
    setStockQty('10');
    setReorderLevel('5');
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.name);
    setSellingRupees(String(p.selling_price_paise / 100));
    setCostRupees(String((p.cost_price_paise ?? 0) / 100));
    setStockQty(String(p.stock_qty));
    setReorderLevel(String(p.reorder_level));
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        aliases: [name.trim().toLowerCase()],
        selling_price_paise: Math.round((Number(sellingRupees) || 0) * 100),
        cost_price_paise: Math.round((Number(costRupees) || 0) * 100),
        stock_qty: Math.max(0, Math.round(Number(stockQty) || 0)),
        reorder_level: Math.max(0, Math.round(Number(reorderLevel) || 5)),
      };

      if (editing) {
        await dataLayer.updateProduct(editing.id, payload);
      } else {
        await dataLayer.addProduct(shopId, payload);
      }
      await onRefresh();
      setShowModal(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-heading text-navy dark:text-amber-400">Inventory ({products.length})</h1>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'inventory.csv',
                ['Product Name', 'Selling Price (₹)', 'Stock Qty', 'Reorder Level'],
                products.map((p) => [
                  p.name,
                  (p.selling_price_paise / 100).toFixed(2),
                  p.stock_qty,
                  p.reorder_level,
                ])
              )
            }
            className="min-h-[44px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[44px] rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-semibold px-3.5 py-2 flex items-center gap-1 text-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search bolts, switches, paint..."
            className="w-full min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-11 pr-4 py-2 text-base"
          />
        </div>
        <button
          type="button"
          onClick={() => setLowStockOnly((prev) => !prev)}
          className={`min-h-[48px] px-3 rounded-xl border font-semibold text-sm shrink-0 ${
            lowStockOnly
              ? 'bg-amber-400 text-navy-dark border-amber-500'
              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-300 dark:border-slate-700'
          }`}
        >
          Low Stock
        </button>
      </div>

      {/* List */}
      <div className="space-y-2.5">
        {filtered.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            role={role}
            onEdit={openEdit}
          />
        ))}
      </div>

      {/* Add / Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-navy">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="min-h-[48px] min-w-[48px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Product Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    value={sellingRupees}
                    onChange={(e) => setSellingRupees(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                {role === 'owner' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Cost Price (₹)
                    </label>
                    <input
                      type="number"
                      value={costRupees}
                      onChange={(e) => setCostRupees(e.target.value)}
                      className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Stock Qty
                  </label>
                  <input
                    type="number"
                    value={stockQty}
                    onChange={(e) => setStockQty(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    value={reorderLevel}
                    onChange={(e) => setReorderLevel(e.target.value)}
                    className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
              </div>
            </div>

            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="w-full min-h-[48px] rounded-xl bg-navy text-white font-bold px-4 py-3 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
