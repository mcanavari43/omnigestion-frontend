import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';
import { PaymentMethodCode } from './payment-method';

/** Message the backend returns when someone tries to sell without an open register. */
export const CASH_CLOSED_MESSAGE = 'Abrí la caja antes de vender';

/** Payment methods in the order the register totals are shown. */
export const CASH_PAYMENT_METHODS: PaymentMethodCode[] = ['cash', 'debit', 'credit', 'transfer', 'mercadopago'];

export interface CashSession {
  id: number;
  userId: number;
  userName: string;
  status: 'open' | 'closed';
  openedAt: string;
  closedAt: string | null;
  openingAmount: number;
  /** Running totals while open, frozen totals once closed; keyed by payment method code. */
  totals: Record<PaymentMethodCode, number>;
  salesCount: number;
  expectedCash: number;
  countedCash: number | null;
  difference: number | null;
  notes: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class CashService {

  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${API_URL}/cash`;

  /** The user's open register, or null when it is closed (backend answers 204). */
  getCurrent(): Observable<CashSession | null> {
    return this.http.get<CashSession | null>(`${this.apiUrl}/current`);
  }

  open(openingAmount: number): Observable<CashSession> {
    return this.http.post<CashSession>(`${this.apiUrl}/open`, { openingAmount });
  }

  close(countedCash: number, notes: string): Observable<CashSession> {
    return this.http.post<CashSession>(`${this.apiUrl}/close`, { countedCash, notes });
  }

  /** Owner only: every register session, most recent first. Dates are yyyy-MM-dd. */
  getSessions(fromDate?: string, toDate?: string): Observable<CashSession[]> {
    let params = new HttpParams();
    if (fromDate) params = params.set('fromDate', fromDate);
    if (toDate) params = params.set('toDate', toDate);
    return this.http.get<CashSession[]>(`${this.apiUrl}/sessions`, { params });
  }
}

/** "HH:MM" for a backend LocalDateTime string. */
export function formatCashTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** "DD/MM/YYYY HH:MM" for a backend LocalDateTime string. */
export function formatCashDateTime(value: string | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}/${date.getFullYear()} ${formatCashTime(value)}`;
}

/** "$1.234,50" style amount; negative values keep their sign in front. */
export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  const amount = Math.abs(value).toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${value < 0 ? '-' : ''}$${amount}`;
}
