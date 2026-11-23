import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService, Product, PriceChange } from '../core/product';
import { StockService, Stock, StockMovement } from '../core/stock';
import { FormsModule } from '@angular/forms';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-products',
  imports: [CommonModule, FormsModule],
  templateUrl: './products.html',
  styleUrl: './products.scss'
})
export class Products implements OnInit {

  products: Product[] = [];
  stockMap: Map<number, Stock> = new Map();
  formError = '';
  actionError = '';
  searchTerm = '';

  constructor(
    private productService: ProductService,
    private stockService: StockService,
    private cdr: ChangeDetectorRef,
    private auth: Auth
  ) { }

  /** Creating, editing and deleting products (product.edit). */
  canEditProducts(): boolean {
    return this.auth.hasPermission('product.edit');
  }

  /** Receiving goods from a supplier: a stock income (stock.adjust). */
  canReceiveGoods(): boolean {
    return this.auth.hasPermission('stock.adjust');
  }

  /**
   * Any other stock movement (outflows, corrections) is reserved to the owner: an employee must
   * register sales in Facturación so they are charged and recorded (usability finding UX-03).
   */
  canAdjustStock(): boolean {
    return this.auth.isOwner();
  }

  ngOnInit() {
    this.loadData();
  }

  get filteredProducts(): Product[] {
    if (!this.searchTerm.trim()) return this.products;
    const term = this.searchTerm.toLowerCase();
    return this.products.filter(p => p.name.toLowerCase().includes(term) || (p.externalCode && p.externalCode.toLowerCase().includes(term)));
  }

  loadData() {
    this.productService.getAll().subscribe({
      next: (products) => {
        this.products = products;

        this.stockService.getAll().subscribe({
          next: (stockList) => {
            stockList.forEach(s => this.stockMap.set(s.productId, s));
            this.cdr.detectChanges();
          }
        });
      },
      error: (err) => {
        console.error('Error al cargar productos:', err);
      }
    });
  }

  showForm = false;
  newProduct: Partial<Product> = {};
  selectedFile: File | null = null;

  openForm() {
    this.showForm = true;
    this.formError = '';
    this.actionError = '';
    this.newProduct = {};
    this.selectedFile = null;
  }

  closeForm() {
    this.showForm = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  saveProduct() {
    this.formError = '';
    this.productService.create(this.newProduct).subscribe({
      next: (created) => {
        if (this.selectedFile) {
          this.productService.uploadImage(created.id, this.selectedFile).subscribe({
            next: () => {
              this.closeForm();
              this.loadData();
            },
            error: (err) => {
              console.error('Error al subir la imagen:', err);
              this.actionError = err.error?.message || 'El producto se creó, pero no se pudo subir la imagen.';
              this.closeForm();
              this.loadData();
            }
          });
        } else {
          this.closeForm();
          this.loadData();
        }
      },
      error: (err) => {
        console.error('Error al crear producto:', err);
        this.formError = err.error?.message || 'No se pudo crear el producto. Verificá los datos ingresados.';
      }
    });
  }

  productToDelete: Product | null = null;
  deleteReason = '';

  openDeleteModal(product: Product) {
    this.productToDelete = product;
    this.deleteReason = '';
    this.formError = '';
  }

  closeDeleteModal() {
    this.productToDelete = null;
  }

  confirmDelete() {
    if (!this.productToDelete) return;

    this.productService.delete(this.productToDelete.id, this.deleteReason).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.loadData();
      },
      error: (err) => {
        console.error('Error al eliminar producto:', err);
        this.formError = err.error?.message || 'No se pudo eliminar el producto.';
      }
    });
  }

  productToEdit: Partial<Product> = {};
  editing = false;
  selectedEditFile: File | null = null;

  openEditForm(product: Product) {
    this.productToEdit = { ...product };
    this.selectedEditFile = null;
    this.actionError = '';
    this.editing = true;
  }

  closeEditForm() {
    this.editing = false;
  }

  onEditFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedEditFile = input.files?.[0] ?? null;
  }

  updateProduct() {
    if (!this.productToEdit.id) return;

    this.productService.update(this.productToEdit.id, this.productToEdit).subscribe({
      next: () => {
        if (this.selectedEditFile) {
          this.productService.uploadImage(this.productToEdit.id!, this.selectedEditFile).subscribe({
            next: () => {
              this.closeEditForm();
              this.loadData();
            },
            error: (err) => {
              console.error('Error al subir la imagen:', err);
              this.actionError = err.error?.message || 'El producto se actualizó, pero no se pudo subir la imagen.';
              this.closeEditForm();
              this.loadData();
            }
          });
        } else {
          this.closeEditForm();
          this.loadData();
        }
      },
      error: (err) => {
        console.error('Error al actualizar producto:', err);
      }
    });
  }

  getStockFor(productId: number): Stock | undefined {
    return this.stockMap.get(productId);
  }

  getStockStatus(stock: Stock | undefined): string {
    if (!stock) return 'unknown';
    if (stock.currentQuantity <= stock.minimumQuantity) return 'low';
    return 'ok';
  }

  stockToAdjust: Product | null = null;
  receivingGoods = false;
  adjustType = 'in';
  adjustQuantity = 0;
  adjustReason = '';
  minimumQuantity: number | null = 0;

  openAdjustModal(product: Product) {
    this.stockToAdjust = product;
    this.receivingGoods = false;
    this.adjustType = 'in';
    this.adjustQuantity = 0;
    this.adjustReason = '';
    this.minimumQuantity = this.getStockFor(product.id)?.minimumQuantity ?? 0;
    this.formError = '';
  }

  /** Shortcut for receiving goods: same adjust dialog, movement type preselected to "in". */
  openReceiveGoodsModal(product: Product) {
    this.openAdjustModal(product);
    this.receivingGoods = true;
    this.adjustType = 'in';
  }

  closeAdjustModal() {
    this.stockToAdjust = null;
  }

  confirmAdjust() {
    if (!this.stockToAdjust) return;

    this.stockService.adjustStock(this.stockToAdjust.id, this.adjustType, this.adjustQuantity, this.adjustReason).subscribe({
      next: () => {
        this.closeAdjustModal();
        this.loadData();
      },
      error: (err) => {
        console.error('Error al ajustar stock:', err);
        this.formError = err.error?.message || 'No se pudo ajustar el stock.';
      }
    });
  }

  /** Owner-only: sets the minimum stock that drives the low-stock indicator (RF-12). */
  saveMinimum() {
    if (!this.stockToAdjust) return;
    const minimum = this.minimumQuantity;
    if (minimum === null || !Number.isInteger(minimum) || minimum < 0) {
      this.formError = 'El stock mínimo debe ser un número entero mayor o igual a 0.';
      return;
    }

    this.formError = '';
    this.stockService.setMinimumQuantity(this.stockToAdjust.id, minimum).subscribe({
      next: () => {
        this.closeAdjustModal();
        this.loadData();
      },
      error: (err) => {
        console.error('Error al cambiar el stock mínimo:', err);
        this.formError = err.error?.message || 'No se pudo cambiar el stock mínimo.';
      }
    });
  }

  movementsProduct: Product | null = null;
  movements: StockMovement[] = [];

  /** Read-only stock movement history of a product, newest first (RF-13). */
  openMovementsModal(product: Product) {
    this.movementsProduct = product;
    this.movements = [];
    this.formError = '';
    this.stockService.getMovements(product.id).subscribe({
      next: (movements) => {
        this.movements = movements;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar los movimientos:', err);
        this.formError = err.error?.message || 'No se pudieron cargar los movimientos.';
        this.cdr.detectChanges();
      }
    });
  }

  closeMovementsModal() {
    this.movementsProduct = null;
  }

  priceHistoryProduct: Product | null = null;
  priceHistory: PriceChange[] = [];

  /** Read-only price history of a product, newest first (RF-06). */
  openPriceHistoryModal(product: Product) {
    this.priceHistoryProduct = product;
    this.priceHistory = [];
    this.formError = '';
    this.productService.getPriceHistory(product.id).subscribe({
      next: (history) => {
        this.priceHistory = history;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar el historial de precios:', err);
        this.formError = err.error?.message || 'No se pudo cargar el historial de precios.';
        this.cdr.detectChanges();
      }
    });
  }

  closePriceHistoryModal() {
    this.priceHistoryProduct = null;
  }

}
