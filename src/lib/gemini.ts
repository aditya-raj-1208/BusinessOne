import type { Customer, MunimjiMessage, ParsedIntent, Product, SaleDraft } from '../types';
import { config } from './config';
import { extractIntentDemo } from './demo-responses';
import { normalizeHindiNumbers } from './hindi-numbers';
import { parseIntentResponse } from './intent-parser';

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

export interface GeminiResult {
  intent: ParsedIntent;
  modelUsed: string | null;
  error: string | null;
}

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
] as const;

const GEMINI_TIMEOUT_MS = 8000;

export async function extractIntentWithGemini(
  transcript: string,
  products: Product[],
  customers: Customer[],
  existingDraft: SaleDraft | null,
  recentMessages: MunimjiMessage[] = []
): Promise<GeminiResult> {
  if (!config.isGeminiConfigured) {
    return {
      intent: extractIntentDemo(transcript, products, customers, existingDraft),
      modelUsed: null,
      error: null,
    };
  }

  const normalizedTranscript = normalizeHindiNumbers(transcript);
  const productList = products
    .map((p) => `${p.name} (₹${p.selling_price_paise / 100})`)
    .join(', ');
  const customerNames = customers.map((c) => c.name).join(', ');

  const historyContext =
    recentMessages.length > 0
      ? `\nRECENT CONVERSATION HISTORY (oldest to newest):\n${recentMessages
          .slice(-6)
          .map((m) => `${m.sender === 'user' ? 'Shopkeeper' : 'Munimji'}: ${m.text}`)
          .join('\n')}\n`
      : '';

  const correctionContext = existingDraft
    ? `\nACTIVE DRAFT BEING CORRECTED:\n${JSON.stringify({
        customer: existingDraft.customer_name,
        items: existingDraft.items.map((i) => ({
          product: i.product_name,
          qty: i.qty,
        })),
        cash_paise: existingDraft.cash_paise,
        upi_paise: existingDraft.upi_paise,
        discount_paise: existingDraft.discount_paise,
      })}\nUser is correcting the previous draft. Merge the correction and set intent to "correction".\n`
    : '';

  const prompt = `You are Munimji, a shop billing assistant for an Indian hardware shop.
Given the conversation history and latest voice transcript from a shopkeeper (in Hindi, English, or Hinglish), extract the intent as structured JSON.

Available products (name and selling price): ${productList}
Known customers: ${customerNames}
${historyContext}${correctionContext}
RULES:
- IMPORTANT: If the transcript mentions ANY person/customer/supplier name (even a NEW one NOT in Known customers, such as "Neha ji", "नेहा जी", "Aditya ji", "सेन जी"), you MUST extract that name into "customer". NEVER return "customer": null just because they are not in Known customers.
- CRITICAL CONTEXT MERGE RULE: Look at RECENT CONVERSATION HISTORY. If Munimji's previous message asked a clarification question (e.g. "Which items did सेन जी purchase?" or "Ye purchase/supplier entry hai ya sale?") and the shopkeeper's new message answers it (e.g. "Switch." or "ye supplier entry hai"), you MUST combine the details from the earlier message(s) in RECENT CONVERSATION HISTORY (customer name, quantity, payment, etc.) with this answer and return the complete intent ("sale" or "supplier_purchase"). Do NOT turn a clarification reply like "Switch." into "price_check" or "stock_check"!
- SUPPLIER INTENTS: If the shopkeeper says they RECEIVED stock/goods FROM someone ("se maal aaya", "supplier se liya", "purchase entry", "mujhe payment karna hai"), use intent "supplier_purchase" (with total bill in payment.cash_paise or discount_paise? No: put what was paid now in payment.cash_paise/upi_paise, and if total bill amount is mentioned put it in note or items). If paying a supplier, use "supplier_payment".
- Only use intent "sale" when the shopkeeper is actually selling/billing items to a customer (or completing a sale clarification from history).
- Never guess or invent product names, customer names, or numbers not in the transcript/history
- If a product name is ambiguous or the transcript is not a shop command, set intent to "unclear" and set clarification_needed
- Convert Hindi number words to digits (do=2, teen=3, das=10, sau=100, hazaar=1000)
- All money values must be in paise (multiply rupees by 100)
- If the transcript modifies a previous draft (correction), set intent to "correction"
- If customer asks for an unavailable product ("available nahi", "nahi hai"), set intent to "missed_demand"

Return this exact JSON structure:
{
  "intent": "sale" | "price_check" | "stock_check" | "payment" | "supplier_purchase" | "supplier_payment" | "reservation" | "summary" | "reorder_suggestion" | "correction" | "missed_demand" | "unclear",
  "customer": "customer name or null",
  "items": [{"product_query": "what user said", "qty": number}],
  "payment": {"cash_paise": number, "upi_paise": number},
  "discount_paise": number,
  "pickup_time": "ISO string or null",
  "note": "any special instruction or null",
  "clarification_needed": "question to ask user, or null"
}

Transcript: "${normalizedTranscript}"`;

  const errors: string[] = [];

  for (const model of GEMINI_MODELS) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(config.geminiApiKey)}`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.1,
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as GeminiResponse;

      if (!response.ok) {
        const msg = data.error?.message || `HTTP ${response.status}`;
        errors.push(`${model}: ${response.status} (${msg})`);
        continue;
      }

      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      if (!rawText) {
        errors.push(`${model}: Empty response`);
        continue;
      }

      return {
        intent: parseIntentResponse(rawText),
        modelUsed: model,
        error: null,
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        errors.push(`${model}: Timed out after ${GEMINI_TIMEOUT_MS / 1000}s`);
      } else {
        errors.push(`${model}: ${err instanceof Error ? err.message : 'Network error'}`);
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  const combinedError = errors.join(' | ');
  console.warn('Gemini fallback triggered:', combinedError);

  return {
    intent: extractIntentDemo(transcript, products, customers, existingDraft),
    modelUsed: null,
    error: combinedError || 'Gemini unavailable — used local fallback',
  };
}
