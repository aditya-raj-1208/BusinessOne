import { useEffect } from 'react';
import { config } from '../lib/config';
import { getSupabaseClient } from '../lib/supabase';

export function useRealtime(
  shopId: string,
  isAuthenticated: boolean,
  onChange: () => void
): void {
  useEffect(() => {
    if (config.isDemoMode || !isAuthenticated || !shopId) return;
    const sb = getSupabaseClient();
    if (!sb) return;

    const channel = sb
      .channel(`shop-${shopId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'products', filter: `shop_id=eq.${shopId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sales', filter: `shop_id=eq.${shopId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'customers', filter: `shop_id=eq.${shopId}` },
        () => onChange()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'reservations', filter: `shop_id=eq.${shopId}` },
        () => onChange()
      )
      .subscribe();

    return () => {
      void sb.removeChannel(channel);
    };
  }, [shopId, isAuthenticated, onChange]);
}
