import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from './api';

export interface User {
  id: number;
  name: string;
  username: string;
  role: string;
  active: boolean;
}

export interface Action {
  id: number;
  code: string;
  module: string;
  description: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private apiUrl = `${API_URL}/users`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<User[]> {
    return this.http.get<User[]>(this.apiUrl);
  }

  create(name: string, username: string, password: string): Observable<User> {
    return this.http.post<User>(this.apiUrl, { name, username, password });
  }

  toggleActive(id: number, active: boolean): Observable<User> {
    return this.http.put<User>(`${this.apiUrl}/${id}/status?active=${active}`, {});
  }

  delete(id: number, reason: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}?reason=${encodeURIComponent(reason)}`);
  }

  getPermissions(id: number): Observable<Action[]> {
    return this.http.get<Action[]>(`${this.apiUrl}/${id}/permissions`);
  }

  setPermissions(id: number, actionIds: number[]): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${id}/permissions`, actionIds);
  }

}
