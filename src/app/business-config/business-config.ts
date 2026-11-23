import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BusinessConfigService } from '../core/business-config';

/** Owner-only screen to view and edit the business data printed on tickets. */
@Component({
  selector: 'app-business-config',
  imports: [CommonModule, FormsModule],
  templateUrl: './business-config.html',
  styleUrl: './business-config.scss'
})
export class BusinessConfigPage implements OnInit {

  form = { businessName: '', address: '', phone: '' };
  loading = true;
  saving = false;
  errorMessage = '';
  successMessage = '';

  constructor(
    private businessConfigService: BusinessConfigService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.businessConfigService.getConfig().subscribe({
      next: (config) => {
        this.form = {
          businessName: config.businessName ?? '',
          address: config.address ?? '',
          phone: config.phone ?? ''
        };
        this.loading = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al cargar los datos del negocio:', err);
        this.errorMessage = err.error?.message || 'No se pudieron cargar los datos del negocio.';
        this.loading = false;
        this.cdr.detectChanges();
      }
    });
  }

  save() {
    this.errorMessage = '';
    this.successMessage = '';
    const businessName = this.form.businessName.trim();
    if (!businessName) {
      this.errorMessage = 'Ingresá el nombre del negocio.';
      return;
    }

    this.saving = true;
    this.businessConfigService.updateConfig({
      businessName,
      address: this.form.address.trim(),
      phone: this.form.phone.trim()
    }).subscribe({
      next: () => {
        this.saving = false;
        this.successMessage = 'Datos guardados.';
        this.cdr.detectChanges();
      },
      error: (err) => {
        console.error('Error al guardar los datos del negocio:', err);
        this.saving = false;
        this.errorMessage = err.error?.message || 'No se pudieron guardar los datos del negocio.';
        this.cdr.detectChanges();
      }
    });
  }

}
