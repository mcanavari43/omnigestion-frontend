import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface SaleItem {
  productId: number;
  productName?: string;
  quantity: number;
  unitPrice?: number;
  customerName?: string;
  customerPhone?: string;
  estimatedArrivalDate?: string;
  splitSale?: boolean;
}

export interface Sale {
  id: number;
  total: number;
  status: string;
  date?: string;
  paymentMethod?: string;
  items: SaleItem[];
}

export interface PendingOrder {
  id: number;
  productId: number;
  productName: string;
  quantity: number;
  customerName: string;
  customerPhone: string;
  estimatedArrivalDate: string;
  status: string;
}

@Injectable({
  providedIn: 'root'
})
export class SaleService {

  private apiUrl = `${API_URL}/sales`;

  constructor(private http: HttpClient) { }

  createSale(items: SaleItem[], paymentMethod: string = "cash"): Observable<Sale> {
    return this.http.post<Sale>(this.apiUrl, { items, paymentMethod });
  }

  getAllSales(): Observable<Sale[]> {
    return this.http.get<Sale[]>(this.apiUrl);
  }

  getSaleById(id: number): Observable<Sale> {
    return this.http.get<Sale>(`${this.apiUrl}/${id}`);
  }

  getPendingOrders(): Observable<PendingOrder[]> {
    return this.http.get<PendingOrder[]>(`${this.apiUrl}/pending-orders`);
  }

  markAsDelivered(id: number, paymentMethod: string = 'cash'): Observable<Sale> {
    return this.http.post<Sale>(`${this.apiUrl}/pending-orders/${id}/deliver?paymentMethod=${paymentMethod}`, {});
  }

  cancelPendingOrder(id: number): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/pending-orders/${id}/cancel`, {});
  }

}
