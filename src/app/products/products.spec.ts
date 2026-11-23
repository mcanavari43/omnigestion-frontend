import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Products } from './products';
import { Auth } from '../core/auth';
import { StockService } from '../core/stock';
import { ProductService } from '../core/product';
import { of } from 'rxjs';

const OWNER = { id: 1, name: 'Juan', username: 'juan', role: 'owner', active: true };
const CASHIER = {
  id: 2, name: 'Cajero', username: 'cajero', role: 'employee', active: true,
  permissions: ['product.view', 'stock.adjust', 'sale.create'],
};

describe('Products', () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    TestBed.inject(Auth).currentUser = OWNER;
    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // Tests run without zone.js: direct state changes must mark the view dirty before rendering.
  function refresh() {
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  }

  // Recreates the screen for another user, with one product listed.
  function renderAs(user: typeof OWNER | typeof CASHIER): HTMLElement {
    fixture.destroy();
    TestBed.inject(Auth).currentUser = user;
    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    component.products = [{ id: 3, name: 'tornillo', salePrice: 10 } as any];
    refresh();
    return fixture.nativeElement as HTMLElement;
  }

  function buttonLabels(el: HTMLElement, selector: string): string[] {
    return Array.from(el.querySelectorAll<HTMLButtonElement>(selector)).map(b => b.textContent!.trim());
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should return "low" when stock is at or below minimum', () => {
    const status = component.getStockStatus({ currentQuantity: 5, minimumQuantity: 10 } as any);
    expect(status).toBe('low');
  });

  it('should return "ok" when stock is above minimum', () => {
    const status = component.getStockStatus({ currentQuantity: 15, minimumQuantity: 10 } as any);
    expect(status).toBe('ok');
  });

  it('should return "unknown" when no stock record exists', () => {
    const status = component.getStockStatus(undefined);
    expect(status).toBe('unknown');
  });

  it('gives the owner every product action', () => {
    const el = renderAs(OWNER);

    expect(buttonLabels(el, 'td button')).toEqual(['Ingresar mercadería', 'Ajustar Stock', 'Editar', 'Eliminar', 'Movimientos', 'Historial de precios']);
    expect(buttonLabels(el, '.products-container > button')).toContain('+Agregar producto');
  });

  it('lets a cashier only receive goods and view the history', () => {
    const el = renderAs(CASHIER);

    expect(buttonLabels(el, 'td button')).toEqual(['Ingresar mercadería', 'Movimientos', 'Historial de precios']);
    expect(buttonLabels(el, '.products-container > button')).not.toContain('+Agregar producto');
  });

  it('opens "Ingresar mercadería" as an income without a movement type to choose', async () => {
    const el = renderAs(CASHIER);
    component.adjustType = 'out';

    el.querySelector<HTMLButtonElement>('td button.btn-receive')!.click();
    refresh();
    await fixture.whenStable();

    expect(component.stockToAdjust).toBe(component.products[0]);
    expect(component.adjustType).toBe('in');
    expect(el.querySelector('.modal h3')!.textContent).toBe('Ingresar mercadería');
    expect(el.querySelector('.modal select')).toBeNull();
  });

  it('still lets the owner choose the movement type in "Ajustar Stock"', async () => {
    const el = renderAs(OWNER);

    el.querySelector<HTMLButtonElement>('td button.btn-adjust')!.click();
    refresh();
    await fixture.whenStable();

    const select = el.querySelector<HTMLSelectElement>('.modal select')!;
    expect(Array.from(select.options).map(o => o.textContent)).toEqual(['Ingreso', 'Egreso']);
  });

  it('reminds the owner to use Facturación for sales only when the type is "out"', async () => {
    const el = renderAs(OWNER);
    const hint = 'Para registrar una venta, usá Facturación.';

    el.querySelector<HTMLButtonElement>('td button.btn-adjust')!.click();
    refresh();
    await fixture.whenStable();
    expect(el.querySelector('.modal')!.textContent).not.toContain(hint);

    component.adjustType = 'out';
    refresh();
    expect(el.querySelector('.modal')!.textContent).toContain(hint);
  });

  it('shows the owner the minimum stock prefilled, but not in "Ingresar mercadería"', async () => {
    const el = renderAs(OWNER);
    component.stockMap.set(3, { id: 1, productId: 3, productName: 'tornillo', currentQuantity: 8, minimumQuantity: 5 });

    el.querySelector<HTMLButtonElement>('td button.btn-adjust')!.click();
    refresh();
    await fixture.whenStable();
    expect(el.querySelector('.modal .minimum-input')).not.toBeNull();
    expect(component.minimumQuantity).toBe(5);

    component.openReceiveGoodsModal(component.products[0]);
    refresh();
    expect(el.querySelector('.modal .minimum-input')).toBeNull();
  });

  it('saves a valid minimum through the stock service', () => {
    renderAs(OWNER);
    const spy = vi.spyOn(TestBed.inject(StockService), 'setMinimumQuantity').mockReturnValue(of({} as any));
    component.openAdjustModal(component.products[0]);

    component.minimumQuantity = 7;
    component.saveMinimum();

    expect(spy).toHaveBeenCalledWith(3, 7);
  });

  it('rejects an empty, negative or non-integer minimum without calling the service', () => {
    renderAs(OWNER);
    const spy = vi.spyOn(TestBed.inject(StockService), 'setMinimumQuantity');
    component.openAdjustModal(component.products[0]);

    for (const value of [null, -1, 2.5]) {
      component.minimumQuantity = value;
      component.saveMinimum();
    }

    expect(spy).not.toHaveBeenCalled();
    expect(component.formError).toBe('El stock mínimo debe ser un número entero mayor o igual a 0.');
  });

  it('lists the stock movements of a product in a read-only dialog', async () => {
    const el = renderAs(CASHIER);
    vi.spyOn(TestBed.inject(StockService), 'getMovements').mockReturnValue(of([
      { date: '2026-09-07T10:30:00', type: 'out', quantity: 2, reason: 'Rotura' },
      { date: '2026-09-01T09:00:00', type: 'in', quantity: 10, reason: 'Compra' },
    ]));

    el.querySelector<HTMLButtonElement>('td button.btn-movements')!.click();
    refresh();
    await fixture.whenStable();

    const rows = Array.from(el.querySelectorAll('.modal tbody tr'))
      .map(r => Array.from(r.querySelectorAll('td')).map(td => td.textContent!.trim()));
    expect(rows).toEqual([
      ['07/09/2026 10:30', 'Egreso', '2', 'Rotura'],
      ['01/09/2026 09:00', 'Ingreso', '10', 'Compra'],
    ]);
    expect(el.querySelector('.modal input')).toBeNull();
  });

  it('lists the price changes of a product in a read-only dialog', async () => {
    const el = renderAs(OWNER);
    vi.spyOn(TestBed.inject(ProductService), 'getPriceHistory').mockReturnValue(of([
      { type: 'cost_price', previousValue: 60, newValue: 70, date: '2026-09-07T10:30:00' },
      { type: 'sale_price', previousValue: 100, newValue: 120, date: '2026-09-01T09:00:00' },
    ]));

    el.querySelector<HTMLButtonElement>('td button.btn-price-history')!.click();
    refresh();
    await fixture.whenStable();

    const rows = Array.from(el.querySelectorAll('.modal tbody tr'))
      .map(r => Array.from(r.querySelectorAll('td')).map(td => td.textContent!.trim()));
    expect(rows).toEqual([
      ['07/09/2026 10:30', 'Costo', '$60', '$70'],
      ['01/09/2026 09:00', 'Venta', '$100', '$120'],
    ]);
  });
});
