import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from './api';

export interface User {
  id: number;
  name: string;
  username: string;
  role: string;
  active: boolean;
  token?: string;
  permissions?: string[];
}

@Injectable({
  providedIn: 'root'
})
export class Auth {

  private apiUrl = `${API_URL}/users`;
  currentUser: User | null = null;

  constructor(private http: HttpClient) { }

  login(username: string, password: string): Observable<User> {
    return this.http.post<User>(`${this.apiUrl}/login`, { username, password }).pipe(
      tap(user => {
        this.currentUser = user;
        localStorage.setItem('currentUser', JSON.stringify(user));
      })
    );
  }

  loadUserFromStorage() {
    const stored = localStorage.getItem('currentUser');
    if (stored) {
      this.currentUser = JSON.parse(stored);
    }
  }

  logout() {
    this.currentUser = null;
    localStorage.removeItem('currentUser');
  }

  isOwner(): boolean {
    return this.currentUser?.role === 'owner';
  }

  getToken(): string {
    return this.currentUser?.token ?? '';
  }

  hasPermission(actionCode: string): boolean {
    if (this.isOwner()) return true;
    return this.currentUser?.permissions?.includes(actionCode) ?? false;
  }

}
