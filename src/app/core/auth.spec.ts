import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { Auth, POS_CART_KEY } from './auth';

describe('Auth', () => {
  let service: Auth;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
    localStorage.clear();
  });

  afterEach(() => localStorage.clear());

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('clears the cart left in the browser on logout', () => {
    localStorage.setItem(POS_CART_KEY, '[{"quantity":5}]');

    service.logout();

    expect(localStorage.getItem(POS_CART_KEY)).toBeNull();
  });

  it('starts a new session with an empty cart', () => {
    localStorage.setItem(POS_CART_KEY, '[{"quantity":5}]');

    service.login('ana', 'secret').subscribe();
    http.expectOne(() => true).flush({ id: 1, name: 'Ana', username: 'ana', role: 'employee', active: true });

    expect(localStorage.getItem(POS_CART_KEY)).toBeNull();
    expect(service.currentUser?.username).toBe('ana');
  });
});
