import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

/** Predefined expense categories (RF-24). */
export const EXPENSE_CATEGORIES = ['nafta', 'insumos', 'almuerzo', 'servicios', 'otros'];

export interface Expense {
  id: number;
  receiptImage: string;
  amount: number;
  date: string;
  category: string;
}

@Injectable({
  providedIn: 'root'
})
export class ExpenseService {

  private apiUrl = `${API_URL}/expenses`;

  constructor(private http: HttpClient) { }

  getAll(category?: string, fromDate?: string, toDate?: string): Observable<Expense[]> {
    let params = '';
    if (category) params += `category=${encodeURIComponent(category)}&`;
    if (fromDate) params += `fromDate=${encodeURIComponent(fromDate)}&`;
    if (toDate) params += `toDate=${encodeURIComponent(toDate)}&`;
    return this.http.get<Expense[]>(`${this.apiUrl}?${params}`);
  }

  create(expense: Partial<Expense>): Observable<Expense> {
    return this.http.post<Expense>(this.apiUrl, expense);
  }

  update(id: number, expense: Partial<Expense>): Observable<Expense> {
    return this.http.put<Expense>(`${this.apiUrl}/${id}`, expense);
  }

  uploadReceipt(id: number, file: File): Observable<Expense> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Expense>(`${this.apiUrl}/${id}/receipt`, formData);
  }

  delete(id: number, reason: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}?reason=${encodeURIComponent(reason)}`);
  }

  getSummary(fromDate?: string, toDate?: string): Observable<{ [category: string]: number }> {
    let params = '';
    if (fromDate) params += `fromDate=${encodeURIComponent(fromDate)}&`;
    if (toDate) params += `toDate=${encodeURIComponent(toDate)}&`;
    return this.http.get<{ [category: string]: number }>(`${this.apiUrl}/summary?${params}`);
  }

  suggestCategories(query: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categories/suggest?q=${encodeURIComponent(query)}`);
  }

}
