export type LanguagePref = 'hindi' | 'english' | 'hinglish';
export type MemberRole = 'owner' | 'staff';
export type SaleStatus = 'draft' | 'confirmed' | 'reversed';
export type LedgerEntityType = 'customer' | 'supplier';
export type LedgerEntryType = 'sale' | 'payment' | 'reversal' | 'purchase';
export type ReservationStatus = 'held' | 'completed' | 'expired' | 'cancelled';

export interface Shop {
  id: string;
  name: string;
  phone: string;
  language_pref: LanguagePref;
  created_at: string;
}

export interface ShopMember {
  user_id: string;
  shop_id: string;
  role: MemberRole;
}

export interface Product {
  id: string;
  shop_id: string;
  name: string;
  aliases: string[];
  selling_price_paise: number;
  cost_price_paise?: number;
  stock_qty: number;
  reorder_level: number;
  created_at: string;
}

export interface Customer {
  id: string;
  shop_id: string;
  name: string;
  phone: string;
  credit_limit_paise: number;
  balance_due_paise: number;
}

export interface Supplier {
  id: string;
  shop_id: string;
  name: string;
  phone: string;
  balance_due_paise: number;
}

export interface SaleItem {
  id: string;
  sale_id: string;
  product_id: string;
  product_name?: string;
  qty: number;
  unit_price_paise: number;
  cost_price_paise: number;
}

export interface Sale {
  id: string;
  shop_id: string;
  customer_id: string | null;
  customer_name?: string;
  total_paise: number;
  cash_paise: number;
  upi_paise: number;
  credit_paise: number;
  discount_paise: number;
  status: SaleStatus;
  idempotency_key: string;
  reversal_of: string | null;
  created_by: string | null;
  confirmed_at: string | null;
  created_at: string;
  items?: SaleItem[];
}

export interface LedgerEntry {
  id: string;
  shop_id: string;
  entity_type: LedgerEntityType;
  entity_id: string;
  entry_type: LedgerEntryType;
  amount_paise: number;
  running_balance_paise: number;
  reference_id: string | null;
  note: string;
  created_at: string;
}

export interface Reservation {
  id: string;
  shop_id: string;
  customer_id: string | null;
  customer_name?: string;
  product_id: string;
  product_name?: string;
  qty: number;
  pickup_time: string;
  status: ReservationStatus;
  expires_at: string;
  created_at: string;
}

export interface MissedDemand {
  id: string;
  shop_id: string;
  product_name_raw: string;
  created_at: string;
}

// Voice & NLU Types
export type VoiceState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'clarifying'
  | 'confirming'
  | 'speaking'
  | 'saved';

export type IntentType =
  | 'sale'
  | 'price_check'
  | 'stock_check'
  | 'payment'
  | 'supplier_purchase'
  | 'supplier_payment'
  | 'reservation'
  | 'summary'
  | 'reorder_suggestion'
  | 'correction'
  | 'missed_demand'
  | 'unclear';

export interface ParsedIntentItem {
  product_query: string;
  qty: number;
}

export interface ParsedIntent {
  intent: IntentType;
  customer: string | null;
  items: ParsedIntentItem[];
  payment: {
    cash_paise: number;
    upi_paise: number;
  };
  discount_paise: number;
  pickup_time: string | null;
  note: string | null;
  clarification_needed: string | null;
}

export interface DraftItem {
  product_id: string;
  product_name: string;
  qty: number;
  unit_price_paise: number;
  cost_price_paise: number;
  available_stock: number;
}

export interface SaleDraft {
  idempotency_key: string;
  intent: IntentType;
  customer_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  items: DraftItem[];
  subtotal_paise: number;
  discount_paise: number;
  total_paise: number;
  cash_paise: number;
  upi_paise: number;
  credit_paise: number;
  return_paise: number;
  pickup_time: string | null;
  note: string | null;
  raw_transcript: string;
}

export interface MunimjiMessage {
  id: string;
  sender: 'user' | 'munimji';
  text: string;
  timestamp: string;
  draft?: SaleDraft;
}

export type AppTab = 'home' | 'inventory' | 'suppliers' | 'ledger' | 'orders' | 'more';
export type MoreSubPage = 'menu' | 'munimji' | 'settings';

export interface PendingOfflineAction {
  id: string;
  type: 'confirm_sale' | 'record_payment' | 'create_reservation' | 'record_missed_demand';
  payload: unknown;
  created_at: string;
}

export interface DailySummary {
  total_sales_paise: number;
  cash_paise: number;
  upi_paise: number;
  credit_paise: number;
  sale_count: number;
}
