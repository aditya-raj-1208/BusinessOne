import { useCallback, useState } from 'react';
import { formatPaise } from '../lib/hindi-numbers';
import { matchCustomer, matchProduct } from '../lib/product-matcher';
import type {
  Customer,
  DraftItem,
  ParsedIntent,
  Product,
  SaleDraft,
} from '../types';

export interface DraftBuildResult {
  draft: SaleDraft | null;
  clarification: string | null;
}

export function useDraft() {
  const [activeDraft, setActiveDraft] = useState<SaleDraft | null>(null);

  const buildDraftFromIntent = useCallback(
    (
      intent: ParsedIntent,
      rawTranscript: string,
      products: Product[],
      customers: Customer[],
      existingDraft: SaleDraft | null
    ): DraftBuildResult => {
      if (intent.clarification_needed) {
        return { draft: existingDraft, clarification: intent.clarification_needed };
      }

      // Customer matching
      let customer: Customer | null = null;
      if (intent.customer) {
        customer = matchCustomer(intent.customer, customers);
      } else if (existingDraft?.customer_id) {
        customer = customers.find((c) => c.id === existingDraft.customer_id) ?? null;
      }

      // Item matching & stock check
      const draftItems: DraftItem[] = [];
      for (const item of intent.items) {
        const matched = matchProduct(item.product_query, products);
        if (!matched) {
          return {
            draft: existingDraft,
            clarification: `"${item.product_query}" inventory mein nahi mila. Sahi naam bolein?`,
          };
        }
        const qty = Math.max(1, Math.round(item.qty || 1));
        if (matched.product.stock_qty < qty) {
          return {
            draft: existingDraft,
            clarification: `${matched.product.name} sirf ${matched.product.stock_qty} bache hain, ${qty} available nahi.`,
          };
        }
        draftItems.push({
          product_id: matched.product.id,
          product_name: matched.product.name,
          qty,
          unit_price_paise: matched.product.selling_price_paise,
          cost_price_paise: matched.product.cost_price_paise ?? 0,
          available_stock: matched.product.stock_qty,
        });
      }

      if (draftItems.length === 0 && existingDraft) {
        draftItems.push(...existingDraft.items);
      }

      const subtotalPaise = draftItems.reduce(
        (sum, item) => sum + item.qty * item.unit_price_paise,
        0
      );
      const discountPaise = intent.discount_paise || existingDraft?.discount_paise || 0;
      const totalPaise = Math.max(0, subtotalPaise - discountPaise);

      const cashPaise = intent.payment.cash_paise;
      const upiPaise = intent.payment.upi_paise;
      const paidPaise = cashPaise + upiPaise;

      let creditPaise = 0;
      let returnPaise = 0;

      if (paidPaise >= totalPaise) {
        returnPaise = paidPaise - totalPaise;
        creditPaise = 0;
      } else {
        creditPaise = totalPaise - paidPaise;
      }

      // Credit limit check
      if (creditPaise > 0 && customer) {
        const projectedDue = customer.balance_due_paise + creditPaise;
        if (projectedDue > customer.credit_limit_paise) {
          return {
            draft: existingDraft,
            clarification: `${customer.name} ki credit limit (${formatPaise(customer.credit_limit_paise)}) cross ho rahi hai. Cash ya UPI lein?`,
          };
        }
      }

      // Preserve idempotency_key when correcting an existing draft
      const idempotencyKey = existingDraft?.idempotency_key ?? crypto.randomUUID();

      const draft: SaleDraft = {
        idempotency_key: idempotencyKey,
        intent: intent.intent === 'correction' ? (existingDraft?.intent ?? 'sale') : intent.intent,
        customer_id: customer?.id ?? null,
        customer_name: customer?.name ?? intent.customer ?? null,
        customer_phone: customer?.phone ?? null,
        items: draftItems,
        subtotal_paise: subtotalPaise,
        discount_paise: discountPaise,
        total_paise: totalPaise,
        cash_paise: cashPaise,
        upi_paise: upiPaise,
        credit_paise: creditPaise,
        return_paise: returnPaise,
        pickup_time: intent.pickup_time ?? existingDraft?.pickup_time ?? null,
        note: intent.note ?? existingDraft?.note ?? null,
        raw_transcript: rawTranscript,
      };

      setActiveDraft(draft);
      return { draft, clarification: null };
    },
    []
  );

  const updateDraft = useCallback((updated: SaleDraft) => {
    const subtotalPaise = updated.items.reduce(
      (sum, item) => sum + item.qty * item.unit_price_paise,
      0
    );
    const totalPaise = Math.max(0, subtotalPaise - updated.discount_paise);
    const paidPaise = updated.cash_paise + updated.upi_paise;
    const creditPaise = paidPaise < totalPaise ? totalPaise - paidPaise : 0;
    const returnPaise = paidPaise > totalPaise ? paidPaise - totalPaise : 0;

    setActiveDraft({
      ...updated,
      subtotal_paise: subtotalPaise,
      total_paise: totalPaise,
      credit_paise: creditPaise,
      return_paise: returnPaise,
    });
  }, []);

  const clearDraft = useCallback(() => {
    setActiveDraft(null);
  }, []);

  return {
    activeDraft,
    setActiveDraft,
    buildDraftFromIntent,
    updateDraft,
    clearDraft,
  };
}
