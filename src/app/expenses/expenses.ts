import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, catchError, map, of, switchMap, timer } from 'rxjs';
import { ExpenseService, Expense, EXPENSE_CATEGORIES } from '../core/expense';

/** Sentinel value of the "Otra…" option that lets the user type a custom category (RF-25). */
export const CUSTOM_CATEGORY_OPTION = '__custom__';
const SUGGEST_MIN_CHARS = 2;
const SUGGEST_DEBOUNCE_MS = 300;
/** Max length accepted for a custom category name. */
export const CUSTOM_CATEGORY_MAX_LENGTH = 50;

const normalizeCategory = (value: string | undefined | null) => (value ?? '').trim().toLowerCase();

@Component({
  selector: 'app-expenses',
  imports: [CommonModule, FormsModule],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class Expenses implements OnInit {

  expenses: Expense[] = [];
  readonly customCategoryOption = CUSTOM_CATEGORY_OPTION;
  readonly customCategoryMaxLength = CUSTOM_CATEGORY_MAX_LENGTH;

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

  // Free-text category typed when "Otra…" is selected, and the similar existing ones suggested by the backend.
  customCategory = '';
  categorySuggestions: string[] = [];
  private customCategoryInput = new Subject<string>();
  private destroyRef = inject(DestroyRef);

  constructor(
    private expenseService: ExpenseService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    // Each new query cancels the pending debounce/request of the previous one; short queries clear the list.
    this.customCategoryInput.pipe(
      switchMap(query => query.length < SUGGEST_MIN_CHARS
        ? of([])
        : timer(SUGGEST_DEBOUNCE_MS).pipe(
          switchMap(() => this.expenseService.suggestCategories(query)),
          catchError(() => of([]))
        )),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(suggestions => {
      this.categorySuggestions = suggestions;
      this.cdr.detectChanges();
    });
    this.loadExpenses();
  }

  /** Predefined categories plus the custom ones present in the loaded data, deduplicated and sorted. */
  get categories(): string[] {
    const all = [
      ...EXPENSE_CATEGORIES,
      ...this.summary.map(row => row.category),
      ...this.expenses.map(expense => expense.category),
      this.filterCategory
    ].map(normalizeCategory).filter(category => category.length > 0);
    return [...new Set(all)].sort((a, b) => a.localeCompare(b));
  }

  onCustomCategoryChange(value: string) {
    this.customCategoryInput.next(value.trim());
  }

  /** Clears the custom category and discards any pending suggestion request. */
  private resetCustomCategory() {
    this.customCategory = '';
    this.categorySuggestions = [];
    this.customCategoryInput.next('');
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
    this.resetCustomCategory();
  }

  closeForm() {
    this.showForm = false;
    this.resetCustomCategory();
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

    let category = this.newExpense.category;
    if (category === CUSTOM_CATEGORY_OPTION) {
      category = normalizeCategory(this.customCategory);
      if (!category || category === CUSTOM_CATEGORY_OPTION) {
        this.formError = 'Ingresá el nombre de la nueva categoría.';
        return;
      }
      if (category.length > CUSTOM_CATEGORY_MAX_LENGTH) {
        this.formError = `La categoría puede tener hasta ${CUSTOM_CATEGORY_MAX_LENGTH} caracteres.`;
        return;
      }
    }

    this.expenseService.create({ ...this.newExpense, category }).subscribe({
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
