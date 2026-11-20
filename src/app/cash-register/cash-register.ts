import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Auth } from '../core/auth';
import {
  CASH_PAYMENT_METHODS,
  CashService,
  CashSession,
  formatCashDateTime,
  formatMoney
} from '../core/cash';
import { PAYMENT_METHOD_LABELS } from '../core/payment-method';
import { CashOpenForm } from '../cash-open-form/cash-open-form';

@Component({
  selector: 'app-cash-register',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, CashOpenForm],
  templateUrl: './cash-register.html',
  styleUrl: './cash-register.scss'
})
export class CashRegister implements OnInit {
  private readonly cashService = inject(CashService);
  private readonly auth = inject(Auth);

  protected readonly isOwner = this.auth.isOwner();
  protected readonly methods = CASH_PAYMENT_METHODS;
  protected readonly methodLabels = PAYMENT_METHOD_LABELS;
  protected readonly formatMoney = formatMoney;
  protected readonly formatDateTime = formatCashDateTime;

  protected readonly current = signal<CashSession | null>(null);
  protected readonly loaded = signal(false);
  protected readonly closedSummary = signal<CashSession | null>(null);
  protected readonly closeError = signal('');
  protected readonly closing = signal(false);
  protected readonly statusMessage = signal('');

  protected readonly sessions = signal<CashSession[]>([]);
  protected readonly sessionsError = signal('');

  protected readonly closeForm = new FormGroup({
    countedCash: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    notes: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(500)] })
  });

  protected readonly filterForm = new FormGroup({
    fromDate: new FormControl('', { nonNullable: true }),
    toDate: new FormControl('', { nonNullable: true })
  });

  ngOnInit(): void {
    this.loadCurrent();
    if (this.isOwner) {
      this.loadSessions();
    }
  }

  protected loadCurrent(): void {
    this.cashService.getCurrent().subscribe({
      next: (session) => {
        this.current.set(session);
        this.loaded.set(true);
      },
      error: () => this.loaded.set(true)
    });
  }

  protected loadSessions(): void {
    const { fromDate, toDate } = this.filterForm.getRawValue();
    this.cashService.getSessions(fromDate, toDate).subscribe({
      next: (sessions) => {
        this.sessions.set(sessions);
        this.sessionsError.set('');
      },
      error: (err) => this.sessionsError.set(err.error?.message || 'No se pudieron cargar los cierres de caja.')
    });
  }

  protected onOpened(session: CashSession): void {
    this.current.set(session);
    this.closedSummary.set(null);
    this.statusMessage.set(`Caja abierta con ${formatMoney(session.openingAmount)}.`);
    if (this.isOwner) this.loadSessions();
  }

  protected submitClose(): void {
    const { countedCash, notes } = this.closeForm.getRawValue();
    if (this.closeForm.invalid || countedCash === null) {
      this.closeForm.markAllAsTouched();
      this.closeError.set('Ingresá el efectivo contado (0 o más).');
      return;
    }
    this.closeError.set('');
    this.closing.set(true);
    this.cashService.close(countedCash, notes).subscribe({
      next: (session) => {
        this.closing.set(false);
        this.closedSummary.set(session);
        this.current.set(null);
        this.closeForm.reset();
        this.statusMessage.set(`Caja cerrada. ${this.differenceText(session.difference)}`);
        if (this.isOwner) this.loadSessions();
      },
      error: (err) => {
        this.closing.set(false);
        this.closeError.set(err.error?.message || 'No se pudo cerrar la caja.');
      }
    });
  }

  protected clearFilter(): void {
    this.filterForm.reset();
    this.loadSessions();
  }

  /** "Sobrante: $X", "Faltante: $X" or "Caja cuadrada". */
  protected differenceText(difference: number | null): string {
    if (difference === null || difference === undefined) return '—';
    if (difference > 0) return `Sobrante: ${formatMoney(difference)}`;
    if (difference < 0) return `Faltante: ${formatMoney(Math.abs(difference))}`;
    return 'Caja cuadrada';
  }

  protected differenceClass(difference: number | null): string {
    if (difference === null || difference === undefined) return '';
    if (difference > 0) return 'surplus';
    if (difference < 0) return 'shortage';
    return 'balanced';
  }

  protected total(session: CashSession, method: string): number {
    return session.totals?.[method as keyof CashSession['totals']] ?? 0;
  }
}
