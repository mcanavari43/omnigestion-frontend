import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';

import { Auth } from './auth';
import { authGuard } from './auth.guard';

describe('authGuard', () => {
  let auth: Auth;

  const runGuard = () => TestBed.runInInjectionContext(
    () => authGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(Auth);
  });

  it('allows navigation when logged in', () => {
    auth.currentUser = { id: 1, name: 'Ana', username: 'ana', role: 'employee', active: true };
    expect(runGuard()).toBe(true);
  });

  it('redirects to the login route when not logged in', () => {
    auth.currentUser = null;
    const result = runGuard() as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(result)).toBe('/');
  });
});
