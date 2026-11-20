import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {ActivatedRoute, Router} from '@angular/router';
import { SaleService, Sale } from '../core/sale';
import { BusinessConfigService, BusinessConfig } from '../core/business-config';
import { paymentMethodLabel } from '../core/payment-method';

@Component({
  selector: 'app-ticket',
  imports: [CommonModule],
  templateUrl: './ticket.html',
  styleUrl: './ticket.scss'
})
export class Ticket implements OnInit {

  sale: Sale | null = null;
  business: BusinessConfig | null = null;
  readonly paymentMethodLabel = paymentMethodLabel;

  constructor(
    private route: ActivatedRoute,
    private saleService: SaleService,
    private businessConfigService: BusinessConfigService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const isAuto = this.route.snapshot.queryParamMap.get('auto') === 'true';
    this.saleService.getSaleById(id).subscribe({
      next: (data) => {
        this.sale = data;
        this.cdr.detectChanges();
      }
    });
    this.businessConfigService.getConfig().subscribe({
      next: (data) => {
        this.business = data;
        this.cdr.detectChanges();
      }
    });

    if (isAuto) {
      setTimeout(() => {
        this.router.navigate(['/pos']);
      }, 3000);
  }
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

  print() {
    window.print();
  }
}
