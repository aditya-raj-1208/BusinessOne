import { BookOpen, ClipboardList, Home, MoreHorizontal, Package, Truck } from 'lucide-react';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const LEFT_TABS: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
  { id: 'home', label: 'Home', Icon: Home },
  { id: 'inventory', label: 'Inventory', Icon: Package },
  { id: 'suppliers', label: 'Suppliers', Icon: Truck },
];

const RIGHT_TABS: Array<{ id: AppTab; label: string; Icon: typeof Home }> = [
  { id: 'ledger', label: 'Ledger', Icon: BookOpen },
  { id: 'orders', label: 'Orders', Icon: ClipboardList },
  { id: 'more', label: 'More', Icon: MoreHorizontal },
];

export function BottomNav({ activeTab, onSelectTab }: BottomNavProps) {
  const renderTab = (tab: { id: AppTab; label: string; Icon: typeof Home }) => {
    const isActive = activeTab === tab.id;
    const Icon = tab.Icon;
    return (
      <button
        key={tab.id}
        type="button"
        onClick={() => onSelectTab(tab.id)}
        className={`flex flex-col items-center justify-center min-h-[48px] flex-1 py-1.5 px-0.5 transition-colors ${
          isActive
            ? 'text-navy dark:text-amber-400 font-bold'
            : 'text-slate-500 dark:text-slate-400 font-medium'
        }`}
        aria-label={tab.label}
      >
        <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
        <span className="text-[11px] mt-0.5 leading-tight">{tab.label}</span>
      </button>
    );
  };

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shadow-lg"
      aria-label="Main navigation"
    >
      <div className="max-w-lg mx-auto flex items-center justify-between px-1 pb-safe">
        {LEFT_TABS.map(renderTab)}
        {/* Spacer for centered Mic FAB */}
        <div className="w-14 shrink-0" aria-hidden="true" />
        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
}
