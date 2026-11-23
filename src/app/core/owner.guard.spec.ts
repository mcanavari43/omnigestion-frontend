import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, provideRouter } from '@angular/router';
import { vi } from 'vitest';

import { Auth } from './auth';
import { ownerGuard } from './owner.guard';

describe('ownerGuard', () => {
  let auth: Auth;

  const runGuard = () => TestBed.runInInjectionContext(
    () => ownerGuard({} as ActivatedRouteSnapshot, {} as RouterStateSnapshot)
  );

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    auth = TestBed.inject(Auth);
  });

  it('allows the owner', () => {
    auth.currentUser = { id: 1, name: 'Ana', username: 'ana', role: 'owner', active: true };
    expect(runGuard()).toBe(true);
  });

  it('blocks a non-owner and sends them to the POS', () => {
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    auth.currentUser = { id: 2, name: 'Beto', username: 'beto', role: 'employee', active: true };

    expect(runGuard()).toBe(false);
    expect(navigate).toHaveBeenCalledWith(['/pos']);
  });
});
