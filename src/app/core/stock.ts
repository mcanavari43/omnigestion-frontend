import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface Stock {
  id: number;
  productId: number;
  productName: string;
  currentQuantity: number;
  minimumQuantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class StockService {

  private apiUrl = `${API_URL}/stock`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<Stock[]> {
    return this.http.get<Stock[]>(this.apiUrl);
  }

  adjustStock(productId: number, type: string, quantity: number, reason: string): Observable<Stock> {
    return this.http.post<Stock>(`${this.apiUrl}/${productId}/movements?type=${type}&quantity=${quantity}&reason=${encodeURIComponent(reason)}`, {});
  }

  setMinimumQuantity(productId: number, minimumQuantity: number): Observable<Stock> {
    return this.http.put<Stock>(`${this.apiUrl}/${productId}/minimum?minimumQuantity=${minimumQuantity}`, {});
  }

}
