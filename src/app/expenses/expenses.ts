import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService, Expense } from '../core/expense';

@Component({
  selector: 'app-expenses',
  imports: [CommonModule, FormsModule],
  templateUrl: './expenses.html',
  styleUrl: './expenses.scss'
})
export class Expenses implements OnInit {

  expenses: Expense[] = [];

  showForm = false;
  newExpense: Partial<Expense> = {};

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
    this.expenseService.getAll().subscribe({
      next: (data) => {
        this.expenses = data;
        this.cdr.detectChanges();
      }
    });
  }

  openForm() {
    this.showForm = true;
    this.newExpense = {};
  }

  closeForm() {
    this.showForm = false;
  }

  saveExpense() {
    this.formError = '';
    this.expenseService.create(this.newExpense).subscribe({
      next: () => {
        this.closeForm();
        this.loadExpenses();
      },
      error: (err) => {
        console.error('Error al crear gasto:', err);
        this.formError = err.error?.message || 'No se pudo registrar el gasto.';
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
