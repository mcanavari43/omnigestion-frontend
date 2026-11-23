import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { Expenses, CUSTOM_CATEGORY_OPTION } from './expenses';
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

  it('saves a custom category typed after choosing "Otra…", trimmed and lowercased', () => {
    const service = TestBed.inject(ExpenseService);
    const create = vi.spyOn(service, 'create').mockReturnValue(of({ id: 9 } as any));
    vi.spyOn(service, 'getAll').mockReturnValue(of([]));
    component.openForm();
    component.newExpense = { amount: 500, date: '2026-09-10', category: CUSTOM_CATEGORY_OPTION };
    component.customCategory = '  Peajes ';

    component.saveExpense();

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ category: 'peajes', amount: 500 }));
    expect(component.showForm).toBe(false);
  });

  it('reuses the existing category when the custom text only differs in case or spaces', () => {
    const service = TestBed.inject(ExpenseService);
    const create = vi.spyOn(service, 'create').mockReturnValue(of({ id: 10 } as any));
    vi.spyOn(service, 'getSummary').mockReturnValue(of({ nafta: 8000 }));
    vi.spyOn(service, 'getAll').mockReturnValue(of([{ id: 1, category: 'nafta', amount: 8000, date: '2026-09-01', receiptImage: '' }]));
    component.loadExpenses();
    component.openForm();
    component.newExpense = { amount: 100, date: '2026-09-10', category: CUSTOM_CATEGORY_OPTION };
    component.customCategory = 'Nafta ';

    component.saveExpense();

    expect(create).toHaveBeenCalledWith(expect.objectContaining({ category: 'nafta' }));
    expect(component.categories.filter(category => category === 'nafta')).toHaveLength(1);
  });

  it('rejects the internal "Otra…" option value typed as a custom category', () => {
    const create = vi.spyOn(TestBed.inject(ExpenseService), 'create');
    component.openForm();
    component.newExpense = { amount: 500, date: '2026-09-10', category: CUSTOM_CATEGORY_OPTION };
    component.customCategory = CUSTOM_CATEGORY_OPTION;

    component.saveExpense();

    expect(create).not.toHaveBeenCalled();
    expect(component.formError).toBe('Ingresá el nombre de la nueva categoría.');
  });

  it('does not save when "Otra…" is chosen without typing a category', () => {
    const create = vi.spyOn(TestBed.inject(ExpenseService), 'create');
    component.openForm();
    component.newExpense = { amount: 500, date: '2026-09-10', category: CUSTOM_CATEGORY_OPTION };
    component.customCategory = '   ';

    component.saveExpense();

    expect(create).not.toHaveBeenCalled();
    expect(component.formError).toBe('Ingresá el nombre de la nueva categoría.');
    expect(component.showForm).toBe(true);
  });

  it('lists custom categories found in the loaded data next to the predefined ones', () => {
    const service = TestBed.inject(ExpenseService);
    vi.spyOn(service, 'getSummary').mockReturnValue(of({ peajes: 1200, nafta: 8000 }));
    vi.spyOn(service, 'getAll').mockReturnValue(of([{ id: 1, category: 'Limpieza', amount: 300, date: '2026-09-02', receiptImage: '' }]));

    component.loadExpenses();

    expect(component.categories).toEqual(['almuerzo', 'insumos', 'limpieza', 'nafta', 'otros', 'peajes', 'servicios']);
  });

  it('suggests similar existing categories while typing a custom one', async () => {
    vi.useFakeTimers();
    try {
      const suggest = vi.spyOn(TestBed.inject(ExpenseService), 'suggestCategories').mockReturnValue(of(['nafta']));

      component.onCustomCategoryChange('n');
      vi.advanceTimersByTime(300);
      expect(suggest).not.toHaveBeenCalled();

      component.onCustomCategoryChange('naf');
      vi.advanceTimersByTime(300);

      expect(suggest).toHaveBeenCalledWith('naf');
      expect(component.categorySuggestions).toEqual(['nafta']);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('category suggestions', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('clears the suggestions when the query gets shorter than 2 characters', () => {
      vi.spyOn(TestBed.inject(ExpenseService), 'suggestCategories').mockReturnValue(of(['nafta']));
      component.onCustomCategoryChange('naf');
      vi.advanceTimersByTime(300);
      expect(component.categorySuggestions).toEqual(['nafta']);

      component.onCustomCategoryChange('n');

      expect(component.categorySuggestions).toEqual([]);
    });

    it('shows no suggestions when the request fails and keeps suggesting for the next query', () => {
      vi.spyOn(TestBed.inject(ExpenseService), 'suggestCategories')
        .mockReturnValueOnce(throwError(() => new Error('offline')))
        .mockReturnValueOnce(of(['insumos']));

      component.onCustomCategoryChange('ins');
      vi.advanceTimersByTime(300);
      expect(component.categorySuggestions).toEqual([]);

      component.onCustomCategoryChange('insu');
      vi.advanceTimersByTime(300);
      expect(component.categorySuggestions).toEqual(['insumos']);
    });

    it('discards a pending suggestion request when the form is reopened', () => {
      const suggest = vi.spyOn(TestBed.inject(ExpenseService), 'suggestCategories').mockReturnValue(of(['nafta']));
      component.openForm();
      component.customCategory = 'naf';
      component.onCustomCategoryChange('naf');

      component.closeForm();
      component.openForm();
      vi.advanceTimersByTime(300);

      expect(suggest).not.toHaveBeenCalled();
      expect(component.customCategory).toBe('');
      expect(component.categorySuggestions).toEqual([]);
    });
  });

  describe('category controls in the page', () => {
    const render = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };

    it('does not offer "Otra…" in the category filter', async () => {
      await render();
      const options = Array.from(fixture.nativeElement.querySelectorAll('.filters select option')) as HTMLOptionElement[];

      expect(options.map(option => option.textContent?.trim())).not.toContain('Otra…');
    });

    it('shows the "Nueva categoría" input when "Otra…" is chosen in the form', async () => {
      component.openForm();
      await render();
      const select = fixture.nativeElement.querySelector('#expense-category') as HTMLSelectElement;
      expect(fixture.nativeElement.querySelector('#custom-category')).toBeNull();

      select.value = CUSTOM_CATEGORY_OPTION;
      select.dispatchEvent(new Event('change'));
      await render();

      const input = fixture.nativeElement.querySelector('#custom-category') as HTMLInputElement;
      const label = fixture.nativeElement.querySelector('label[for="custom-category"]') as HTMLLabelElement;
      expect(input).not.toBeNull();
      expect(label.textContent?.trim()).toBe('Nueva categoría');
    });
  });
});
