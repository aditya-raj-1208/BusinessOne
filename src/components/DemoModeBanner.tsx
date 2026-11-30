import { Store, WifiOff } from 'lucide-react';
import { config } from '../lib/config';

interface DemoModeBannerProps {
  pendingOfflineCount: number;
  connectionError: string | null;
  onClearOffline?: () => void;
}

export function DemoModeBanner({
  pendingOfflineCount,
  connectionError,
  onClearOffline,
}: DemoModeBannerProps) {
  if (!config.isDemoMode && !connectionError && pendingOfflineCount === 0) {
    return null;
  }

  return (
    <div className="sticky top-0 z-40">
      {config.isDemoMode && (
        <div className="bg-amber-400 text-navy-dark px-4 py-2 text-sm font-semibold flex items-center justify-center gap-2 shadow-sm">
          <Store className="w-4 h-4 shrink-0" />
          <span>🏪 Demo Mode — data resets on refresh</span>
        </div>
      )}
      {(connectionError || pendingOfflineCount > 0) && (
        <div className="bg-red-600 text-white px-4 py-2 text-sm font-medium flex items-center justify-center gap-3">
          <div className="flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              {connectionError ?? 'Offline mode'}
              {pendingOfflineCount > 0 ? ` (${pendingOfflineCount} pending sync)` : ''}
            </span>
          </div>
          {pendingOfflineCount > 0 && onClearOffline && (
            <button
              type="button"
              onClick={onClearOffline}
              className="px-2.5 py-0.5 rounded bg-white/20 hover:bg-white/30 text-xs font-bold"
            >
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}
