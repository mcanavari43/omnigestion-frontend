import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService, Expense, EXPENSE_CATEGORIES } from '../core/expense';

@Component({
  selector: 'app-expenses',
  imports: [CommonModule, FormsModule],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class Expenses implements OnInit {

  expenses: Expense[] = [];
  readonly categories = EXPENSE_CATEGORIES;

  filterCategory = '';
  filterFromDate = '';
  filterToDate = '';

  // Totals per category for the selected period (RF-27); the category filter does not apply here.
  summary: { category: string; total: number }[] = [];

  showForm = false;
  newExpense: Partial<Expense> = {};
  selectedFile: File | null = null;
  // Set when the expense was created but its receipt upload failed, so a retry does not create it again.
  savedExpenseId: number | null = null;

  expenseToDelete: Expense | null = null;
  deleteReason = '';
  formError = '';

  constructor(
    private expenseService: ExpenseService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.loadExpenses();
  }

  loadExpenses() {
    this.loadSummary();
    this.expenseService.getAll(this.filterCategory, this.filterFromDate, this.filterToDate).subscribe({
      next: (data) => {
        this.expenses = data;
        this.cdr.detectChanges();
      }
    });
  }

  loadSummary() {
    this.expenseService.getSummary(this.filterFromDate, this.filterToDate).subscribe({
      next: (totals) => {
        this.summary = Object.entries(totals).map(([category, total]) => ({ category, total }));
        this.cdr.detectChanges();
      }
    });
  }

  get summaryTotal(): number {
    return this.summary.reduce((sum, row) => sum + row.total, 0);
  }

  clearFilters() {
    this.filterCategory = '';
    this.filterFromDate = '';
    this.filterToDate = '';
    this.loadExpenses();
  }

  openForm() {
    this.showForm = true;
    this.newExpense = {};
    this.selectedFile = null;
    this.savedExpenseId = null;
    this.formError = '';
  }

  closeForm() {
    this.showForm = false;
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  saveExpense() {
    this.formError = '';
    // The expense already exists and only its receipt failed: retry the upload only.
    if (this.savedExpenseId) {
      if (this.selectedFile) {
        this.uploadReceipt(this.savedExpenseId, this.selectedFile);
      } else {
        this.closeForm();
      }
      return;
    }

    this.expenseService.create(this.newExpense).subscribe({
      next: (created) => {
        if (this.selectedFile) {
          this.uploadReceipt(created.id, this.selectedFile);
        } else {
          this.closeForm();
          this.loadExpenses();
        }
      },
      error: (err) => {
        console.error('Error al crear gasto:', err);
        this.formError = err.error?.message || 'No se pudo registrar el gasto.';
      }
    });
  }

  private uploadReceipt(expenseId: number, file: File) {
    this.expenseService.uploadReceipt(expenseId, file).subscribe({
      next: () => {
        this.closeForm();
        this.loadExpenses();
      },
      error: (err) => {
        console.error('Error al subir el comprobante:', err);
        this.savedExpenseId = expenseId;
        this.formError = err.error?.message || 'No se pudo subir el comprobante.';
        this.cdr.detectChanges();
        this.loadExpenses();
      }
    });
  }

  openDeleteModal(expense: Expense) {
    this.expenseToDelete = expense;
    this.deleteReason = '';
    this.formError = '';
  }

  closeDeleteModal() {
    this.expenseToDelete = null;
  }

  confirmDelete() {
    if (!this.expenseToDelete) return;

    this.expenseService.delete(this.expenseToDelete.id, this.deleteReason).subscribe({
      next: () => {
        this.closeDeleteModal();
        this.loadExpenses();
      },
      error: (err) => {
        console.error('Error al eliminar gasto:', err);
        this.formError = err.error?.message || 'No se pudo eliminar el gasto.';
      }
    });
  }

}
