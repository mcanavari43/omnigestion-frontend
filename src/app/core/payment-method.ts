/** Payment method codes accepted by the backend. */
export type PaymentMethodCode = 'cash' | 'debit' | 'credit' | 'transfer' | 'mercadopago';

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodCode, string> = {
  cash: 'Efectivo',
  debit: 'Tarjeta de débito',
  credit: 'Tarjeta de crédito',
  transfer: 'Transferencia',
  mercadopago: 'Mercado Pago'
};

// Codes stored before débito/crédito existed; kept only for display.
const LEGACY_PAYMENT_METHOD_LABELS: Record<string, string> = {
  card: 'Tarjeta'
};

/** Spanish label for a stored payment method; unknown legacy text is shown as-is. */
export function paymentMethodLabel(code: string | null | undefined): string {
  if (!code) return '';
  return PAYMENT_METHOD_LABELS[code as PaymentMethodCode] ?? LEGACY_PAYMENT_METHOD_LABELS[code] ?? code;
}
