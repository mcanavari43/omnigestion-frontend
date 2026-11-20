import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { CashRegister } from './cash-register';
import { CashService, CashSession } from '../core/cash';
import { Auth } from '../core/auth';

const OPEN_SESSION: CashSession = {
  id: 3, userId: 2, userName: 'Ana', status: 'open', openedAt: '2026-11-20T09:05:00', closedAt: null,
  openingAmount: 1000,
  totals: { cash: 500.5, debit: 150, credit: 400, transfer: 75.25, mercadopago: 60 },
  salesCount: 6, expectedCash: 1500.5, countedCash: null, difference: null, notes: null
};

function closedSession(countedCash: number, difference: number): CashSession {
  return { ...OPEN_SESSION, status: 'closed', closedAt: '2026-11-20T18:30:00', countedCash, difference };
}

describe('CashRegister', () => {
  let fixture: ComponentFixture<CashRegister>;
  let cashService: CashService;

  async function setup(role: string, current: CashSession | null) {
    await TestBed.configureTestingModule({
      imports: [CashRegister],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    TestBed.inject(Auth).currentUser = { id: 2, name: 'Ana', username: 'ana', role, active: true };
    cashService = TestBed.inject(CashService);
    vi.spyOn(cashService, 'getCurrent').mockReturnValue(of(current));
    vi.spyOn(cashService, 'getSessions').mockReturnValue(of([closedSession(1490.5, -10)]));

    fixture = TestBed.createComponent(CashRegister);
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  function refresh() {
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  }

  function submitClose(el: HTMLElement, counted: string) {
    const input = el.querySelector<HTMLInputElement>('#counted-cash')!;
    input.value = counted;
    input.dispatchEvent(new Event('input'));
    Array.from(el.querySelectorAll('button')).find(b => b.textContent!.trim() === 'Cerrar caja')!.click();
    refresh();
  }

  it('shows the running totals per payment method and the expected cash', async () => {
    const el = await setup('employee', OPEN_SESSION);
    const totals = el.querySelector('.current-session .totals')!.textContent!;

    expect(totals).toContain('Efectivo');
    expect(totals).toContain('$500,50');
    expect(totals).toContain('Tarjeta de débito');
    expect(totals).toContain('$150,00');
    expect(totals).toContain('Transferencia');
    expect(totals).toContain('$75,25');
    expect(totals).toContain('Mercado Pago');
    expect(el.querySelector('.current-session .expected')!.textContent).toContain('$1.500,50');
    expect(el.querySelector('label[for="counted-cash"]')!.textContent).toContain('Efectivo contado');
  });

  it('closes the register and shows a shortage from the close response', async () => {
    const el = await setup('employee', OPEN_SESSION);
    const close = vi.spyOn(cashService, 'close').mockReturnValue(of(closedSession(1450.2, -50.3)));

    submitClose(el, '1450.2');

    expect(close).toHaveBeenCalledWith(1450.2, '');
    const summary = el.querySelector('.closing-summary')!;
    expect(summary.querySelector('.expected')!.textContent).toContain('$1.500,50');
    expect(summary.querySelector('.counted')!.textContent).toContain('$1.450,20');
    const difference = summary.querySelector('.difference')!;
    expect(difference.textContent).toContain('Faltante: $50,30');
    expect(difference.classList).toContain('shortage');
    expect(el.querySelector('[role="status"].sr-only')!.textContent).toContain('Caja cerrada. Faltante: $50,30');
    // Nothing is open after closing: the open form is offered again.
    expect(el.textContent).toContain('La caja está cerrada');
  });

  it.each([
    [1510.5, 10, 'Sobrante: $10,00', 'surplus'],
    [1500.5, 0, 'Caja cuadrada', 'balanced']
  ])('labels a counted cash of %s as "%s"', async (counted, difference, text, cssClass) => {
    const el = await setup('employee', OPEN_SESSION);
    vi.spyOn(cashService, 'close').mockReturnValue(of(closedSession(counted, difference)));

    submitClose(el, String(counted));

    const label = el.querySelector('.closing-summary .difference')!;
    expect(label.textContent).toContain(text);
    expect(label.classList).toContain(cssClass);
  });

  it('does not call the backend when the counted cash is missing', async () => {
    const el = await setup('employee', OPEN_SESSION);
    const close = vi.spyOn(cashService, 'close');

    submitClose(el, '');

    expect(close).not.toHaveBeenCalled();
    expect(el.querySelector('#close-error')!.textContent).toContain('Ingresá el efectivo contado');
  });

  it('offers the open form when no register is open', async () => {
    const el = await setup('employee', null);

    expect(el.textContent).toContain('La caja está cerrada');
    expect(el.querySelector('label[for="cash-page-open-amount"]')!.textContent).toContain('Monto inicial');
    expect(el.querySelector('.current-session')).toBeNull();
  });

  it('hides the sessions table from employees', async () => {
    const el = await setup('employee', OPEN_SESSION);

    expect(el.textContent).not.toContain('Cierres de caja');
    expect(el.querySelector('table')).toBeNull();
    expect(cashService.getSessions).not.toHaveBeenCalled();
  });

  it('shows the sessions table to the owner', async () => {
    const el = await setup('owner', OPEN_SESSION);

    expect(el.querySelector('#sessions-title')!.textContent).toContain('Cierres de caja');
    const row = el.querySelector('tbody tr')!;
    expect(row.textContent).toContain('Ana');
    expect(row.textContent).toContain('20/11/2026 18:30');
    expect(row.textContent).toContain('$1.490,50');
    expect(row.textContent).toContain('Faltante: $10,00');
    expect(cashService.getSessions).toHaveBeenCalled();
  });
});
