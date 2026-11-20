import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PaymentMethodSelector } from './payment-method-selector';

describe('PaymentMethodSelector', () => {
  let component: PaymentMethodSelector;
  let fixture: ComponentFixture<PaymentMethodSelector>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PaymentMethodSelector]
    }).compileComponents();

    fixture = TestBed.createComponent(PaymentMethodSelector);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function el(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  // Buttons show an icon before the label, so match on the visible label at the end.
  function button(label: string): HTMLButtonElement {
    const found = Array.from(el().querySelectorAll('button')).find(b => b.textContent!.trim().endsWith(label));
    if (!found) throw new Error(`Button "${label}" not found`);
    return found;
  }

  it('offers the five methods as direct choices and defaults to Efectivo', () => {
    const labels = Array.from(el().querySelectorAll('button')).map(b => b.querySelector('span:last-child')!.textContent);

    expect(labels).toEqual(['Efectivo', 'Débito', 'Crédito', 'Transferencia', 'Mercado Pago']);
    expect(component.value()).toBe('cash');
    expect(button('Efectivo').getAttribute('aria-pressed')).toBe('true');
  });

  it.each([
    ['Débito', 'debit'],
    ['Crédito', 'credit'],
    ['Transferencia', 'transfer'],
    ['Mercado Pago', 'mercadopago']
  ])('sets the code with a single click on %s', (label, code) => {
    button(label).click();
    fixture.detectChanges();

    expect(component.value()).toBe(code);
    expect(button(label).getAttribute('aria-pressed')).toBe('true');
    expect(button('Efectivo').getAttribute('aria-pressed')).toBe('false');
  });

  it('shows a visible title that labels the group', () => {
    const group = el().querySelector('[role="group"]')!;
    const title = el().querySelector('#' + group.getAttribute('aria-labelledby'))!;

    expect(title.textContent).toBe('Método de pago');
  });
});
