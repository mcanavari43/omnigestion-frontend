import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CashService, CashSession } from '../core/cash';

/**
 * Opens the current user's register with the cash already in the drawer.
 * Shared by the POS (when the register is closed) and the Caja page.
 */
@Component({
  selector: 'app-cash-open-form',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule],
  template: `
    <form class="cash-open-form" [formGroup]="form" (ngSubmit)="submit()" [attr.aria-labelledby]="headingId()">
      <p class="cash-open-title" [id]="headingId()">La caja está cerrada</p>
      <p class="cash-open-hint">Ingresá el efectivo con el que empezás para poder vender.</p>

      <label [for]="inputId()">Monto inicial</label>
      <input [id]="inputId()" type="number" min="0" step="0.01" inputmode="decimal"
             formControlName="openingAmount"
             [attr.aria-invalid]="showInvalid()"
             [attr.aria-describedby]="inputId() + '-error'" />

      <button type="submit" class="cash-open-btn" [disabled]="saving()">Abrir caja</button>

      <p class="cash-open-error" [id]="inputId() + '-error'" role="status" aria-live="polite">{{ error() }}</p>
    </form>
  `,
  styles: `
    :host {
      display: block;
    }

    .cash-open-form {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 12px;
      background: #fff7e6;
      border-left: 4px solid #b45309;
      border-radius: 6px;
    }

    .cash-open-title {
      margin: 0;
      font-weight: 700;
      font-size: 14px;
      color: #7a3e00;
    }

    .cash-open-hint {
      margin: 0 0 4px;
      font-size: 12px;
      color: #444;
    }

    label {
      font-size: 12px;
      font-weight: 600;
      color: #333;
    }

    input {
      min-height: 40px;
      padding: 8px 10px;
      border: 1px solid #767676;
      border-radius: 6px;
      font-size: 14px;
      box-sizing: border-box;
    }

    .cash-open-btn {
      min-height: 44px;
      padding: 10px;
      background-color: #2e3192;
      color: white;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;

      &:disabled {
        background-color: #767676;
        cursor: not-allowed;
      }
    }

    input:focus-visible,
    .cash-open-btn:focus-visible {
      outline: 3px solid #f59e0b;
      outline-offset: 2px;
    }

    .cash-open-error {
      margin: 0;
      min-height: 1em;
      font-size: 12px;
      color: #b71c1c;
    }
  `
})
export class CashOpenForm {
  private readonly cashService = inject(CashService);

  /** Prefix for element ids, so two forms on a page never collide. */
  readonly idPrefix = input('cash-open');
  readonly opened = output<CashSession>();

  protected readonly form = new FormGroup({
    openingAmount: new FormControl<number | null>(null, [Validators.required, Validators.min(0)])
  });
  protected readonly error = signal('');
  protected readonly saving = signal(false);
  protected readonly showInvalid = signal(false);

  protected headingId(): string {
    return `${this.idPrefix()}-title`;
  }

  protected inputId(): string {
    return `${this.idPrefix()}-amount`;
  }

  protected submit(): void {
    const amount = this.form.controls.openingAmount.value;
    if (this.form.invalid || amount === null) {
      this.showInvalid.set(true);
      this.error.set('Ingresá un monto inicial de 0 o más.');
      return;
    }
    this.showInvalid.set(false);
    this.error.set('');
    this.saving.set(true);
    this.cashService.open(amount).subscribe({
      next: (session) => {
        this.saving.set(false);
        this.form.reset();
        this.opened.emit(session);
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(err.error?.message || 'No se pudo abrir la caja.');
      }
    });
  }
}
