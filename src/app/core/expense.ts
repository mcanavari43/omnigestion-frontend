import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Auth } from './auth';
import { API_URL } from './api';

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

  constructor(private http: HttpClient, private auth: Auth) { }

  private getHeaders(): HttpHeaders {
    const userId = this.auth.currentUser?.id ?? 0;
    return new HttpHeaders().set('X-User-Id', userId.toString());
  }

  getAll(category?: string, fromDate?: string, toDate?: string): Observable<Expense[]> {
    let params = '';
    if (category) params += `category=${encodeURIComponent(category)}&`;
    if (fromDate) params += `fromDate=${fromDate}&`;
    if (toDate) params += `toDate=${toDate}&`;
    return this.http.get<Expense[]>(`${this.apiUrl}?${params}`, { headers: this.getHeaders() });
  }

  create(expense: Partial<Expense>): Observable<Expense> {
    return this.http.post<Expense>(this.apiUrl, expense, { headers: this.getHeaders() });
  }

  update(id: number, expense: Partial<Expense>): Observable<Expense> {
    return this.http.put<Expense>(`${this.apiUrl}/${id}`, expense, { headers: this.getHeaders() });
  }

  delete(id: number, reason: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}?reason=${encodeURIComponent(reason)}`, { headers: this.getHeaders() });
  }

  getSummary(): Observable<{ [category: string]: number }> {
    return this.http.get<{ [category: string]: number }>(`${this.apiUrl}/summary`, { headers: this.getHeaders() });
  }

  suggestCategories(query: string): Observable<string[]> {
    return this.http.get<string[]>(`${this.apiUrl}/categories/suggest?q=${encodeURIComponent(query)}`, { headers: this.getHeaders() });
  }

}
