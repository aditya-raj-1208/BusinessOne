import { AlertTriangle, ArrowRight, Calendar, Download, IndianRupee, MessageCircle, Mic, Moon, Sun, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SaleCard } from '../components/SaleCard';
import { downloadCsv } from '../lib/export';
import { formatPaise } from '../lib/hindi-numbers';
import { getWhatsAppLink } from '../lib/whatsapp';
import type { DailySummary, Product, Sale, Shop } from '../types';

interface HomeProps {
  shop: Shop | null;
  summary: DailySummary;
  products: Product[];
  sales: Sale[];
  isDark: boolean;
  onToggleTheme: () => void;
  onReverseSale: (saleId: string) => Promise<void>;
  onOpenMunimji: () => void;
  onOpenInventory: () => void;
}

export default function Home({
  shop,
  summary,
  products,
  sales,
  isDark,
  onToggleTheme,
  onReverseSale,
  onOpenMunimji,
  onOpenInventory,
}: HomeProps) {
  const [statsView, setStatsView] = useState<'today' | 'monthly'>('today');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'yesterday' | '2days' | 'custom'>('all');
  const [customDate, setCustomDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  });

  const filteredSales = useMemo(() => {
    if (dateFilter === 'all') return sales;
    const target = new Date();
    if (dateFilter === 'yesterday') target.setDate(target.getDate() - 1);
    else if (dateFilter === '2days') target.setDate(target.getDate() - 2);
    else if (dateFilter === 'custom' && customDate) {
      const [y, m, day] = customDate.split('-').map(Number);
      return sales.filter((s) => {
        const sd = new Date(s.created_at);
        return sd.getFullYear() === y && sd.getMonth() + 1 === m && sd.getDate() === day;
      });
    }
    const targetStr = target.toDateString();
    return sales.filter((s) => new Date(s.created_at).toDateString() === targetStr);
  }, [sales, dateFilter, customDate]);

  const filteredDateTotal = useMemo(
    () =>
      filteredSales
        .filter((s) => s.status === 'confirmed')
        .reduce((sum, s) => sum + s.total_paise, 0),
    [filteredSales]
  );

  const monthlyStats = useMemo(() => {
    const map = new Map<string, { label: string; summary: DailySummary }>();
    for (const s of sales) {
      if (s.status !== 'confirmed') continue;
      const d = new Date(s.created_at);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-IN', { month: 'long', year: 'numeric' });
      const cur = map.get(key) ?? {
        label,
        summary: { total_sales_paise: 0, cash_paise: 0, upi_paise: 0, credit_paise: 0, sale_count: 0 },
      };
      cur.summary.total_sales_paise += s.total_paise;
      cur.summary.cash_paise += s.cash_paise;
      cur.summary.upi_paise += s.upi_paise;
      cur.summary.credit_paise += s.credit_paise;
      cur.summary.sale_count += 1;
      map.set(key, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [sales]);

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('');
  const activeMonth =
    monthlyStats.find(([k]) => k === selectedMonthKey)?.[1] ?? monthlyStats[0]?.[1];

  const displayedSummary: DailySummary =
    statsView === 'today'
      ? summary
      : activeMonth?.summary ?? {
          total_sales_paise: 0,
          cash_paise: 0,
          upi_paise: 0,
          credit_paise: 0,
          sale_count: 0,
        };

  const lowStockProducts = products.filter((p) => p.stock_qty <= p.reorder_level);

  const hisaabText = [
    `*${shop?.name ?? 'BusinessOne'}* — ${
      statsView === 'today'
        ? `Aaj Ka Hisaab (${new Date().toLocaleDateString('en-IN')})`
        : `Monthly Hisaab (${activeMonth?.label ?? ''})`
    }`,
    `Total Bills: ${displayedSummary.sale_count}`,
    `Total Bikri: ${formatPaise(displayedSummary.total_sales_paise)}`,
    `Cash: ${formatPaise(displayedSummary.cash_paise)}`,
    `UPI (unverified): ${formatPaise(displayedSummary.upi_paise)}`,
    `Udhaar: ${formatPaise(displayedSummary.credit_paise)}`,
  ].join('\n');

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Namaste 🙏
          </p>
          <h1 className="text-heading text-navy dark:text-amber-400 truncate">
            {shop?.name ?? 'BusinessOne'}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[48px] min-w-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-navy dark:text-amber-400 flex items-center justify-center"
          >
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={onOpenMunimji}
            className="min-h-[48px] rounded-xl bg-amber-400 text-navy-dark font-bold px-3.5 py-2 flex items-center gap-1.5 shadow-sm"
          >
            <Mic className="w-5 h-5" />
            <span>Munimji</span>
          </button>
        </div>
      </div>

      {/* Today / Monthly Sales Card */}
      <div className="rounded-2xl bg-navy dark:bg-slate-900 dark:border dark:border-slate-800 text-white p-5 shadow-md space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 bg-white/10 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setStatsView('today')}
              className={`px-3 py-1 rounded-lg text-xs font-bold ${
                statsView === 'today' ? 'bg-amber-400 text-navy-dark' : 'text-white/80'
              }`}
            >
              Aaj (Today)
            </button>
            <button
              type="button"
              onClick={() => setStatsView('monthly')}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 ${
                statsView === 'monthly' ? 'bg-amber-400 text-navy-dark' : 'text-white/80'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" />
              <span>Monthly Stats</span>
            </button>
          </div>
          <IndianRupee className="w-5 h-5 text-amber-400 shrink-0" />
        </div>

        {statsView === 'monthly' && monthlyStats.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1">
            {monthlyStats.map(([key, item]) => {
              const isSelected = (selectedMonthKey || monthlyStats[0][0]) === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedMonthKey(key)}
                  className={`shrink-0 px-3 py-1 rounded-lg text-xs font-bold border ${
                    isSelected
                      ? 'bg-white text-navy border-white'
                      : 'border-white/25 text-white/80'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold">
          <TrendingUp className="w-4 h-4" />
          <span>
            {statsView === 'today'
              ? `Aaj Ki Bikri (${displayedSummary.sale_count} bills)`
              : `${activeMonth?.label ?? 'Month'} (${displayedSummary.sale_count} bills)`}
          </span>
        </div>

        <div className="flex items-end justify-between gap-2">
          <p className="text-3xl font-extrabold tracking-tight">
            {formatPaise(displayedSummary.total_sales_paise)}
          </p>
          <a
            href={getWhatsAppLink('', hisaabText)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-semibold text-green-300 flex items-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Share Hisaab</span>
          </a>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/15 text-sm">
          <div>
            <p className="text-white/70 text-xs">Cash</p>
            <p className="font-bold text-green-300">{formatPaise(displayedSummary.cash_paise)}</p>
          </div>
          <div>
            <p className="text-white/70 text-xs">UPI (unverified)</p>
            <p className="font-bold text-amber-300">{formatPaise(displayedSummary.upi_paise)}</p>
          </div>
          <div>
            <p className="text-white/70 text-xs">Udhaar</p>
            <p className="font-bold text-red-300">{formatPaise(displayedSummary.credit_paise)}</p>
          </div>
        </div>
      </div>

      {/* Low Stock Alert */}
      {lowStockProducts.length > 0 && (
        <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 p-4 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-300">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <span>Low Stock ({lowStockProducts.length} items)</span>
            </div>
            <button
              type="button"
              onClick={onOpenInventory}
              className="min-h-[48px] text-sm font-bold text-navy dark:text-amber-300 flex items-center gap-1 px-2"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {lowStockProducts.slice(0, 4).map((p) => (
              <span
                key={p.id}
                className="text-xs font-semibold bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 text-slate-800 dark:text-slate-200 px-2.5 py-1 rounded-lg"
              >
                {p.name}: {p.stock_qty} left
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Recent Sales + Date Filter */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-navy dark:text-slate-100">
            Sales ({filteredSales.length})
          </h2>
          {filteredSales.length > 0 && (
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'sales_report.csv',
                  ['Date & Time', 'Customer', 'Items', 'Total (₹)', 'Cash (₹)', 'UPI (₹)', 'Udhaar (₹)', 'Status'],
                  filteredSales.map((s) => [
                    new Date(s.created_at).toLocaleString('en-IN'),
                    s.customer_name || 'Walk-in',
                    (s.items ?? []).map((i) => `${i.product_name ?? 'Item'} x${i.qty}`).join('; '),
                    (s.total_paise / 100).toFixed(2),
                    (s.cash_paise / 100).toFixed(2),
                    (s.upi_paise / 100).toFixed(2),
                    (s.credit_paise / 100).toFixed(2),
                    s.status,
                  ])
                )
              }
              className="min-h-[38px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          )}
        </div>

        {/* Date Filter Pills + Custom Date Picker */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '2days', label: '2 Days Ago' },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setDateFilter(pill.id)}
              className={`min-h-[36px] px-3 rounded-xl text-xs font-bold border ${
                dateFilter === pill.id
                  ? 'bg-navy dark:bg-amber-400 text-white dark:text-slate-950 border-navy dark:border-amber-400'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
          <input
            type="date"
            value={customDate}
            onChange={(e) => {
              setCustomDate(e.target.value);
              setDateFilter('custom');
            }}
            aria-label="Filter by date"
            className={`min-h-[36px] px-2.5 rounded-xl text-xs font-bold border ${
              dateFilter === 'custom'
                ? 'border-navy dark:border-amber-400 bg-navy/5 dark:bg-amber-400/10 text-navy dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
            }`}
          />
        </div>

        {dateFilter !== 'all' && (
          <p className="text-xs font-semibold text-navy dark:text-amber-300">
            Filtered Total: {formatPaise(filteredDateTotal)} ({filteredSales.length} bills)
          </p>
        )}

        {filteredSales.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center space-y-3">
            <p className="text-slate-600 dark:text-slate-400">
              Is date par koi bill nahi mila.
            </p>
            <button
              type="button"
              onClick={onOpenMunimji}
              className="min-h-[48px] rounded-xl bg-navy dark:bg-amber-500 text-white dark:text-slate-950 font-semibold px-5 py-3"
            >
              🎙️ Naya Bill Banayein
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredSales.slice(0, 15).map((sale) => (
              <SaleCard
                key={sale.id}
                sale={sale}
                shopName={shop?.name}
                onReverse={sale.status === 'confirmed' ? onReverseSale : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
