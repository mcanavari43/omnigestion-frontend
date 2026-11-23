import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Navbar } from './navbar';
import { Auth } from '../core/auth';

describe('Navbar', () => {
  let component: Navbar;
  let fixture: ComponentFixture<Navbar>;
  let auth: Auth;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Navbar],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    auth = TestBed.inject(Auth);
    fixture = TestBed.createComponent(Navbar);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // The navbar only renders once someone is logged in, so set the user before creating it.
  function loginAs(permissions: string[], role = 'employee') {
    fixture.destroy(); // drop the navbar rendered before login
    auth.currentUser = { id: 1, name: 'Ana', username: 'ana', role, active: true, permissions };
    fixture = TestBed.createComponent(Navbar);
    fixture.detectChanges();
  }

  function labels(): (string | null)[] {
    return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('.nav-links a .label'))
      .map(label => label.textContent);
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('shows the Caja tab to a user who sells', () => {
    loginAs(['sale.create']);
    const link = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a'))
      .find(a => a.querySelector('.label')?.textContent === 'Caja');

    expect(link?.getAttribute('href')).toBe('/cash');
  });

  it('shows the Caja tab to a user who only delivers pending orders', () => {
    loginAs(['pending_order.manage']);

    expect(labels()).toContain('Caja');
  });

  it('hides the Caja tab from a user who cannot charge money', () => {
    loginAs(['product.view']);

    expect(labels()).not.toContain('Caja');
  });

  it('shows every section as a labelled tab, starting with Facturación', () => {
    loginAs(['sale.create']);

    expect(labels()).toEqual(['Facturación', 'Productos y stock', 'Pedidos pendientes', 'Caja', 'Ventas del día']);
  });

  it('shows the Datos del negocio tab to the owner', () => {
    loginAs([], 'owner');
    const link = Array.from((fixture.nativeElement as HTMLElement).querySelectorAll('a'))
      .find(a => a.querySelector('.label')?.textContent === 'Datos del negocio');

    expect(link?.getAttribute('href')).toBe('/business-config');
  });

  it('hides the Datos del negocio tab from a non-owner', () => {
    loginAs(['sale.create', 'product.view']);

    expect(labels()).not.toContain('Datos del negocio');
  });
});
