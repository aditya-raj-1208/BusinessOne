import { z } from 'zod';
import type { ParsedIntent } from '../types';

const IntentSchema = z.object({
  intent: z
    .enum([
      'sale',
      'price_check',
      'stock_check',
      'payment',
      'supplier_purchase',
      'supplier_payment',
      'reservation',
      'summary',
      'reorder_suggestion',
      'correction',
      'missed_demand',
      'unclear',
    ])
    .catch('unclear'),
  customer: z.string().nullable().catch(null),
  items: z
    .array(
      z.object({
        product_query: z.string().catch(''),
        qty: z.number().nonnegative().catch(1),
      })
    )
    .catch([]),
  payment: z
    .object({
      cash_paise: z.number().nonnegative().catch(0),
      upi_paise: z.number().nonnegative().catch(0),
    })
    .catch({ cash_paise: 0, upi_paise: 0 }),
  discount_paise: z.number().nonnegative().catch(0),
  pickup_time: z.string().nullable().catch(null),
  note: z.string().nullable().catch(null),
  clarification_needed: z.string().nullable().catch(null),
});

const FALLBACK_INTENT: ParsedIntent = {
  intent: 'unclear',
  customer: null,
  items: [],
  payment: { cash_paise: 0, upi_paise: 0 },
  discount_paise: 0,
  pickup_time: null,
  note: null,
  clarification_needed: 'Mujhe samajh nahi aaya, dobara bolein?',
};

/**
 * 3-layer defense parser:
 * 1) Regex extract JSON from markdown fences or raw braces
 * 2) JSON.parse
 * 3) Zod schema validation with safe defaults
 */
export function parseIntentResponse(rawText: string): ParsedIntent {
  try {
    // Layer 1: Extract JSON from markdown code fences or surrounding text
    const fenceMatch = rawText.match(/```(?:json)?\s*([\s\S]*?)```/i);
    const candidate = fenceMatch ? fenceMatch[1].trim() : rawText.trim();
    const braceMatch = candidate.match(/\{[\s\S]*\}/);
    const jsonString = braceMatch ? braceMatch[0] : candidate;

    // Layer 2: JSON.parse
    const parsedUnknown: unknown = JSON.parse(jsonString);

    // Layer 3: Zod schema validation
    const validated = IntentSchema.safeParse(parsedUnknown);
    if (!validated.success) {
      return { ...FALLBACK_INTENT };
    }

    return validated.data;
  } catch {
    return { ...FALLBACK_INTENT };
  }
}
