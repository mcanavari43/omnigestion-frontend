import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { PendingOrders } from './pending-orders';

describe('PendingOrders', () => {
  let component: PendingOrders;
  let fixture: ComponentFixture<PendingOrders>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PendingOrders],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(PendingOrders);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
