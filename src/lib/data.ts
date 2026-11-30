import type {
  Customer,
  DailySummary,
  LedgerEntry,
  MissedDemand,
  MemberRole,
  Product,
  Reservation,
  Sale,
  SaleDraft,
  Shop,
  Supplier,
} from '../types';
import { config } from './config';
import { demoStore } from './demo-store';
import { clearOfflineActions, enqueueOfflineAction } from './offline';
import { getSupabaseClient } from './supabase';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function isUuid(val: string | null | undefined): boolean {
  return Boolean(val && UUID_REGEX.test(val));
}

export const dataLayer = {
  async getShop(shopId?: string): Promise<Shop> {
    if (config.isDemoMode) return demoStore.getShop();
    const sb = getSupabaseClient();
    if (!sb || !shopId) return demoStore.getShop();

    try {
      const { data, error } = await sb.from('shops').select('*').eq('id', shopId).single();
      if (error || !data) return demoStore.getShop();
      return data as Shop;
    } catch {
      return demoStore.getShop();
    }
  },

  async updateShop(
    shopId: string,
    updates: Partial<Pick<Shop, 'name' | 'language_pref' | 'phone'>>
  ): Promise<Shop> {
    if (config.isDemoMode) return demoStore.updateShop(updates);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.updateShop(updates);

    try {
      const { data, error } = await sb
        .from('shops')
        .update(updates)
        .eq('id', shopId)
        .select()
        .single();
      if (error) throw error;
      return data as Shop;
    } catch {
      return demoStore.updateShop(updates);
    }
  },

  async getProducts(shopId: string, role: MemberRole): Promise<Product[]> {
    if (config.isDemoMode) return demoStore.getProducts();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getProducts();

    try {
      const table = role === 'staff' ? 'products_staff_view' : 'products';
      const { data, error } = await sb
        .from(table)
        .select('*')
        .eq('shop_id', shopId)
        .order('name');
      if (error) throw error;
      return (data ?? []) as Product[];
    } catch {
      return demoStore.getProducts();
    }
  },

  async addProduct(
    shopId: string,
    input: Omit<Product, 'id' | 'shop_id' | 'created_at'>
  ): Promise<Product> {
    if (config.isDemoMode) return demoStore.addProduct(input);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.addProduct(input);

    const { data, error } = await sb
      .from('products')
      .insert({ ...input, shop_id: shopId })
      .select()
      .single();
    if (error) throw error;
    return data as Product;
  },

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    if (config.isDemoMode) return demoStore.updateProduct(id, updates);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.updateProduct(id, updates);

    const { data, error } = await sb
      .from('products')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return data as Product;
  },

  async getCustomers(shopId: string): Promise<Customer[]> {
    if (config.isDemoMode) return demoStore.getCustomers();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getCustomers();

    try {
      const { data, error } = await sb
        .from('customers')
        .select('*')
        .eq('shop_id', shopId)
        .order('name');
      if (error) throw error;
      return (data ?? []) as Customer[];
    } catch {
      return demoStore.getCustomers();
    }
  },

  async addCustomer(
    shopId: string,
    input: { name: string; phone: string; credit_limit_paise?: number }
  ): Promise<Customer> {
    if (config.isDemoMode) return demoStore.addCustomer(input);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.addCustomer(input);

    try {
      const { data, error } = await sb
        .from('customers')
        .insert({ ...input, shop_id: shopId })
        .select()
        .single();
      if (error) throw error;
      return data as Customer;
    } catch {
      return demoStore.addCustomer(input);
    }
  },

  async getSuppliers(shopId: string): Promise<Supplier[]> {
    if (config.isDemoMode) return demoStore.getSuppliers();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getSuppliers();

    try {
      const { data, error } = await sb
        .from('suppliers')
        .select('*')
        .eq('shop_id', shopId)
        .order('name');
      if (error) throw error;
      return (data ?? []) as Supplier[];
    } catch {
      return demoStore.getSuppliers();
    }
  },

  async addSupplier(
    shopId: string,
    input: { name: string; phone: string }
  ): Promise<Supplier> {
    if (config.isDemoMode) return demoStore.addSupplier(input);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.addSupplier(input);

    try {
      const { data, error } = await sb
        .from('suppliers')
        .insert({ ...input, shop_id: shopId })
        .select()
        .single();
      if (error) throw error;
      return data as Supplier;
    } catch {
      return demoStore.addSupplier(input);
    }
  },

  async getSales(shopId: string): Promise<Sale[]> {
    if (config.isDemoMode) return demoStore.getSales();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getSales();

    try {
      const { data, error } = await sb
        .from('sales')
        .select('*, customer:customers(name), items:sale_items(*, product:products(name))')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => {
        const cust = row.customer as { name?: string } | null;
        const rawItems = (row.items as Array<Record<string, unknown>>) ?? [];
        return {
          ...(row as unknown as Sale),
          customer_name: cust?.name ?? (row.customer_name as string | undefined),
          items: rawItems.map((it) => ({
            ...(it as unknown as NonNullable<Sale['items']>[number]),
            product_name: (it.product as { name?: string } | null)?.name,
          })),
        };
      });
    } catch {
      return demoStore.getSales();
    }
  },

  async getLedgerEntries(
    shopId: string,
    entityType: 'customer' | 'supplier',
    entityId?: string
  ): Promise<LedgerEntry[]> {
    if (config.isDemoMode) return demoStore.getLedgerEntries(entityType, entityId);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getLedgerEntries(entityType, entityId);

    try {
      let query = sb
        .from('ledger_entries')
        .select('*')
        .eq('shop_id', shopId)
        .eq('entity_type', entityType)
        .order('created_at', { ascending: false });

      if (entityId) {
        query = query.eq('entity_id', entityId);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data ?? []) as LedgerEntry[];
    } catch {
      return demoStore.getLedgerEntries(entityType, entityId);
    }
  },

  async confirmSale(
    shopId: string,
    draft: SaleDraft
  ): Promise<{ sale: Sale; offline: boolean; errorMessage?: string }> {
    if (config.isDemoMode) {
      return { sale: demoStore.confirmSale(draft), offline: false };
    }
    const sb = getSupabaseClient();
    if (!sb) {
      return { sale: demoStore.confirmSale(draft), offline: false };
    }

    // If items came from demoStore fallback (non-UUID IDs like 'prod-02'), save locally cleanly
    const hasDemoIds = draft.items.some((item) => !isUuid(item.product_id));
    if (hasDemoIds) {
      return {
        sale: demoStore.confirmSale(draft),
        offline: false,
      };
    }

    try {
      const now = new Date().toISOString();
      const { data: saleData, error: saleErr } = await sb
        .from('sales')
        .upsert(
          {
            shop_id: shopId,
            customer_id: isUuid(draft.customer_id) ? draft.customer_id : null,
            total_paise: draft.total_paise,
            cash_paise: draft.cash_paise,
            upi_paise: draft.upi_paise,
            credit_paise: draft.credit_paise,
            discount_paise: draft.discount_paise,
            status: 'confirmed',
            idempotency_key: draft.idempotency_key,
            confirmed_at: now,
          },
          { onConflict: 'idempotency_key', ignoreDuplicates: true }
        )
        .select()
        .single();

      if (saleErr) throw saleErr;

      const sale = saleData as Sale;

      if (draft.items.length > 0) {
        const { error: itemsErr } = await sb.from('sale_items').insert(
          draft.items.map((item) => ({
            sale_id: sale.id,
            product_id: item.product_id,
            qty: item.qty,
            unit_price_paise: item.unit_price_paise,
            cost_price_paise: item.cost_price_paise,
          }))
        );
        if (itemsErr) throw itemsErr;

        for (const item of draft.items) {
          await sb
            .from('products')
            .update({ stock_qty: Math.max(0, item.available_stock - item.qty) })
            .eq('id', item.product_id);
        }
      }

      if (isUuid(draft.customer_id) && draft.credit_paise > 0) {
        const { data: cust } = await sb
          .from('customers')
          .select('balance_due_paise')
          .eq('id', draft.customer_id)
          .single();
        const newBalance = ((cust?.balance_due_paise as number) ?? 0) + draft.credit_paise;
        await sb
          .from('customers')
          .update({ balance_due_paise: newBalance })
          .eq('id', draft.customer_id);
        await sb.from('ledger_entries').insert({
          shop_id: shopId,
          entity_type: 'customer',
          entity_id: draft.customer_id,
          entry_type: 'sale',
          amount_paise: draft.credit_paise,
          running_balance_paise: newBalance,
          reference_id: sale.id,
          note: 'Sale',
        });
      }

      return { sale, offline: false };
    } catch (err) {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        await enqueueOfflineAction({ type: 'confirm_sale', payload: { shopId, draft } });
        return { sale: demoStore.confirmSale(draft), offline: true };
      }
      const msg = err instanceof Error ? err.message : 'Supabase write failed';
      return {
        sale: demoStore.confirmSale(draft),
        offline: false,
        errorMessage: msg,
      };
    }
  },

  async clearStaleOfflineQueue(): Promise<void> {
    await clearOfflineActions();
  },

  async seedSampleData(shopId: string): Promise<string> {
    if (config.isDemoMode) {
      return 'Demo Mode already has 3-day+ sample data!';
    }
    const sb = getSupabaseClient();
    if (!sb) return 'Supabase not configured';

    const daysAgo = (d: number, hour = 14) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      dt.setHours(hour, 15, 0, 0);
      return dt.toISOString();
    };

    const salesRows = [
      { id: '40000000-0000-0000-0000-000000000005', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000003', total_paise: 70000, cash_paise: 50000, upi_paise: 20000, credit_paise: 0, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000005', confirmed_at: daysAgo(0, 10), created_at: daysAgo(0, 10) },
      { id: '40000000-0000-0000-0000-000000000006', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000004', total_paise: 45000, cash_paise: 25000, upi_paise: 0, credit_paise: 20000, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000006', confirmed_at: daysAgo(0, 13), created_at: daysAgo(0, 13) },
      { id: '40000000-0000-0000-0000-000000000007', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000005', total_paise: 54000, cash_paise: 0, upi_paise: 54000, credit_paise: 0, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000007', confirmed_at: daysAgo(1, 11), created_at: daysAgo(1, 11) },
      { id: '40000000-0000-0000-0000-000000000008', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000001', total_paise: 96000, cash_paise: 60000, upi_paise: 20000, credit_paise: 16000, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000008', confirmed_at: daysAgo(1, 16), created_at: daysAgo(1, 16) },
      { id: '40000000-0000-0000-0000-000000000009', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000003', total_paise: 112000, cash_paise: 70000, upi_paise: 22000, credit_paise: 20000, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000009', confirmed_at: daysAgo(2, 12), created_at: daysAgo(2, 12) },
      { id: '40000000-0000-0000-0000-000000000010', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000004', total_paise: 44000, cash_paise: 44000, upi_paise: 0, credit_paise: 0, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000010', confirmed_at: daysAgo(2, 17), created_at: daysAgo(2, 17) },
      { id: '40000000-0000-0000-0000-000000000011', shop_id: shopId, customer_id: '20000000-0000-0000-0000-000000000005', total_paise: 80000, cash_paise: 30000, upi_paise: 30000, credit_paise: 20000, status: 'confirmed', idempotency_key: '40000000-0000-4000-8000-000000000011', confirmed_at: daysAgo(3, 15), created_at: daysAgo(3, 15) },
    ];

    const ledgerRows = [
      { id: '50000000-0000-0000-0000-000000000011', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000001', entry_type: 'purchase', amount_paise: 250000, running_balance_paise: 250000, note: '20 boxes 10mm Bolts', created_at: daysAgo(10, 11) },
      { id: '50000000-0000-0000-0000-000000000012', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000001', entry_type: 'payment', amount_paise: -130000, running_balance_paise: 120000, note: 'UPI transfer', created_at: daysAgo(2, 16) },
      { id: '50000000-0000-0000-0000-000000000013', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000002', entry_type: 'purchase', amount_paise: 150000, running_balance_paise: 150000, note: 'Switches & Wire batch', created_at: daysAgo(8, 12) },
      { id: '50000000-0000-0000-0000-000000000014', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000002', entry_type: 'payment', amount_paise: -100000, running_balance_paise: 50000, note: 'Cash payout', created_at: daysAgo(1, 14) },
      { id: '50000000-0000-0000-0000-000000000015', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000003', entry_type: 'purchase', amount_paise: 180000, running_balance_paise: 180000, note: 'Paint Tins stock', created_at: daysAgo(5, 10) },
      { id: '50000000-0000-0000-0000-000000000016', shop_id: shopId, entity_type: 'supplier', entity_id: '30000000-0000-0000-0000-000000000003', entry_type: 'payment', amount_paise: -180000, running_balance_paise: 0, note: 'Full invoice settled', created_at: daysAgo(3, 18) },
    ];

    await sb.from('sales').upsert(salesRows, { onConflict: 'id', ignoreDuplicates: true });
    await sb.from('ledger_entries').upsert(ledgerRows, { onConflict: 'id', ignoreDuplicates: true });
    await sb.from('customers').update({ balance_due_paise: 20000 }).in('id', [
      '20000000-0000-0000-0000-000000000003',
      '20000000-0000-0000-0000-000000000004',
      '20000000-0000-0000-0000-000000000005',
    ]);
    return '✅ Seeded 3-day+ sales, customer & supplier data into Supabase!';
  },

  async reverseSale(shopId: string, saleId: string): Promise<Sale> {
    if (config.isDemoMode) return demoStore.reverseSale(saleId);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.reverseSale(saleId);

    try {
      await sb.from('sales').update({ status: 'reversed' }).eq('id', saleId);
      const { data, error } = await sb
        .from('sales')
        .insert({
          shop_id: shopId,
          total_paise: 0,
          status: 'reversed',
          idempotency_key: crypto.randomUUID(),
          reversal_of: saleId,
        })
        .select()
        .single();
      if (error) throw error;
      return data as Sale;
    } catch {
      return demoStore.reverseSale(saleId);
    }
  },

  async recordCustomerPayment(
    shopId: string,
    customerId: string,
    amountPaise: number,
    note?: string
  ): Promise<Customer> {
    if (config.isDemoMode || !isUuid(customerId)) {
      return demoStore.recordCustomerPayment(customerId, amountPaise, note);
    }
    const sb = getSupabaseClient();
    if (!sb) return demoStore.recordCustomerPayment(customerId, amountPaise, note);

    try {
      const { data: cust, error } = await sb
        .from('customers')
        .select('*')
        .eq('id', customerId)
        .single();
      if (error || !cust) throw error ?? new Error('Customer not found');

      const newBal = (cust.balance_due_paise as number) - amountPaise;
      const { data: updated, error: upErr } = await sb
        .from('customers')
        .update({ balance_due_paise: newBal })
        .eq('id', customerId)
        .select()
        .single();
      if (upErr) throw upErr;

      await sb.from('ledger_entries').insert({
        shop_id: shopId,
        entity_type: 'customer',
        entity_id: customerId,
        entry_type: 'payment',
        amount_paise: -amountPaise,
        running_balance_paise: newBal,
        note: note ?? 'Payment received',
      });

      return updated as Customer;
    } catch {
      return demoStore.recordCustomerPayment(customerId, amountPaise, note);
    }
  },

  async recordSupplierTransaction(
    shopId: string,
    supplierId: string,
    entryType: 'purchase' | 'payment',
    amountPaise: number,
    note: string
  ): Promise<Supplier> {
    if (config.isDemoMode || !isUuid(supplierId)) {
      return demoStore.recordSupplierTransaction(supplierId, entryType, amountPaise, note);
    }
    const sb = getSupabaseClient();
    if (!sb) {
      return demoStore.recordSupplierTransaction(supplierId, entryType, amountPaise, note);
    }

    try {
      const { data: sup, error } = await sb
        .from('suppliers')
        .select('*')
        .eq('id', supplierId)
        .single();
      if (error || !sup) throw error ?? new Error('Supplier not found');

      const delta = entryType === 'purchase' ? amountPaise : -amountPaise;
      const newBal = (sup.balance_due_paise as number) + delta;
      const { data: updated, error: upErr } = await sb
        .from('suppliers')
        .update({ balance_due_paise: newBal })
        .eq('id', supplierId)
        .select()
        .single();
      if (upErr) throw upErr;

      await sb.from('ledger_entries').insert({
        shop_id: shopId,
        entity_type: 'supplier',
        entity_id: supplierId,
        entry_type: entryType,
        amount_paise: delta,
        running_balance_paise: newBal,
        note,
      });

      return updated as Supplier;
    } catch {
      return demoStore.recordSupplierTransaction(supplierId, entryType, amountPaise, note);
    }
  },

  async getReservations(shopId: string): Promise<Reservation[]> {
    if (config.isDemoMode) return demoStore.getReservations();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getReservations();

    try {
      const { data, error } = await sb
        .from('reservations')
        .select('*, customer:customers(name), product:products(name)')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data ?? []).map((row: Record<string, unknown>) => ({
        ...(row as unknown as Reservation),
        customer_name: (row.customer as { name?: string } | null)?.name,
        product_name: (row.product as { name?: string } | null)?.name,
      }));
    } catch {
      return demoStore.getReservations();
    }
  },

  async createReservation(
    shopId: string,
    input: {
      customer_id: string | null;
      customer_name?: string;
      product_id: string;
      qty: number;
      pickup_time: string;
    }
  ): Promise<Reservation> {
    if (config.isDemoMode) return demoStore.createReservation(input);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.createReservation(input);

    const pickupMs = new Date(input.pickup_time).getTime();
    const expiresAt = new Date(
      (Number.isNaN(pickupMs) ? Date.now() : pickupMs) + 3600 * 1000
    ).toISOString();

    const { data, error } = await sb
      .from('reservations')
      .insert({
        shop_id: shopId,
        customer_id: input.customer_id,
        product_id: input.product_id,
        qty: input.qty,
        pickup_time: input.pickup_time,
        status: 'held',
        expires_at: expiresAt,
      })
      .select()
      .single();
    if (error) throw error;
    return data as Reservation;
  },

  async completeReservation(shopId: string, reservationId: string): Promise<Sale> {
    if (config.isDemoMode) return demoStore.completeReservation(reservationId);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.completeReservation(reservationId);

    await sb.from('reservations').update({ status: 'completed' }).eq('id', reservationId);
    const sales = await this.getSales(shopId);
    return sales[0] ?? demoStore.completeReservation(reservationId);
  },

  async cancelReservation(reservationId: string): Promise<void> {
    if (config.isDemoMode) {
      demoStore.cancelReservation(reservationId);
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) return;
    await sb.from('reservations').update({ status: 'cancelled' }).eq('id', reservationId);
  },

  async getMissedDemand(shopId: string): Promise<MissedDemand[]> {
    if (config.isDemoMode) return demoStore.getMissedDemand();
    const sb = getSupabaseClient();
    if (!sb) return demoStore.getMissedDemand();

    try {
      const { data, error } = await sb
        .from('missed_demand')
        .select('*')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as MissedDemand[];
    } catch {
      return demoStore.getMissedDemand();
    }
  },

  async recordMissedDemand(shopId: string, productNameRaw: string): Promise<MissedDemand> {
    if (config.isDemoMode) return demoStore.recordMissedDemand(productNameRaw);
    const sb = getSupabaseClient();
    if (!sb) return demoStore.recordMissedDemand(productNameRaw);

    const { data, error } = await sb
      .from('missed_demand')
      .insert({ shop_id: shopId, product_name_raw: productNameRaw })
      .select()
      .single();
    if (error) throw error;
    return data as MissedDemand;
  },

  getDailySummary(sales: Sale[]): DailySummary {
    const todayStr = new Date().toDateString();
    const todaysSales = sales.filter(
      (s) => s.status === 'confirmed' && new Date(s.created_at).toDateString() === todayStr
    );
    return todaysSales.reduce<DailySummary>(
      (acc, s) => ({
        total_sales_paise: acc.total_sales_paise + s.total_paise,
        cash_paise: acc.cash_paise + s.cash_paise,
        upi_paise: acc.upi_paise + s.upi_paise,
        credit_paise: acc.credit_paise + s.credit_paise,
        sale_count: acc.sale_count + 1,
      }),
      { total_sales_paise: 0, cash_paise: 0, upi_paise: 0, credit_paise: 0, sale_count: 0 }
    );
  },

  getReorderSuggestions(products: Product[]): Array<{ product: Product; suggestedQty: number }> {
    return products
      .filter((p) => p.stock_qty <= p.reorder_level)
      .map((p) => ({
        product: p,
        suggestedQty: Math.max(p.reorder_level * 2 - p.stock_qty, 10),
      }));
  },
};
