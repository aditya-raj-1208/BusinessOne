import type { Customer, Product } from '../types';

function trigrams(str: string): Set<string> {
  const normalized = `  ${str.toLowerCase().trim()}  `;
  const set = new Set<string>();
  for (let i = 0; i <= normalized.length - 3; i++) {
    set.add(normalized.slice(i, i + 3));
  }
  return set;
}

export function trigramSimilarity(a: string, b: string): number {
  const ta = trigrams(a);
  const tb = trigrams(b);
  if (ta.size === 0 || tb.size === 0) return 0;

  let intersection = 0;
  for (const t of ta) {
    if (tb.has(t)) intersection++;
  }
  const union = ta.size + tb.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface ProductMatchResult {
  product: Product;
  score: number;
}

/**
 * Matches a spoken product query against product names and aliases
 * using exact/substring checks + trigram similarity.
 */
export function matchProduct(query: string, products: Product[]): ProductMatchResult | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  let best: ProductMatchResult | null = null;

  for (const product of products) {
    const candidates = [product.name, ...product.aliases];
    for (const candidate of candidates) {
      const c = candidate.toLowerCase().trim();
      if (c === q) {
        return { product, score: 1.0 };
      }

      let score = trigramSimilarity(q, c);

      // Boost if query is contained in candidate or vice versa
      if (c.includes(q) || q.includes(c)) {
        score = Math.max(score, 0.78);
      }

      // Token overlap boost
      const qTokens = q.split(/\s+/);
      const cTokens = c.split(/\s+/);
      const matchedTokens = qTokens.filter((qt) =>
        cTokens.some((ct) => ct.includes(qt) || qt.includes(ct))
      );
      if (qTokens.length > 0 && matchedTokens.length > 0) {
        const tokenScore = matchedTokens.length / Math.max(qTokens.length, cTokens.length);
        score = Math.max(score, tokenScore * 0.85);
      }

      if (!best || score > best.score) {
        best = { product, score };
      }
    }
  }

  if (best && best.score >= 0.3) {
    return best;
  }
  return null;
}

export function matchCustomer(query: string, customers: Customer[]): Customer | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;

  let bestCustomer: Customer | null = null;
  let bestScore = 0;

  for (const customer of customers) {
    const c = customer.name.toLowerCase().trim();
    if (c === q) return customer;

    let score = trigramSimilarity(q, c);
    if (c.includes(q) || q.includes(c)) {
      score = Math.max(score, 0.8);
    }

    if (score > bestScore) {
      bestScore = score;
      bestCustomer = customer;
    }
  }

  return bestScore >= 0.35 ? bestCustomer : null;
}
