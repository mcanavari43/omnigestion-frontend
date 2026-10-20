import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { Auth } from './auth';
import { API_URL } from './api';

const LOGIN_URL = `${API_URL}/users/login`;

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);
  const token = auth.getToken();

  // Only send the token to our own backend, never to third-party URLs.
  const request = token && req.url.startsWith(`${API_URL}/`)
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(request).pipe(
    catchError((err) => {
      // An expired or invalid session ends it; a failed login is handled by the login screen.
      if (err instanceof HttpErrorResponse && err.status === 401 && req.url !== LOGIN_URL) {
        auth.logout();
        router.navigate(['/']);
      }
      return throwError(() => err);
    })
  );
};
