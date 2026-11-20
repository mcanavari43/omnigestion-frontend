import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { PaymentMethodCode } from '../core/payment-method';

/**
 * Payment method picker shared by every screen that records a payment.
 * Every method is one direct choice (débito and crédito included), so there is no hidden second step.
 */
@Component({
  selector: 'app-payment-method-selector',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p class="payment-title" id="payment-method-title">Método de pago</p>
    <div class="payment-grid" role="group" aria-labelledby="payment-method-title">
      @for (option of options; track option.value) {
        <button type="button"
                [class.active]="value() === option.value"
                [attr.aria-pressed]="value() === option.value"
                (click)="value.set(option.value)">
          <span class="icon" aria-hidden="true">{{ option.icon }}</span>
          <span>{{ option.label }}</span>
        </button>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      margin-top: 16px;
    }

    .payment-title {
      margin: 0 0 10px;
      font-size: 13px;
      font-weight: 600;
      color: #333;
    }

    .payment-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      margin-bottom: 16px;

      button {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        min-height: 44px;
        padding: 8px;
        border: 2px solid #ccc;
        background: white;
        color: #444;
        border-radius: 6px;
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;

        &.active {
          border-color: #2e3192;
          background-color: #2e3192;
          color: white;
        }

        &:focus-visible {
          outline: 3px solid #f59e0b;
          outline-offset: 2px;
        }

        // Five options in two columns: the last one takes the full row.
        &:last-child {
          grid-column: 1 / -1;
        }
      }

      .icon {
        font-size: 16px;
      }
    }
  `
})
export class PaymentMethodSelector {
  readonly value = model<PaymentMethodCode | null>('cash');

  protected readonly options: { value: PaymentMethodCode; label: string; icon: string }[] = [
    { value: 'cash', label: 'Efectivo', icon: '💵' },
    { value: 'debit', label: 'Débito', icon: '💳' },
    { value: 'credit', label: 'Crédito', icon: '💳' },
    { value: 'transfer', label: 'Transferencia', icon: '🏦' },
    { value: 'mercadopago', label: 'Mercado Pago', icon: '📱' }
  ];
}
