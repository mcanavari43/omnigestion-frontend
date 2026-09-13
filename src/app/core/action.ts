import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Action } from './user';

@Injectable({
  providedIn: 'root'
})
export class ActionService {

  private apiUrl = 'http://localhost:8080/api/actions';

  constructor(private http: HttpClient) { }

  getAll(): Observable<Action[]> {
    return this.http.get<Action[]>(this.apiUrl);
  }

}
