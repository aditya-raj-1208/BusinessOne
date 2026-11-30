import { ArrowLeft, Download, IndianRupee, MessageCircle } from 'lucide-react';
import { useState } from 'react';
import { CustomerCard } from '../components/CustomerCard';
import { dataLayer } from '../lib/data';
import { downloadCsv } from '../lib/export';
import { formatPaise } from '../lib/hindi-numbers';
import { generateBillTextFromSale, getWhatsAppLink } from '../lib/whatsapp';
import type { Customer, LedgerEntry, Sale } from '../types';

interface CustomerLedgerProps {
  shopId: string;
  shopName?: string;
  customers: Customer[];
  sales: Sale[];
  ledgerEntries: LedgerEntry[];
  onRefresh: () => Promise<void>;
}

interface BookRow {
  id: string;
  kind: 'sale' | 'payment' | 'reversal';
  title: string;
  subtitle: string;
  totalPaise: number;
  paidPaise: number;
  creditPaise: number;
  createdAt: string;
  sale?: Sale;
}

export default function CustomerLedger({
  shopId,
  shopName = 'BusinessOne',
  customers,
  sales,
  ledgerEntries,
  onRefresh,
}: CustomerLedgerProps) {
  const [selected, setSelected] = useState<Customer | null>(null);
  const [paymentRupees, setPaymentRupees] = useState('');
  const [overpayWarning, setOverpayWarning] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedCustomer = selected
    ? customers.find((c) => c.id === selected.id) ?? selected
    : null;

  const totalDue = customers.reduce((sum, c) => sum + Math.max(0, c.balance_due_paise), 0);

  const handleRecordPayment = async (forceFullAmount = false) => {
    if (!selectedCustomer) return;
    const amountPaise = Math.round((Number(paymentRupees) || 0) * 100);
    if (amountPaise <= 0) return;

    if (
      !forceFullAmount &&
      selectedCustomer.balance_due_paise >= 0 &&
      amountPaise > selectedCustomer.balance_due_paise
    ) {
      const extra = amountPaise - selectedCustomer.balance_due_paise;
      setOverpayWarning(
        `Bakaya ${formatPaise(selectedCustomer.balance_due_paise)} hai, ${formatPaise(extra)} extra hai. Kitna jama karun?`
      );
      return;
    }

    setSaving(true);
    setOverpayWarning(null);
    try {
      await dataLayer.recordCustomerPayment(shopId, selectedCustomer.id, amountPaise);
      setPaymentRupees('');
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  if (selectedCustomer) {
    const custSales = sales.filter(
      (s) =>
        s.status === 'confirmed' &&
        (s.customer_id === selectedCustomer.id ||
          (s.customer_name &&
            s.customer_name.toLowerCase() === selectedCustomer.name.toLowerCase()))
    );
    const custPayments = ledgerEntries.filter(
      (e) => e.entity_id === selectedCustomer.id && e.entry_type === 'payment'
    );

    const bookRows: BookRow[] = [
      ...custSales.map((s) => {
        const payParts: string[] = [];
        if (s.cash_paise > 0) payParts.push(`Cash ${formatPaise(s.cash_paise)}`);
        if (s.upi_paise > 0) payParts.push(`UPI ${formatPaise(s.upi_paise)}`);
        if (s.credit_paise > 0) payParts.push(`Udhaar ${formatPaise(s.credit_paise)}`);
        const itemsText =
          s.items && s.items.length > 0
            ? s.items.map((i) => `${i.product_name ?? 'Item'} ×${i.qty}`).join(', ')
            : 'Bill';
        return {
          id: s.id,
          kind: 'sale' as const,
          title: itemsText,
          subtitle: payParts.join(' • ') || 'Paid',
          totalPaise: s.total_paise,
          paidPaise: s.cash_paise + s.upi_paise,
          creditPaise: s.credit_paise,
          createdAt: s.created_at,
          sale: s,
        };
      }),
      ...custPayments.map((e) => ({
        id: e.id,
        kind: 'payment' as const,
        title: 'Payment Jama',
        subtitle: e.note,
        totalPaise: 0,
        paidPaise: Math.abs(e.amount_paise),
        creditPaise: 0,
        createdAt: e.created_at,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const totalPurchased = custSales.reduce((sum, s) => sum + s.total_paise, 0);
    const totalPaid =
      custSales.reduce((sum, s) => sum + s.cash_paise + s.upi_paise, 0) +
      custPayments.reduce((sum, p) => sum + Math.abs(p.amount_paise), 0);

    const monthlyMap = bookRows.reduce<
      Record<string, { purchased: number; paid: number; udhaar: number }>
    >((acc, row) => {
      const m = new Date(row.createdAt).toLocaleString('en-IN', {
        month: 'short',
        year: 'numeric',
      });
      if (!acc[m]) acc[m] = { purchased: 0, paid: 0, udhaar: 0 };
      acc[m].purchased += row.totalPaise;
      acc[m].paid += row.paidPaise;
      acc[m].udhaar += row.creditPaise;
      return acc;
    }, {});

    const handleExportCustomerBook = () => {
      downloadCsv(
        `${selectedCustomer.name.replace(/\s+/g, '_')}_book.csv`,
        ['Date & Time', 'Type', 'Details', 'Payment Info', 'Bill Total (₹)', 'Paid (₹)', 'Udhaar (₹)'],
        bookRows.map((r) => [
          new Date(r.createdAt).toLocaleString('en-IN'),
          r.kind,
          r.title,
          r.subtitle,
          (r.totalPaise / 100).toFixed(2),
          (r.paidPaise / 100).toFixed(2),
          (r.creditPaise / 100).toFixed(2),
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
              setOverpayWarning(null);
            }}
            className="min-h-[48px] inline-flex items-center gap-2 font-bold text-navy dark:text-amber-400"
          >
            <ArrowLeft className="w-5 h-5" />
            <span>Back to Customers</span>
          </button>
          <button
            type="button"
            onClick={handleExportCustomerBook}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Export Book</span>
          </button>
        </div>

        {/* Customer Header & Stats */}
        <div className="rounded-2xl bg-navy dark:bg-slate-900 dark:border dark:border-slate-800 text-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-heading">{selectedCustomer.name}</h1>
              <p className="text-sm text-white/75">{selectedCustomer.phone || 'No phone'}</p>
            </div>
            <div className="text-right">
              <span className="text-xs text-white/70 block">Current Bakaya</span>
              <span className="text-2xl font-extrabold text-amber-300">
                {formatPaise(selectedCustomer.balance_due_paise)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-white/15 text-xs">
            <div>
              <p className="text-white/70">Total Kharidari</p>
              <p className="font-bold text-sm text-white">{formatPaise(totalPurchased)}</p>
            </div>
            <div>
              <p className="text-white/70">Total Paid</p>
              <p className="font-bold text-sm text-green-300">{formatPaise(totalPaid)}</p>
            </div>
            <div>
              <p className="text-white/70">Total Bills</p>
              <p className="font-bold text-sm text-amber-300">{custSales.length}</p>
            </div>
          </div>
        </div>

        {/* Record payment */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
          <h2 className="font-bold text-navy dark:text-slate-100 flex items-center gap-2">
            <IndianRupee className="w-4 h-4" />
            <span>Payment Jama Karein</span>
          </h2>
          <div className="flex gap-2">
            <input
              type="number"
              min={0}
              value={paymentRupees}
              onChange={(e) => {
                setPaymentRupees(e.target.value);
                setOverpayWarning(null);
              }}
              placeholder="Amount in ₹"
              className="flex-1 min-h-[48px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2"
            />
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleRecordPayment(false)}
              className="min-h-[48px] rounded-xl bg-green-600 text-white font-bold px-4"
            >
              Jama
            </button>
          </div>

          {overpayWarning && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 space-y-2 text-sm text-amber-900">
              <p className="font-semibold">{overpayWarning}</p>
              <div className="flex gap-2">
                {selectedCustomer.balance_due_paise > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentRupees(String(selectedCustomer.balance_due_paise / 100));
                      setOverpayWarning(null);
                    }}
                    className="min-h-[48px] rounded-xl bg-navy text-white px-3 py-2 text-xs font-bold"
                  >
                    Sirf {formatPaise(selectedCustomer.balance_due_paise)} Jama Karein
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleRecordPayment(true)}
                  className="min-h-[48px] rounded-xl border border-navy text-navy px-3 py-2 text-xs font-bold"
                >
                  Poora Advance Jama Karein
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Monthly Breakdown */}
        {Object.keys(monthlyMap).length > 0 && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <h2 className="font-bold text-navy dark:text-amber-400 text-sm uppercase tracking-wide">
              Monthly Stats
            </h2>
            <div className="space-y-1.5">
              {Object.entries(monthlyMap).map(([month, stats]) => (
                <div
                  key={month}
                  className="flex items-center justify-between text-sm bg-slate-50 dark:bg-slate-800/60 px-3 py-2 rounded-xl"
                >
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{month}</span>
                  <div className="flex gap-3 text-xs font-bold">
                    <span className="text-navy dark:text-slate-200">
                      Bill: {formatPaise(stats.purchased)}
                    </span>
                    <span className="text-green-700 dark:text-green-400">
                      Paid: {formatPaise(stats.paid)}
                    </span>
                    <span className="text-red-600 dark:text-red-400">
                      Udhaar: {formatPaise(stats.udhaar)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Full Khata History (Cash + UPI + Udhaar + Payments) */}
        <div className="space-y-2">
          <h2 className="font-bold text-navy dark:text-slate-100">
            Full Khata ({bookRows.length})
          </h2>
          {bookRows.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">
              Koi transaction record nahi hai.
            </p>
          ) : (
            bookRows.map((row) => (
              <div
                key={row.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {row.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{row.subtitle}</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                    {new Date(row.createdAt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="text-right shrink-0 flex flex-col items-end gap-1">
                  {row.kind === 'payment' ? (
                    <p className="font-bold text-green-700 dark:text-green-400">
                      +{formatPaise(row.paidPaise)} Jama
                    </p>
                  ) : (
                    <>
                      <p className="font-bold text-navy dark:text-slate-100">
                        {formatPaise(row.totalPaise)}
                      </p>
                      {row.creditPaise > 0 ? (
                        <p className="text-xs font-semibold text-red-600">
                          Udhaar {formatPaise(row.creditPaise)}
                        </p>
                      ) : (
                        <p className="text-xs font-semibold text-green-700">Paid</p>
                      )}
                      {row.sale && (
                        <a
                          href={getWhatsAppLink(
                            selectedCustomer.phone,
                            generateBillTextFromSale(shopName, row.sale)
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[32px] px-2 py-0.5 rounded-lg border border-green-600 text-green-700 dark:text-green-400 text-xs font-semibold inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>Bill</span>
                        </a>
                      )}
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  }

  const handleExportAllCustomers = () => {
    downloadCsv(
      'customers_khata.csv',
      ['Name', 'Phone', 'Credit Limit (₹)', 'Balance Due (₹)'],
      customers.map((c) => [
        c.name,
        c.phone,
        (c.credit_limit_paise / 100).toFixed(2),
        (c.balance_due_paise / 100).toFixed(2),
      ])
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-heading text-navy dark:text-amber-400">Customer Khata</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportAllCustomers}
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
          <span className="text-xs font-bold text-red-600 bg-red-50 dark:bg-red-950/40 px-2.5 py-1.5 rounded-xl">
            Due: {formatPaise(totalDue)}
          </span>
        </div>
      </div>

      <div className="space-y-2.5">
        {customers.map((customer) => (
          <CustomerCard
            key={customer.id}
            customer={customer}
            onSelect={setSelected}
          />
        ))}
      </div>
    </div>
  );
}
