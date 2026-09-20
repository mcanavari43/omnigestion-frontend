import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Pos } from './pos';

describe('Pos', () => {
  let component: Pos;
  let fixture: ComponentFixture<Pos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pos],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Pos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate total correctly for multiple items', () => {
    component.cart = [
      { product: { id: 1, name: 'Bisagra', salePrice: 100 } as any, quantity: 2 },
      { product: { id: 2, name: 'Cerradura', salePrice: 500 } as any, quantity: 1 }
    ];

    expect(component.getTotal()).toBe(700);
  });

  it('should return 0 for an empty cart', () => {
    component.cart = [];

    expect(component.getTotal()).toBe(0);
  });
});
