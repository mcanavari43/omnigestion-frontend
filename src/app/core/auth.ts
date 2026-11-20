import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { API_URL } from './api';

/** Browser storage key of the sale in progress; cleared whenever the session changes. */
export const POS_CART_KEY = 'pos_cart';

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
        // A new session starts with an empty cart, never with what a previous user left behind.
        localStorage.removeItem(POS_CART_KEY);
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
    localStorage.removeItem(POS_CART_KEY);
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
