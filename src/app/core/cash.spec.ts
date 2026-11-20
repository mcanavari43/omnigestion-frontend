import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';

import { CashService, formatMoney } from './cash';

describe('CashService', () => {
  let service: CashService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CashService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('returns null when the backend answers 204 for the current register', () => {
    let result: unknown = 'unset';
    service.getCurrent().subscribe(session => (result = session));

    httpMock.expectOne('/api/cash/current').flush(null, { status: 204, statusText: 'No Content' });

    expect(result).toBeNull();
  });

  it('posts the opening amount and the closing count', () => {
    service.open(500).subscribe();
    service.close(480, 'faltó cambio').subscribe();

    const open = httpMock.expectOne('/api/cash/open');
    expect(open.request.method).toBe('POST');
    expect(open.request.body).toEqual({ openingAmount: 500 });
    open.flush({});

    const close = httpMock.expectOne('/api/cash/close');
    expect(close.request.method).toBe('POST');
    expect(close.request.body).toEqual({ countedCash: 480, notes: 'faltó cambio' });
    close.flush({});
  });

  it('sends the date filter only when present', () => {
    service.getSessions('2026-11-01').subscribe();

    const req = httpMock.expectOne(r => r.url === '/api/cash/sessions');
    expect(req.request.params.get('fromDate')).toBe('2026-11-01');
    expect(req.request.params.has('toDate')).toBe(false);
    req.flush([]);
  });

  it('formats money with the sign in front', () => {
    expect(formatMoney(-50.3)).toBe('-$50,30');
    expect(formatMoney(1500.5)).toBe('$1.500,50');
    expect(formatMoney(null)).toBe('—');
  });
});
