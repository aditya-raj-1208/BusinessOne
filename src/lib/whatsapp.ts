import type { Sale, SaleDraft } from '../types';
import { formatPaise } from './hindi-numbers';

export function generateBillTextFromSale(
  shopName: string,
  sale: Sale
): string {
  const lines: string[] = [
    `*${shopName}* — Bill`,
    `Date: ${new Date(sale.created_at).toLocaleString('en-IN')}`,
  ];

  if (sale.customer_name) {
    lines.push(`Customer: ${sale.customer_name}`);
  }

  lines.push('---');
  if (sale.items && sale.items.length > 0) {
    for (const item of sale.items) {
      const lineTotal = item.qty * item.unit_price_paise;
      lines.push(`${item.product_name ?? 'Item'} x ${item.qty} = ${formatPaise(lineTotal)}`);
    }
  } else {
    lines.push(`Bill Amount = ${formatPaise(sale.total_paise)}`);
  }
  lines.push('---');

  if (sale.discount_paise > 0) {
    lines.push(`Discount: -${formatPaise(sale.discount_paise)}`);
  }
  lines.push(`*Total: ${formatPaise(sale.total_paise)}*`);

  const payments: string[] = [];
  if (sale.cash_paise > 0) payments.push(`Cash: ${formatPaise(sale.cash_paise)}`);
  if (sale.upi_paise > 0) payments.push(`UPI (unverified): ${formatPaise(sale.upi_paise)}`);
  if (sale.credit_paise > 0) payments.push(`Udhaar/Credit: ${formatPaise(sale.credit_paise)}`);

  if (payments.length > 0) {
    lines.push(payments.join(' | '));
  }

  lines.push('Dhanyavaad! 🙏');
  return lines.join('\n');
}

export function generateBillText(
  shopName: string,
  draft: SaleDraft,
  newBalancePaise?: number
): string {
  const lines: string[] = [
    `*${shopName}* — Bill`,
    `Date: ${new Date().toLocaleDateString('en-IN')}`,
  ];

  if (draft.customer_name) {
    lines.push(`Customer: ${draft.customer_name}`);
  }

  lines.push('---');
  for (const item of draft.items) {
    const lineTotal = item.qty * item.unit_price_paise;
    lines.push(`${item.product_name} x ${item.qty} = ${formatPaise(lineTotal)}`);
  }
  lines.push('---');

  if (draft.discount_paise > 0) {
    lines.push(`Discount: -${formatPaise(draft.discount_paise)}`);
  }
  lines.push(`*Total: ${formatPaise(draft.total_paise)}*`);

  const payments: string[] = [];
  if (draft.cash_paise > 0) payments.push(`Cash: ${formatPaise(draft.cash_paise)}`);
  if (draft.upi_paise > 0) payments.push(`UPI (unverified): ${formatPaise(draft.upi_paise)}`);
  if (draft.credit_paise > 0) payments.push(`Udhaar/Credit: ${formatPaise(draft.credit_paise)}`);
  if (draft.return_paise > 0) payments.push(`Change Returned: ${formatPaise(draft.return_paise)}`);

  if (payments.length > 0) {
    lines.push(payments.join(' | '));
  }

  if (newBalancePaise !== undefined && newBalancePaise > 0) {
    lines.push(`Total Bakaya (Balance Due): ${formatPaise(newBalancePaise)}`);
  }

  lines.push('Dhanyavaad! 🙏');
  return lines.join('\n');
}

export function getWhatsAppLink(phone: string, billText: string): string {
  const digits = phone.replace(/\D/g, '');
  const formattedPhone = digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(billText);
  return formattedPhone
    ? `https://wa.me/${formattedPhone}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
