import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ProductService, Product } from '../core/product';
import { SaleService, SaleItem } from '../core/sale';
import { StockService, Stock } from '../core/stock';
import { PaymentMethodCode } from '../core/payment-method';
import { PaymentMethodSelector } from '../payment-method-selector/payment-method-selector';
import { CashService, CashSession, CASH_CLOSED_MESSAGE, formatCashTime } from '../core/cash';
import { CashOpenForm } from '../cash-open-form/cash-open-form';

interface CartItem {
  product: Product;
  quantity: number;
}

// Upper bound for a typed cart quantity; keeps totals sane and fits the backend Integer.
const MAX_CART_QUANTITY = 99999;

import { POS_CART_KEY } from '../core/auth';
@Component({
  selector: 'app-pos',
  imports: [CommonModule, FormsModule, RouterLink, PaymentMethodSelector, CashOpenForm],
  templateUrl: './pos.html',
  styleUrl: './pos.scss'
})
export class Pos implements OnInit {

  products: Product[] = [];
  cart: CartItem[] = [];
  stockMap: Map<number, Stock> = new Map();

  showPendingOrderForm = false;
  pendingCartItems: CartItem[] = [];
  customerName = '';
  customerPhone = '';
  estimatedArrivalDate = '';
  paymentMethod: PaymentMethodCode | null = 'cash';
  searchTerm = '';
  stockLoaded = false;

  quickAdjustProduct: Product | null = null;
  quickAdjustQuantity = 0;
  quickAdjustReason = 'Stock no registrado';
  showQuickAdjust = false;
  quickAdjustError = '';

  // Selling needs the user's register open; null while closed or not loaded yet.
  cashSession: CashSession | null = null;
  cashChecked = false;
  saleError = '';
  readonly formatCashTime = formatCashTime;

  constructor(
    private productService: ProductService,
    private saleService: SaleService,
    private stockService: StockService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private cashService: CashService
  ) { }

  ngOnInit() {
    this.loadCartFromStorage();
    this.loadProducts();
    this.loadCashSession();
  }

  loadCashSession() {
    this.cashService.getCurrent().subscribe({
      next: (session) => {
        this.cashSession = session;
        this.cashChecked = true;
        this.cdr.detectChanges();
      },
      error: () => {
        this.cashSession = null;
        this.cashChecked = true;
        this.cdr.detectChanges();
      }
    });
  }

  onCashOpened(session: CashSession) {
    this.cashSession = session;
    this.cashChecked = true;
    this.saleError = '';
    this.cdr.detectChanges();
  }

  /** Shows the backend reason; if the register was closed meanwhile, falls back to the open form. */
  private handleSaleError(err: { error?: { message?: string } }) {
    const message = err.error?.message || 'No se pudo registrar la venta.';
    if (message === CASH_CLOSED_MESSAGE) {
      this.cashSession = null;
      this.closePendingOrderForm();
    }
    this.saleError = message;
    this.cdr.detectChanges();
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
            this.stockLoaded = true;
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

  increaseQuantity(item: CartItem) {
    item.quantity++;
    this.saveCartToStorage();
  }

  decreaseQuantity(item: CartItem) {
    if (item.quantity <= 1) return;
    item.quantity--;
    this.saveCartToStorage();
  }

  /** Applies a typed quantity only when it is a whole number >= 1; otherwise waits for blur. */
  onQuantityInput(item: CartItem, rawValue: string) {
    const quantity = Number(rawValue);
    if (rawValue.trim() === '' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_CART_QUANTITY) return;
    item.quantity = quantity;
    this.saveCartToStorage();
  }

  /** Restores the field to the last valid quantity when the typed value was left invalid. */
  onQuantityBlur(item: CartItem, input: HTMLInputElement) {
    input.value = String(item.quantity);
  }

  isShortOfStock(item: CartItem): boolean {
    return this.stockLoaded && !this.hasStock(item.product.id, item.quantity);
  }

  getStockShortageNotice(item: CartItem): string {
    const available = this.getStockQuantity(item.product.id);
    const availability = available <= 0
      ? 'No hay stock.'
      : `Hay ${available} ${available === 1 ? 'disponible' : 'disponibles'}.`;
    return `${availability} Cargá todo lo que pide el cliente: lo que falte queda como pedido pendiente.`;
  }

  /** True when the line holds exactly all the available stock: the moment a seller would stop adding. */
  isAtStockLimit(item: CartItem): boolean {
    const available = this.getStockQuantity(item.product.id);
    return this.stockLoaded && available > 0 && item.quantity === available;
  }

  getStockLimitNotice(item: CartItem): string {
    const available = this.getStockQuantity(item.product.id);
    return `Es todo el stock disponible (${available}). Si el cliente quiere más, seguí sumando: lo que falte queda como pedido pendiente.`;
  }

  isOutOfStock(productId: number): boolean {
    return this.stockLoaded && this.getStockQuantity(productId) <= 0;
  }

  removeFromCart(productId: number) {
    this.cart = this.cart.filter(item => item.product.id !== productId);
    this.saveCartToStorage();
  }

  getTotal(): number {
    return this.cart.reduce((sum, item) => sum + (item.product.salePrice * item.quantity), 0);
  }

  confirmSale() {
    if (!this.cashSession || !this.paymentMethod) return;
    this.saleError = '';

    const itemsWithoutStock = this.cart.filter(item => !this.hasStock(item.product.id, item.quantity));

    if (itemsWithoutStock.length > 0) {
      this.pendingCartItems = itemsWithoutStock;
      this.customerName = '';
      this.customerPhone = '';
      this.estimatedArrivalDate = '';
      this.showPendingOrderForm = true;
      return;
    }

    this.submitSale(this.cart);
  }

  closePendingOrderForm() {
    this.showPendingOrderForm = false;
    this.pendingCartItems = [];
  }

  openQuickAdjust(product: Product) {
    this.quickAdjustProduct = product;
    this.quickAdjustQuantity = 0;
    this.quickAdjustReason = 'Stock no registrado';
    this.quickAdjustError = '';
    this.showQuickAdjust = true;
  }

  closeQuickAdjust() {
    this.showQuickAdjust = false;
    this.quickAdjustProduct = null;
  }

  confirmQuickAdjust() {
    if (!this.quickAdjustProduct) return;

    this.stockService.adjustStock(this.quickAdjustProduct.id, 'in', this.quickAdjustQuantity, this.quickAdjustReason).subscribe({
      next: (updatedStock) => {
        this.stockMap.set(updatedStock.productId, updatedStock);

        this.pendingCartItems = this.pendingCartItems.filter(item => !this.hasStock(item.product.id, item.quantity));

        if (this.pendingCartItems.length === 0) {
          this.closeQuickAdjust();
          this.closePendingOrderForm();
        } else {
          this.closeQuickAdjust();
        }

        this.loadProducts();
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al ajustar stock:', err);
        this.quickAdjustError = err.error?.message || 'No se pudo ajustar el stock.';
      }
    });
  }

  confirmMultiPendingOrder() {
    if (!this.cashSession || !this.paymentMethod) return;

    const pendingSaleItems: SaleItem[] = this.pendingCartItems.map(cartItem => ({
      productId: cartItem.product.id,
      quantity: cartItem.quantity,
      customerName: this.customerName,
      customerPhone: this.customerPhone,
      estimatedArrivalDate: this.estimatedArrivalDate,
      splitSale: true
    }));

    const availableCartItems = this.cart.filter(item => this.hasStock(item.product.id, item.quantity));
    const availableSaleItems: SaleItem[] = availableCartItems.map(item => ({
      productId: item.product.id,
      quantity: item.quantity
    }));

    const allItems = [...availableSaleItems, ...pendingSaleItems];

    this.saleService.createSale(allItems, this.paymentMethod).subscribe({
      next: (sale) => {
        this.cart = [];
        this.saveCartToStorage();
        this.closePendingOrderForm();
        this.loadProducts();
        this.cdr.detectChanges();
        if (sale) {
          this.router.navigate(['/ticket', sale.id], { queryParams: { auto: 'true' } });
        } else {
          this.router.navigate(['/pending-orders']);
        }
      },
      error: (err) => this.handleSaleError(err)
    });
  }

  private submitSale(items: CartItem[]) {
    if (!this.cashSession || !this.paymentMethod) return;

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
      error: (err) => {
        console.error('Error al crear venta:', err);
        this.handleSaleError(err);
      }
    });
  }

  private saveCartToStorage() {
    localStorage.setItem(POS_CART_KEY, JSON.stringify(this.cart));
  }

  private loadCartFromStorage() {
    const stored = localStorage.getItem(POS_CART_KEY);
    if (stored) {
      this.cart = JSON.parse(stored);
    }
  }
}
