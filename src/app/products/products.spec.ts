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
});
