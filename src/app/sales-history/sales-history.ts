import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SaleService, Sale } from '../core/sale';
import { paymentMethodLabel } from '../core/payment-method';

@Component({
  selector: 'app-sales-history',
  imports: [CommonModule, RouterLink],
  templateUrl: './sales-history.html',
  styleUrl: './sales-history.scss'
})
export class SalesHistory implements OnInit {

  sales: Sale[] = [];
  readonly paymentMethodLabel = paymentMethodLabel;

  constructor(
    private saleService: SaleService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadSales();
  }

  loadSales() {
    this.saleService.getAllSales().subscribe({
      next: (data) => {
        this.sales = data.sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime());
        this.cdr.detectChanges();
      }
    });
  }

  isToday(dateString: string | undefined): boolean {
    if (!dateString) return false;
    const saleDate = new Date(dateString);
    const today = new Date();
    return saleDate.getDate() === today.getDate() &&
      saleDate.getMonth() === today.getMonth() &&
      saleDate.getFullYear() === today.getFullYear();
  }

  formatDate(dateString: string | undefined): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  }

  formatStatus(status: string): string {
    const statusMap: { [key: string]: string } = {
      'confirmed': 'Confirmada',
      'cancelled': 'Cancelada'
    };
    return statusMap[status] || status;
  }

}
