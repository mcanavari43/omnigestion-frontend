import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductService, Product } from '../core/product';
import { SaleService, SaleItem } from '../core/sale';
import { StockService, Stock } from '../core/stock';

interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-pos',
  imports: [CommonModule, FormsModule],
  templateUrl: './pos.html',
  styleUrl: './pos.scss'
})
export class Pos implements OnInit {

  products: Product[] = [];
  cart: CartItem[] = [];
  stockMap: Map<number, Stock> = new Map();

  showPendingOrderForm = false;
  pendingItem: CartItem | null = null;
  customerName = '';
  customerPhone = '';
  estimatedArrivalDate = '';
  paymentMethod = 'cash';
  searchTerm = '';
  showSplitChoice = false;
  splitSale = true;
  quickAdjustQuantity = 0;
  showQuickAdjust = false;

  constructor(
    private productService: ProductService,
    private saleService: SaleService,
    private stockService: StockService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  ngOnInit() {
    this.loadCartFromStorage();
    this.loadProducts();
  }

  get filteredProducts(): Product[] {
    if (!this.searchTerm.trim()) return this.products;
    const term = this.searchTerm.toLowerCase();
    return this.products.filter(p => p.name.toLowerCase().includes(term) || (p.externalCode && p.externalCode.toLowerCase().includes(term)));
  }

  loadProducts() {
    this.productService.getAll().subscribe({
      next: (data) => {
        this.products = data;
        this.stockService.getAll().subscribe({
          next: (stockList) => {
            stockList.forEach(s => this.stockMap.set(s.productId, s));
            this.cdr.detectChanges();
          }
        });
      }
    });
  }

  getStockQuantity(productId: number): number {
    return this.stockMap.get(productId)?.currentQuantity ?? 0;
  }

  getStockStatus(productId: number): string {
    const stock = this.stockMap.get(productId);
    if (!stock) return 'unknown';
    return stock.currentQuantity <= stock.minimumQuantity ? 'low' : 'ok';
  }

  hasStock(productId: number, quantity: number): boolean {
    const stock = this.stockMap.get(productId);
    return stock ? stock.currentQuantity >= quantity : false;
  }

  addToCart(product: Product) {
    const existing = this.cart.find(item => item.product.id === product.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ product, quantity: 1 });
    }
    this.saveCartToStorage();
  }

  removeFromCart(productId: number) {
    this.cart = this.cart.filter(item => item.product.id !== productId);
    this.saveCartToStorage();
  }

  getTotal(): number {
    return this.cart.reduce((sum, item) => sum + (item.product.salePrice * item.quantity), 0);
  }

  confirmSale() {
    const itemWithoutStock = this.cart.find(item => !this.hasStock(item.product.id, item.quantity));

    if (itemWithoutStock) {
      this.pendingItem = itemWithoutStock;
      this.showSplitChoice = true;
      return;
    }

    this.submitSale(this.cart);
  }

  chooseSplit(split: boolean) {
    this.showSplitChoice = false;
    this.splitSale = split;
    this.showPendingOrderForm = true;
  }

  openQuickAdjust() {
    this.showSplitChoice = false;
    this.showQuickAdjust = true;
    this.quickAdjustQuantity = 0;
  }

  quickAdjustReason = 'Stock no registrado';

  confirmQuickAdjust() {
    if (!this.pendingItem) return;

    this.stockService.adjustStock(this.pendingItem.product.id, 'in', this.quickAdjustQuantity, this.quickAdjustReason).subscribe({
      next: () => {
        this.showQuickAdjust = false;
        this.loadProducts();
        this.cdr.detectChanges();
      }
    });
  }


  confirmPendingOrder() {
    if (!this.pendingItem) return;

    const availableQty = this.stockMap.get(this.pendingItem.product.id)?.currentQuantity ?? 0;

    const item: SaleItem = {
      productId: this.pendingItem.product.id,
      quantity: this.pendingItem.quantity,
      customerName: this.customerName,
      customerPhone: this.customerPhone,
      estimatedArrivalDate: this.estimatedArrivalDate,
      splitSale: this.splitSale
    };

    this.saleService.createSale([item], this.paymentMethod).subscribe({
      next: () => {
        this.cart = this.cart.filter(i => i.product.id !== this.pendingItem?.product.id);
        this.saveCartToStorage();
        this.showPendingOrderForm = false;
        this.pendingItem = null;
        this.customerName = '';
        this.customerPhone = '';
        this.estimatedArrivalDate = '';
        this.loadProducts();
        this.cdr.detectChanges();

        if (this.cart.length > 0) {
          this.submitSale(this.cart);
        }
      }
    });
  }

  private submitSale(items: CartItem[]) {
    const saleItems: SaleItem[] = items.map(item => ({
      productId: item.product.id,
      quantity: item.quantity
    }));

    this.saleService.createSale(saleItems, this.paymentMethod).subscribe({
      next: (sale) => {
        this.cart = [];
        this.saveCartToStorage();
        this.loadProducts();
        this.cdr.detectChanges();
        if (sale) {
          this.router.navigate(['/ticket', sale.id], { queryParams: { auto: 'true' } });
        } else {
          this.router.navigate(['/pending-orders']);
        }
      },
      error: (err) => console.error('Error al crear venta:', err)
    });
  }

  private saveCartToStorage() {
    localStorage.setItem('pos_cart', JSON.stringify(this.cart));
  }

  private loadCartFromStorage() {
    const stored = localStorage.getItem('pos_cart');
    if (stored) {
      this.cart = JSON.parse(stored);
    }
  }
}
