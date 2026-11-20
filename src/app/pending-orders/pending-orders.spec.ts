import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { EMPTY } from 'rxjs';

import { PendingOrders } from './pending-orders';
import { SaleService } from '../core/sale';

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

  it('sends the chosen payment method code when delivering', () => {
    const markAsDelivered = vi.spyOn(TestBed.inject(SaleService), 'markAsDelivered').mockReturnValue(EMPTY);
    component.openDeliverModal({ id: 9, productName: 'Bisagra', customerName: 'Ana' } as any);
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const button = (label: string) =>
      Array.from(el.querySelectorAll('button')).find(b => b.textContent!.trim().endsWith(label))!;
    const click = (label: string) => {
      button(label).click();
      fixture.detectChanges();
    };

    expect(button('Confirmar entrega').disabled).toBe(false);

    click('Débito');
    click('Confirmar entrega');

    expect(markAsDelivered).toHaveBeenCalledWith(9, 'debit');
  });
});
