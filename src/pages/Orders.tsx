import { AlertCircle, Check, Clock, Download, X } from 'lucide-react';
import { dataLayer } from '../lib/data';
import { downloadCsv } from '../lib/export';
import type { MissedDemand, Reservation } from '../types';

interface OrdersProps {
  shopId: string;
  reservations: Reservation[];
  missedDemand: MissedDemand[];
  onRefresh: () => Promise<void>;
}

const STATUS_BADGE: Record<Reservation['status'], string> = {
  held: 'bg-amber-100 text-amber-800',
  completed: 'bg-green-100 text-green-800',
  expired: 'bg-slate-200 text-slate-700',
  cancelled: 'bg-red-100 text-red-700',
};

export default function Orders({
  shopId,
  reservations,
  missedDemand,
  onRefresh,
}: OrdersProps) {
  const handleComplete = async (id: string) => {
    await dataLayer.completeReservation(shopId, id);
    await onRefresh();
  };

  const handleCancel = async (id: string) => {
    await dataLayer.cancelReservation(id);
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-heading text-navy dark:text-amber-400">
            Orders & Reservations
          </h1>
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'orders_and_missed_demand.csv',
                ['Category', 'Customer / Item', 'Qty', 'Status', 'Time'],
                [
                  ...reservations.map((r) => [
                    'Reservation',
                    `${r.customer_name || 'Customer'} - ${r.product_name ?? r.product_id}`,
                    r.qty,
                    r.status,
                    new Date(r.pickup_time).toLocaleString('en-IN'),
                  ]),
                  ...missedDemand.map((m) => [
                    'Missed Demand',
                    m.product_name_raw,
                    1,
                    'out_of_stock',
                    new Date(m.created_at).toLocaleString('en-IN'),
                  ]),
                ]
              )
            }
            className="min-h-[40px] px-3 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-navy dark:text-slate-200 flex items-center gap-1"
          >
            <Download className="w-4 h-4" />
            <span>CSV</span>
          </button>
        </div>

        {reservations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-6 text-center text-slate-600 dark:text-slate-400">
            Koi active reservation nahi hai. Munimji ko bolein: “Meena ke liye do paint tins pickup 6 pm”.
          </div>
        ) : (
          <div className="space-y-3">
            {reservations.map((res) => (
              <div
                key={res.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-slate-100">
                      {res.customer_name || 'Customer'} — {res.product_name ?? res.product_id} × {res.qty}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center gap-1 mt-0.5">
                      <Clock className="w-4 h-4" />
                      Pickup:{' '}
                      {new Date(res.pickup_time).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold uppercase px-2.5 py-1 rounded-lg ${STATUS_BADGE[res.status]}`}
                  >
                    {res.status}
                  </span>
                </div>

                {res.status === 'held' && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleComplete(res.id)}
                      className="flex-1 min-h-[48px] rounded-xl bg-green-600 text-white font-bold flex items-center justify-center gap-1.5"
                    >
                      <Check className="w-4 h-4" />
                      <span>Complete Sale</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleCancel(res.id)}
                      className="min-h-[48px] px-4 rounded-xl border border-red-300 dark:border-red-800 text-red-600 dark:text-red-400 font-semibold flex items-center justify-center gap-1"
                    >
                      <X className="w-4 h-4" />
                      <span>Cancel</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Missed Demand Section */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-amber-500" />
          <h2 className="text-lg font-bold text-navy dark:text-slate-100">
            Missed Demand ({missedDemand.length})
          </h2>
        </div>
        {missedDemand.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Out-of-stock requests logged via Munimji appear here.
          </p>
        ) : (
          <div className="space-y-2">
            {missedDemand.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-3 flex items-center justify-between"
              >
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  {item.product_name_raw}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {new Date(item.created_at).toLocaleDateString('en-IN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
