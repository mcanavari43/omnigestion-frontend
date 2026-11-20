import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideRouter } from '@angular/router';

import { EMPTY, throwError } from 'rxjs';

import { Pos } from './pos';
import { SaleService } from '../core/sale';
import { CashSession } from '../core/cash';

const OPEN_SESSION: CashSession = {
  id: 1, userId: 1, userName: 'Ana', status: 'open', openedAt: '2026-11-20T09:05:00', closedAt: null,
  openingAmount: 1000, totals: { cash: 0, debit: 0, credit: 0, transfer: 0, mercadopago: 0 },
  salesCount: 0, expectedCash: 1000, countedCash: null, difference: null, notes: null
};

describe('Pos', () => {
  let component: Pos;
  let fixture: ComponentFixture<Pos>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Pos],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    }).compileComponents();

    fixture = TestBed.createComponent(Pos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  // Tests run without zone.js: direct state changes must mark the view dirty before rendering.
  function refresh() {
    fixture.componentRef.changeDetectorRef.markForCheck();
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should calculate total correctly for multiple items', () => {
    component.cart = [
      { product: { id: 1, name: 'Bisagra', salePrice: 100 } as any, quantity: 2 },
      { product: { id: 2, name: 'Cerradura', salePrice: 500 } as any, quantity: 1 }
    ];

    expect(component.getTotal()).toBe(700);
  });

  it('should return 0 for an empty cart', () => {
    component.cart = [];

    expect(component.getTotal()).toBe(0);
  });

  describe('cart quantity controls', () => {
    const bisagra = { id: 1, name: 'Bisagra', salePrice: 100 } as any;

    function setStock(productId: number, currentQuantity: number) {
      component.stockMap.set(productId, { id: productId, productId, productName: '', currentQuantity, minimumQuantity: 0 });
      component.stockLoaded = true;
    }

    function render() {
      refresh();
      return fixture.nativeElement as HTMLElement;
    }

    beforeEach(() => {
      localStorage.removeItem('pos_cart');
      component.cart = [{ product: bisagra, quantity: 1 }];
    });

    it('updates the line and the total when a quantity is typed', () => {
      setStock(1, 500);
      const el = render();
      const input = el.querySelector<HTMLInputElement>('input[aria-label="Cantidad de Bisagra"]')!;

      input.value = '100';
      input.dispatchEvent(new Event('input'));
      refresh();

      expect(component.cart[0].quantity).toBe(100);
      expect(component.getTotal()).toBe(10000);
      expect(el.querySelector('.line-total')!.textContent).toContain('10000');
    });

    it('ignores non-integer or below-one typed values and restores them on blur', () => {
      const el = render();
      const input = el.querySelector<HTMLInputElement>('input[aria-label="Cantidad de Bisagra"]')!;

      input.value = '0';
      input.dispatchEvent(new Event('input'));
      input.value = '2.5';
      input.dispatchEvent(new Event('input'));
      expect(component.cart[0].quantity).toBe(1);

      input.dispatchEvent(new Event('blur'));
      expect(input.value).toBe('1');
    });

    it('increments with + and never goes below 1 with -', () => {
      const el = render();
      const minus = el.querySelector<HTMLButtonElement>('button[aria-label="Restar una unidad de Bisagra"]')!;
      const plus = el.querySelector<HTMLButtonElement>('button[aria-label="Sumar una unidad de Bisagra"]')!;

      plus.click();
      expect(component.cart[0].quantity).toBe(2);

      minus.click();
      minus.click();
      minus.click();
      expect(component.cart[0].quantity).toBe(1);
    });

    it('shows no notice while there is spare stock', () => {
      setStock(1, 3);
      component.cart[0].quantity = 2;
      const el = render();
      expect(el.querySelector('.stock-notice')).toBeNull();
      expect(el.querySelector('.stock-notice-region')!.getAttribute('aria-live')).toBe('polite');
    });

    it('tells the seller to keep adding when the line reaches all the available stock', () => {
      setStock(1, 3);
      component.cart[0].quantity = 3;
      const el = render();
      expect(el.querySelector('.stock-notice--info')!.textContent).toContain(
        'Es todo el stock disponible (3). Si el cliente quiere más, seguí sumando: lo que falte queda como pedido pendiente.'
      );
    });

    it('shows the shortage notice only when quantity exceeds available stock', () => {
      setStock(1, 3);
      component.cart[0].quantity = 3;
      component.increaseQuantity(component.cart[0]);
      const el = render();
      expect(el.querySelector('.stock-notice--info')).toBeNull();
      expect(el.querySelector('.stock-notice')!.textContent).toContain(
        'Hay 3 disponibles. Cargá todo lo que pide el cliente: lo que falte queda como pedido pendiente.'
      );
    });

    it('uses the "no stock" wording when available stock is 0', () => {
      setStock(1, 0);
      const el = render();
      expect(el.querySelector('.stock-notice')!.textContent).toContain(
        'No hay stock. Cargá todo lo que pide el cliente: lo que falte queda como pedido pendiente.'
      );
    });
  });

  describe('payment method', () => {
    function clickButton(el: HTMLElement, label: string) {
      const found = Array.from(el.querySelectorAll('button')).find(b => b.textContent!.trim().endsWith(label))!;
      found.click();
      refresh();
    }

    beforeEach(() => {
      localStorage.removeItem('pos_cart');
      component.cart = [{ product: { id: 1, name: 'Bisagra', salePrice: 100 } as any, quantity: 1 }];
      component.stockMap.set(1, { id: 1, productId: 1, productName: 'Bisagra', currentQuantity: 10, minimumQuantity: 0 });
      component.stockLoaded = true;
      component.cashSession = OPEN_SESSION;
      component.cashChecked = true;
    });

    it('starts on Efectivo, so a cash sale needs no extra click', () => {
      refresh();
      const el = fixture.nativeElement as HTMLElement;

      expect(component.paymentMethod).toBe('cash');
      expect(el.querySelector<HTMLButtonElement>('.confirm-btn')!.disabled).toBe(false);
    });

    it.each([
      [['Efectivo'], 'cash'],
      [['Débito'], 'debit'],
      [['Crédito'], 'credit'],
      [['Transferencia'], 'transfer'],
      [['Mercado Pago'], 'mercadopago']
    ])('sends the right code when choosing %s', (clicks, code) => {
      const createSale = vi.spyOn(TestBed.inject(SaleService), 'createSale').mockReturnValue(EMPTY);
      refresh();
      const el = fixture.nativeElement as HTMLElement;

      clicks.forEach(label => clickButton(el, label));
      el.querySelector<HTMLButtonElement>('.confirm-btn')!.click();

      expect(createSale).toHaveBeenCalledWith([{ productId: 1, quantity: 1 }], code);
    });
  });

  describe('product grid', () => {
    it('labels a 0-stock product and still adds it to the cart on click', () => {
      localStorage.removeItem('pos_cart');
      component.cart = [];
      component.products = [{ id: 7, name: 'Candado', salePrice: 250 } as any];
      component.stockMap.set(7, { id: 7, productId: 7, productName: 'Candado', currentQuantity: 0, minimumQuantity: 1 });
      component.stockLoaded = true;
      refresh();
      const el = fixture.nativeElement as HTMLElement;

      const tile = el.querySelector<HTMLElement>('.product-tile')!;
      expect(tile.textContent).toContain('Sin stock: tomar pedido');

      tile.click();
      refresh();
      expect(component.cart).toEqual([{ product: component.products[0], quantity: 1 }]);
      expect(el.querySelector('.stock-notice')!.textContent).toContain('No hay stock.');
    });
  });

  describe('cash register', () => {
    let httpMock: HttpTestingController;

    beforeEach(() => {
      localStorage.removeItem('pos_cart');
      httpMock = TestBed.inject(HttpTestingController);
      component.cart = [{ product: { id: 1, name: 'Bisagra', salePrice: 100 } as any, quantity: 1 }];
      component.stockMap.set(1, { id: 1, productId: 1, productName: 'Bisagra', currentQuantity: 10, minimumQuantity: 0 });
      component.stockLoaded = true;
    });

    function answerCurrent(body: CashSession | null) {
      refresh();
      httpMock.match('/api/cash/current').forEach(req => req.flush(body, body ? {} : { status: 204, statusText: 'No Content' }));
      refresh();
      return fixture.nativeElement as HTMLElement;
    }

    it('blocks the sale while the register is closed and opens it with the opening amount', () => {
      const createSale = vi.spyOn(TestBed.inject(SaleService), 'createSale').mockReturnValue(EMPTY);
      const el = answerCurrent(null);

      expect(el.textContent).toContain('La caja está cerrada');
      expect(el.querySelector('.confirm-btn')).toBeNull();
      component.confirmSale();
      expect(createSale).not.toHaveBeenCalled();

      const input = el.querySelector<HTMLInputElement>('#pos-cash-open-amount')!;
      expect(el.querySelector('label[for="pos-cash-open-amount"]')!.textContent).toContain('Monto inicial');
      input.value = '1000';
      input.dispatchEvent(new Event('input'));
      Array.from(el.querySelectorAll('button')).find(b => b.textContent!.includes('Abrir caja'))!.click();

      const openReq = httpMock.expectOne('/api/cash/open');
      expect(openReq.request.method).toBe('POST');
      expect(openReq.request.body).toEqual({ openingAmount: 1000 });
      openReq.flush(OPEN_SESSION);
      refresh();

      expect(el.textContent).not.toContain('La caja está cerrada');
      expect(el.querySelector('.cash-status')!.textContent).toContain('Caja abierta desde 09:05');
      expect(el.querySelector('.cash-status a')!.getAttribute('href')).toBe('/cash');
      el.querySelector<HTMLButtonElement>('.confirm-btn')!.click();
      expect(createSale).toHaveBeenCalledWith([{ productId: 1, quantity: 1 }], 'cash');
    });

    it('shows the backend message and the open form when the register was closed meanwhile', () => {
      vi.spyOn(TestBed.inject(SaleService), 'createSale').mockReturnValue(
        throwError(() => ({ error: { message: 'Abrí la caja antes de vender' } }))
      );
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
      const el = answerCurrent(OPEN_SESSION);

      el.querySelector<HTMLButtonElement>('.confirm-btn')!.click();
      refresh();

      const message = el.querySelector('.sale-error')!;
      expect(message.textContent).toContain('Abrí la caja antes de vender');
      expect(message.getAttribute('aria-live')).toBe('polite');
      expect(el.textContent).toContain('La caja está cerrada');
      expect(el.querySelector('.confirm-btn')).toBeNull();
    });
  });
});
