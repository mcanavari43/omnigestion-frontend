import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { SaleService, PendingOrder } from '../core/sale';
import { PaymentMethodCode } from '../core/payment-method';
import { PaymentMethodSelector } from '../payment-method-selector/payment-method-selector';
import { CASH_CLOSED_MESSAGE } from '../core/cash';

@Component({
  selector: 'app-pending-orders',
  imports: [CommonModule, RouterLink, PaymentMethodSelector],
  templateUrl: './pending-orders.html',
  styleUrl: './pending-orders.scss'
})
export class PendingOrders implements OnInit {

  orders: PendingOrder[] = [];
  orderToDeliver: PendingOrder | null = null;
  deliverPaymentMethod: PaymentMethodCode | null = 'cash';
  deliverError = '';
  readonly cashClosedMessage = CASH_CLOSED_MESSAGE;

  constructor(
    private saleService: SaleService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    this.saleService.getPendingOrders().subscribe({
      next: (data) => {
        this.orders = data.sort((a, b) => b.id - a.id);
        this.cdr.detectChanges();
      }
    });
  }

  isLate(order: PendingOrder): boolean {
    const today = new Date();
    const estimated = new Date(order.estimatedArrivalDate);
    return order.status === 'pending' && estimated < today;
  }

  openDeliverModal(order: PendingOrder) {
    this.orderToDeliver = order;
    this.deliverPaymentMethod = 'cash';
    this.deliverError = '';
  }

  closeDeliverModal() {
    this.orderToDeliver = null;
    this.deliverError = '';
  }

  confirmDeliver() {
    if (!this.orderToDeliver || !this.deliverPaymentMethod) return;

    this.saleService.markAsDelivered(this.orderToDeliver.id, this.deliverPaymentMethod).subscribe({
      next: (sale) => {
        this.closeDeliverModal();
        this.loadOrders();
        this.cdr.detectChanges();
        this.router.navigate(['/ticket', sale.id], { queryParams: { auto: 'true' } });
      },
      // Delivering charges the customer, so the backend rejects it while the register is closed.
      error: (err) => {
        this.deliverError = err.error?.message || 'No se pudo registrar la entrega.';
        this.cdr.detectChanges();
      }
    });
  }

  cancelOrder(order: PendingOrder) {
    this.saleService.cancelPendingOrder(order.id).subscribe({
      next: () => {
        this.loadOrders();
        this.cdr.detectChanges();
      }
    });
  }

  formatDate(dateString: string): string {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  }

}
