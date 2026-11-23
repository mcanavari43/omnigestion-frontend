import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { BusinessConfigPage } from './business-config';
import { API_URL } from '../core/api';

describe('BusinessConfigPage', () => {
  let fixture: ComponentFixture<BusinessConfigPage>;
  let httpMock: HttpTestingController;
  const url = `${API_URL}/business-config`;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BusinessConfigPage],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(BusinessConfigPage);
    fixture.detectChanges();
    httpMock.expectOne({ method: 'GET', url })
      .flush({ id: 1, businessName: 'Almacén Don Pepe', address: 'Calle 1', phone: '123' });
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => httpMock.verify());

  const el = () => fixture.nativeElement as HTMLElement;
  const input = (name: string) => el().querySelector(`input[name="${name}"]`) as HTMLInputElement;

  function type(name: string, value: string) {
    input(name).value = value;
    input(name).dispatchEvent(new Event('input'));
  }

  function submit() {
    el().querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  }

  it('loads and shows the current business data', () => {
    expect(input('businessName').value).toBe('Almacén Don Pepe');
    expect(input('address').value).toBe('Calle 1');
    expect(input('phone').value).toBe('123');
  });

  it('saves the edited values and shows a success message', () => {
    type('businessName', 'Kiosco Nuevo');
    type('phone', '456');
    submit();

    expect((el().querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(true);
    const req = httpMock.expectOne({ method: 'PUT', url });
    expect(req.request.body).toEqual({ businessName: 'Kiosco Nuevo', address: 'Calle 1', phone: '456' });
    req.flush({ id: 1, businessName: 'Kiosco Nuevo', address: 'Calle 1', phone: '456' });
    fixture.detectChanges();

    expect(el().querySelector('.success')?.textContent).toContain('Datos guardados.');
    expect((el().querySelector('button[type="submit"]') as HTMLButtonElement).disabled).toBe(false);
  });

  it('shows the backend message when saving fails', () => {
    submit();
    httpMock.expectOne({ method: 'PUT', url })
      .flush({ message: 'Solo el Dueño puede modificar los datos del negocio' }, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    expect(el().querySelector('.error')?.textContent).toContain('Solo el Dueño puede modificar los datos del negocio');
    expect(el().querySelector('.success')).toBeNull();
  });

  it('does not send the form without a business name', () => {
    type('businessName', '   ');
    submit();

    httpMock.expectNone({ method: 'PUT', url });
    expect(el().querySelector('.error')?.textContent).toContain('Ingresá el nombre del negocio.');
  });
});
