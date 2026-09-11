import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService, Product } from '../core/product';
import { SaleService, SaleItem } from '../core/sale';

interface CartItem {
  product: Product;
  quantity: number;
}

@Component({
  selector: 'app-pos',
  imports: [CommonModule],
  templateUrl: './pos.html',
  styleUrl: './pos.scss'
})
export class Pos implements OnInit {

  products: Product[] = [];
  cart: CartItem[] = [];

  constructor(
    private productService: ProductService,
    private saleService: SaleService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadProducts();
  }

  loadProducts() {
    this.productService.getAll().subscribe({
      next: (data) => {
        this.products = data;
        this.cdr.detectChanges();
      }
    });
  }

  addToCart(product: Product) {
    const existing = this.cart.find(item => item.product.id === product.id);
    if (existing) {
      existing.quantity++;
    } else {
      this.cart.push({ product, quantity: 1 });
    }
  }

  removeFromCart(productId: number) {
    this.cart = this.cart.filter(item => item.product.id !== productId);
  }

  getTotal(): number {
    return this.cart.reduce((sum, item) => sum + (item.product.salePrice * item.quantity), 0);
  }

  confirmSale() {
    const items: SaleItem[] = this.cart.map(item => ({
      productId: item.product.id,
      quantity: item.quantity
    }));

    this.saleService.createSale(items).subscribe({
      next: (sale) => {
        console.log('Venta creada:', sale);
        this.cart = [];
      },
      error: (err) => {
        console.error('Error al crear venta:', err);
      }
    });
  }

}
