import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Products } from './products';

describe('Products', () => {
  let component: Products;
  let fixture: ComponentFixture<Products>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Products],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Products);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // Tests run without zone.js: direct state changes must mark the view dirty before rendering.
  function refresh() {
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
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

  it('opens the stock dialog with "Ingreso" preselected from "Ingresar mercadería"', async () => {
    component.products = [{ id: 3, name: 'tornillo', salePrice: 10 } as any];
    component.adjustType = 'out';
    refresh();
    const el = fixture.nativeElement as HTMLElement;

    const receiveButton = Array.from(el.querySelectorAll<HTMLButtonElement>('td button'))
      .find(b => b.textContent?.trim() === 'Ingresar mercadería')!;
    expect(receiveButton).toBeTruthy();

    receiveButton.click();
    refresh();
    await fixture.whenStable();

    expect(component.stockToAdjust).toBe(component.products[0]);
    expect(component.adjustType).toBe('in');
    const select = el.querySelector<HTMLSelectElement>('.modal select')!;
    expect(select.options[select.selectedIndex].textContent).toBe('Ingreso');
  });
});
