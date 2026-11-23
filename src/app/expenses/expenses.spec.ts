import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Expenses } from './expenses';
import { ExpenseService } from '../core/expense';
import { of, throwError } from 'rxjs';

describe('Expenses', () => {
  let component: Expenses;
  let fixture: ComponentFixture<Expenses>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Expenses],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Expenses);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('loads the expenses with the selected category and date range', () => {
    const getAll = vi.spyOn(TestBed.inject(ExpenseService), 'getAll').mockReturnValue(of([]));
    component.filterCategory = 'nafta';
    component.filterFromDate = '2026-09-01';
    component.filterToDate = '2026-09-30';

    component.loadExpenses();

    expect(getAll).toHaveBeenCalledWith('nafta', '2026-09-01', '2026-09-30');
  });

  it('shows the totals per category for the selected period', () => {
    const service = TestBed.inject(ExpenseService);
    const getSummary = vi.spyOn(service, 'getSummary').mockReturnValue(of({ almuerzo: 1500, nafta: 8000 }));
    vi.spyOn(service, 'getAll').mockReturnValue(of([]));
    component.filterFromDate = '2026-09-01';
    component.filterToDate = '2026-09-30';

    component.loadExpenses();

    expect(getSummary).toHaveBeenCalledWith('2026-09-01', '2026-09-30');
    expect(component.summary).toEqual([{ category: 'almuerzo', total: 1500 }, { category: 'nafta', total: 8000 }]);
    expect(component.summaryTotal).toBe(9500);
  });

  it('retries only the receipt upload when it failed after creating the expense', () => {
    const service = TestBed.inject(ExpenseService);
    const create = vi.spyOn(service, 'create').mockReturnValue(of({ id: 7 } as any));
    const upload = vi.spyOn(service, 'uploadReceipt')
      .mockReturnValueOnce(throwError(() => ({ error: { message: 'Formato de imagen no permitido' } })))
      .mockReturnValueOnce(of({ id: 7 } as any));
    vi.spyOn(service, 'getAll').mockReturnValue(of([]));
    component.openForm();
    component.selectedFile = new File(['x'], 'ticket.gif', { type: 'image/gif' });

    component.saveExpense();
    expect(component.formError).toBe('Formato de imagen no permitido');
    expect(component.showForm).toBe(true);

    component.selectedFile = new File(['x'], 'ticket.jpg', { type: 'image/jpeg' });
    component.saveExpense();

    expect(create).toHaveBeenCalledTimes(1);
    expect(upload).toHaveBeenCalledTimes(2);
    expect(upload).toHaveBeenLastCalledWith(7, component.selectedFile);
    expect(component.showForm).toBe(false);
  });
});
