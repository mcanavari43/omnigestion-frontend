import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface BusinessConfig {
  id: number;
  businessName: string;
  address: string;
  phone: string;
}

@Injectable({
  providedIn: 'root'
})
export class BusinessConfigService {

  private apiUrl = `${API_URL}/business-config`;

  constructor(private http: HttpClient) { }

  getConfig(): Observable<BusinessConfig> {
    return this.http.get<BusinessConfig>(this.apiUrl);
  }

  updateConfig(config: Partial<BusinessConfig>): Observable<BusinessConfig> {
    return this.http.put<BusinessConfig>(this.apiUrl, config);
  }

}
