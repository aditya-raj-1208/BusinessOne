import { useCallback, useEffect, useState } from 'react';
import { dataLayer } from '../lib/data';
import { getPendingOfflineActions } from '../lib/offline';
import type {
  Customer,
  DailySummary,
  LedgerEntry,
  MemberRole,
  MissedDemand,
  Product,
  Reservation,
  Sale,
  Shop,
  Supplier,
} from '../types';

export function useShopData(shopId: string, role: MemberRole, isAuthenticated: boolean) {
  const [shop, setShop] = useState<Shop | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [missedDemand, setMissedDemand] = useState<MissedDemand[]>([]);
  const [customerLedger, setCustomerLedger] = useState<LedgerEntry[]>([]);
  const [supplierLedger, setSupplierLedger] = useState<LedgerEntry[]>([]);
  const [pendingOfflineCount, setPendingOfflineCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    setConnectionError(null);
    try {
      const [
        shopRes,
        prodRes,
        custRes,
        supRes,
        saleRes,
        resRes,
        mdRes,
        custLedRes,
        supLedRes,
        offlineRes,
      ] = await Promise.all([
        dataLayer.getShop(shopId),
        dataLayer.getProducts(shopId, role),
        dataLayer.getCustomers(shopId),
        dataLayer.getSuppliers(shopId),
        dataLayer.getSales(shopId),
        dataLayer.getReservations(shopId),
        dataLayer.getMissedDemand(shopId),
        dataLayer.getLedgerEntries(shopId, 'customer'),
        dataLayer.getLedgerEntries(shopId, 'supplier'),
        getPendingOfflineActions(),
      ]);

      setShop(shopRes);
      setProducts(prodRes);
      setCustomers(custRes);
      setSuppliers(supRes);
      setSales(saleRes);
      setReservations(resRes);
      setMissedDemand(mdRes);
      setCustomerLedger(custLedRes);
      setSupplierLedger(supLedRes);
      setPendingOfflineCount(offlineRes.length);
    } catch {
      setConnectionError('Connection lost, working offline');
    } finally {
      setIsLoading(false);
    }
  }, [shopId, role, isAuthenticated]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const summary: DailySummary = dataLayer.getDailySummary(sales);
  const reorderSuggestions = dataLayer.getReorderSuggestions(products);

  return {
    shop,
    products,
    customers,
    suppliers,
    sales,
    reservations,
    missedDemand,
    customerLedger,
    supplierLedger,
    summary,
    reorderSuggestions,
    pendingOfflineCount,
    isLoading,
    connectionError,
    refresh,
  };
}
