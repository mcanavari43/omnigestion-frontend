import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface Product {
  id: number;
  externalCode: string;
  name: string;
  description: string;
  salePrice: number;
  costPrice: number;
  image: string;
  active: boolean;
}

export interface PriceChange {
  type: 'sale_price' | 'cost_price';
  previousValue: number;
  newValue: number;
  date: string;
}

@Injectable({
  providedIn: 'root'
})
export class ProductService {

  private apiUrl = `${API_URL}/products`;

  constructor(private http: HttpClient) { }

  getAll(search?: string): Observable<Product[]> {
    const url = search ? `${this.apiUrl}?search=${encodeURIComponent(search)}` : this.apiUrl;
    return this.http.get<Product[]>(url);
  }

  create(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(this.apiUrl, product);
  }

  update(id: number, product: Partial<Product>): Observable<Product> {
    return this.http.put<Product>(`${this.apiUrl}/${id}`, product);
  }

  uploadImage(id: number, file: File): Observable<Product> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Product>(`${this.apiUrl}/${id}/image`, formData);
  }

  /** Cost price entries are only returned to users with product.edit. */
  getPriceHistory(id: number): Observable<PriceChange[]> {
    return this.http.get<PriceChange[]>(`${this.apiUrl}/${id}/price-history`);
  }

  delete(id: number, reason: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}?reason=${encodeURIComponent(reason)}`);
  }

}
