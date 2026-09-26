import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { SaleService, PendingOrder } from '../core/sale';

@Component({
  selector: 'app-pending-orders',
  imports: [CommonModule, FormsModule],
  templateUrl: './pending-orders.html',
  styleUrl: './pending-orders.scss'
})
export class PendingOrders implements OnInit {

  orders: PendingOrder[] = [];
  orderToDeliver: PendingOrder | null = null;
  deliverPaymentMethod = 'cash';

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
  }

  closeDeliverModal() {
    this.orderToDeliver = null;
  }

  confirmDeliver() {
    if (!this.orderToDeliver) return;

    this.saleService.markAsDelivered(this.orderToDeliver.id, this.deliverPaymentMethod).subscribe({
      next: (sale) => {
        this.closeDeliverModal();
        this.loadOrders();
        this.cdr.detectChanges();
        this.router.navigate(['/ticket', sale.id], { queryParams: { auto: 'true' } });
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
