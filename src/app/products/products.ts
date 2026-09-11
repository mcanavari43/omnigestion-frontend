import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService, Product } from '../core/product';
import { StockService, Stock } from '../core/stock';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-products',
  imports: [CommonModule, FormsModule],
  templateUrl: './products.html',
  styleUrl: './products.scss'
})
export class Products implements OnInit {

  products: Product[] = [];
  stockMap: Map<number, Stock> = new Map();

  constructor(
    private productService: ProductService,
    private stockService: StockService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadData();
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

  openForm() {
    this.showForm = true;
    this.newProduct = {};
  }

  closeForm() {
    this.showForm = false;
  }

  saveProduct() {
    this.productService.create(this.newProduct).subscribe({
      next: () => {
        this.closeForm();
        this.loadData();
      },
      error: (err) => {
        console.error('Error al crear producto:', err);
      }
    });
  }

  productToDelete: Product | null = null;
  deleteReason = '';

  openDeleteModal(product: Product) {
    this.productToDelete = product;
    this.deleteReason = '';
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
      }
    });
  }

  productToEdit: Partial<Product> = {};
  editing = false;

  openEditForm(product: Product) {
    this.productToEdit = { ...product };
    this.editing = true;
  }

  closeEditForm() {
    this.editing = false;
  }

  updateProduct() {
    if (!this.productToEdit.id) return;

    this.productService.update(this.productToEdit.id, this.productToEdit).subscribe({
      next: () => {
        this.closeEditForm();
        this.loadData();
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

}
