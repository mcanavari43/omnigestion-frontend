import { paymentMethodLabel } from './payment-method';

describe('paymentMethodLabel', () => {
  it.each([
    ['cash', 'Efectivo'],
    ['debit', 'Tarjeta de débito'],
    ['credit', 'Tarjeta de crédito'],
    ['transfer', 'Transferencia'],
    ['mercadopago', 'Mercado Pago']
  ])('maps %s to %s', (code, label) => {
    expect(paymentMethodLabel(code)).toBe(label);
  });

  it('maps the legacy card code to Tarjeta', () => {
    expect(paymentMethodLabel('card')).toBe('Tarjeta');
  });

  it('shows unknown legacy text unchanged and empty values as blank', () => {
    expect(paymentMethodLabel('cheque')).toBe('cheque');
    expect(paymentMethodLabel(undefined)).toBe('');
    expect(paymentMethodLabel(null)).toBe('');
  });
});
