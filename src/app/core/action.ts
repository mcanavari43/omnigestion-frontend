import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Action } from './user';
import { API_URL } from './api';

@Injectable({
  providedIn: 'root'
})
export class ActionService {

  private apiUrl = `${API_URL}/actions`;

  constructor(private http: HttpClient) { }

  getAll(): Observable<Action[]> {
    return this.http.get<Action[]>(this.apiUrl);
  }

}
