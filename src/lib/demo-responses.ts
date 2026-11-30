import type { Customer, ParsedIntent, Product, SaleDraft } from '../types';
import { normalizeHindiNumbers } from './hindi-numbers';
import { matchCustomer, matchProduct } from './product-matcher';

function extractUnlistedCustomerName(rawTranscript: string): string | null {
  // Match "<Name> ji" / "<Name> ko" / "<Name> ne" in Latin or Devanagari
  const devMatch = rawTranscript.match(/([\u0900-\u097F]+(?:\s+जी)?)\s+(?:को|ने|नए)/);
  if (devMatch?.[1]) return devMatch[1].trim();
  const latinMatch = rawTranscript.match(/\b([A-Za-z]+(?:\s+ji)?)\s+(?:ko|ne)\b/i);
  if (latinMatch?.[1]) {
    const candidate = latinMatch[1].trim();
    if (!['aaj', 'abhi', 'kal', 'sab', 'hum', 'unhone'].includes(candidate.toLowerCase())) {
      return candidate;
    }
  }
  return null;
}

/**
 * Fallback NLU for Demo Mode when Gemini API key is not configured.
 * Handles the 5 core demo scenarios + common shopkeeper commands.
 */
export function extractIntentDemo(
  transcript: string,
  products: Product[],
  customers: Customer[],
  existingDraft: SaleDraft | null
): ParsedIntent {
  const normalized = normalizeHindiNumbers(transcript).toLowerCase().trim();

  // Scenario 2: Mid-draft correction e.g. "Payment 700 tha"
  if (existingDraft) {
    const amountMatch = normalized.match(/(\d+)/);
    const amountRupees = amountMatch ? Number(amountMatch[1]) : 0;
    const isUpi = normalized.includes('upi') || normalized.includes('gpay') || normalized.includes('phonepe');
    return {
      intent: 'correction',
      customer: existingDraft.customer_name,
      items: existingDraft.items.map((i) => ({ product_query: i.product_name, qty: i.qty })),
      payment: {
        cash_paise: isUpi ? existingDraft.cash_paise : amountRupees * 100,
        upi_paise: isUpi ? amountRupees * 100 : existingDraft.upi_paise,
      },
      discount_paise: existingDraft.discount_paise,
      pickup_time: existingDraft.pickup_time,
      note: 'Updated payment from correction',
      clarification_needed: null,
    };
  }

  // Scenario 5: Daily summary ("Aaj ka hisaab batao")
  if (
    normalized.includes('hisaab') ||
    normalized.includes('hisab') ||
    normalized.includes('summary') ||
    normalized.includes('total sale')
  ) {
    return {
      intent: 'summary',
      customer: null,
      items: [],
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: null,
      note: null,
      clarification_needed: null,
    };
  }

  // Reorder suggestion ("Kya reorder karun?")
  if (normalized.includes('reorder') || normalized.includes('khatam') || normalized.includes('manga')) {
    return {
      intent: 'reorder_suggestion',
      customer: null,
      items: [],
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: null,
      note: null,
      clarification_needed: null,
    };
  }

  // Missed demand ("Brown bread maanga, available nahi")
  if (normalized.includes('available nahi') || normalized.includes('nahi hai') || normalized.includes('maanga')) {
    const cleaned = transcript.replace(/available nahi|nahi hai|maanga/gi, '').replace(/[,.-]/g, '').trim();
    return {
      intent: 'missed_demand',
      customer: null,
      items: cleaned ? [{ product_query: cleaned, qty: 1 }] : [],
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: null,
      note: transcript,
      clarification_needed: null,
    };
  }

  // Scenario 3: Stock check ("Switch kitne bache")
  if (normalized.includes('kitne bache') || normalized.includes('stock') || normalized.includes('kitna hai')) {
    const matched = matchProduct(normalized, products);
    return {
      intent: 'stock_check',
      customer: null,
      items: matched ? [{ product_query: matched.product.name, qty: 1 }] : [],
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: null,
      note: null,
      clarification_needed: matched ? null : 'Kaunsa product check karna hai?',
    };
  }

  // Price check ("10mm bolts ka rate kya hai?")
  if (normalized.includes('rate') || normalized.includes('price') || normalized.includes('kitne ka')) {
    const matched = matchProduct(normalized, products);
    return {
      intent: 'price_check',
      customer: null,
      items: matched ? [{ product_query: matched.product.name, qty: 1 }] : [],
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: null,
      note: null,
      clarification_needed: matched ? null : 'Kis item ka rate puch rahe hain?',
    };
  }

  // Scenario 4: Reservation ("Meena ke liye do paint tins pickup 6 pm")
  if (normalized.includes('pickup') || normalized.includes('reserve') || normalized.includes('ke liye')) {
    const customer = customers.find((c) => normalized.includes(c.name.toLowerCase())) ?? matchCustomer(normalized, customers);
    const items: Array<{ product_query: string; qty: number }> = [];
    for (const p of products) {
      const terms = [p.name.toLowerCase(), ...p.aliases.map((a) => a.toLowerCase())];
      const foundTerm = terms.find((t) => normalized.includes(t));
      if (foundTerm) {
        const qtyMatch = normalized.match(new RegExp(`(\\d+)\\s+(?:box\\s+)?${foundTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`));
        items.push({ product_query: p.name, qty: qtyMatch ? Number(qtyMatch[1]) : 1 });
        break;
      }
    }

    const today = new Date();
    const pmMatch = normalized.match(/(\d+)\s*pm/);
    const hour = pmMatch ? (Number(pmMatch[1]) % 12) + 12 : 18;
    today.setHours(hour, 0, 0, 0);

    return {
      intent: 'reservation',
      customer: customer?.name ?? null,
      items,
      payment: { cash_paise: 0, upi_paise: 0 },
      discount_paise: 0,
      pickup_time: today.toISOString(),
      note: null,
      clarification_needed: items.length === 0 ? 'Kaunsa item reserve karna hai?' : null,
    };
  }

  // Customer payment ("Varma ne 500 diye")
  const matchedCust = customers.find((c) => normalized.includes(c.name.toLowerCase()));
  const unlistedCust = matchedCust ? null : extractUnlistedCustomerName(transcript);
  const resolvedCustomerName = matchedCust?.name ?? unlistedCust;
  if (matchedCust && (normalized.includes('ne ') || normalized.includes('jama')) && !normalized.includes('ko ')) {
    const numMatch = normalized.match(/(\d+)/);
    const amountPaise = numMatch ? Number(numMatch[1]) * 100 : 0;
    if (amountPaise > 0) {
      return {
        intent: 'payment',
        customer: matchedCust.name,
        items: [],
        payment: { cash_paise: amountPaise, upi_paise: 0 },
        discount_paise: 0,
        pickup_time: null,
        note: null,
        clarification_needed: null,
      };
    }
  }

  // Scenario 1: Sale ("Varma ko 3 box 10mm bolts aur 2 switches 1000 diye baaki khata")
  const foundItems: Array<{ product_query: string; qty: number }> = [];
  const usedIds = new Set<string>();

  for (const p of products) {
    const terms = [p.name.toLowerCase(), ...p.aliases.map((a) => a.toLowerCase())].sort(
      (a, b) => b.length - a.length
    );
    for (const term of terms) {
      if (term.length < 3) continue;
      if (normalized.includes(term) && !usedIds.has(p.id)) {
        const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const qtyRegex = new RegExp(`(\\d+)\\s+(?:box\\s+|piece\\s+|pcs\\s+)?${escaped}`);
        const m = normalized.match(qtyRegex);
        foundItems.push({ product_query: p.name, qty: m ? Number(m[1]) : 1 });
        usedIds.add(p.id);
        break;
      }
    }
  }

  if (foundItems.length > 0) {
    // Look for payment amount near "diye", "cash", "upi", "paid"
    let cashPaise = 0;
    let upiPaise = 0;
    const payMatch = normalized.match(/(\d+)\s*(?:rupaye|rs|₹)?\s*(?:diye|diya|cash|paid|jama|upi)/);
    if (payMatch) {
      const val = Number(payMatch[1]) * 100;
      if (normalized.includes('upi')) upiPaise = val;
      else cashPaise = val;
    }

    return {
      intent: 'sale',
      customer: resolvedCustomerName,
      items: foundItems,
      payment: { cash_paise: cashPaise, upi_paise: upiPaise },
      discount_paise: 0,
      pickup_time: null,
      note: null,
      clarification_needed: null,
    };
  }

  return {
    intent: 'unclear',
    customer: null,
    items: [],
    payment: { cash_paise: 0, upi_paise: 0 },
    discount_paise: 0,
    pickup_time: null,
    note: null,
    clarification_needed: 'Mujhe samajh nahi aaya, dobara bolein?',
  };
}
