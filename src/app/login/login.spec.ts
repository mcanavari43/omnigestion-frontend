import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { Login } from './login';
import { Auth } from '../core/auth';

describe('Login', () => {
  let component: Login;
  let fixture: ComponentFixture<Login>;
  let auth: { login: ReturnType<typeof vi.fn>; isOwner: ReturnType<typeof vi.fn> };
  let router: { navigate: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    auth = { login: vi.fn(() => of({})), isOwner: vi.fn() };
    router = { navigate: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        { provide: Auth, useValue: auth },
        { provide: Router, useValue: router },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Login);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('sends the owner to products after login', () => {
    auth.isOwner.mockReturnValue(true);

    component.onLogin();

    expect(router.navigate).toHaveBeenCalledWith(['/products']);
  });

  it('logs in when the form is submitted, as pressing Enter does', async () => {
    auth.isOwner.mockReturnValue(false);
    await fixture.whenStable();
    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');

    form.dispatchEvent(new Event('submit'));

    expect(auth.login).toHaveBeenCalled();
  });

  it('sends an employee to billing after login', () => {
    auth.isOwner.mockReturnValue(false);

    component.onLogin();

    expect(router.navigate).toHaveBeenCalledWith(['/pos']);
  });
});
