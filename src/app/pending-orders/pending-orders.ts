import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SaleService, PendingOrder } from '../core/sale';

@Component({
  selector: 'app-pending-orders',
  imports: [CommonModule],
  templateUrl: './pending-orders.html',
  styleUrl: './pending-orders.scss'
})
export class PendingOrders implements OnInit {

  orders: PendingOrder[] = [];

  constructor(
    private saleService: SaleService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadOrders();
  }

  loadOrders() {
    this.saleService.getPendingOrders().subscribe({
      next: (data) => {
        this.orders = data;
        this.cdr.detectChanges();
      }
    });
  }

  isLate(order: PendingOrder): boolean {
    const today = new Date();
    const estimated = new Date(order.estimatedArrivalDate);
    return order.status === 'pending' && estimated < today;
  }

  markAsDelivered(order: PendingOrder) {
    this.saleService.markAsDelivered(order.id).subscribe({
      next: () => {
        this.loadOrders();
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
