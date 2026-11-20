import { Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Router } from '@angular/router';
import { Auth } from '../core/auth';

@Component({
  selector: 'app-navbar',
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './navbar.html',
  styleUrl: './navbar.scss'
})
export class Navbar {

  constructor(public auth: Auth, private router: Router) {
    this.publishHeight();
  }

  /**
   * Exposes the navbar's real height as --navbar-height so full-height screens (POS) can size
   * themselves; the bar grows when its tabs wrap on narrow screens.
   */
  private publishHeight() {
    if (typeof ResizeObserver === 'undefined') return;
    const host = inject(ElementRef<HTMLElement>).nativeElement;
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty('--navbar-height', `${host.getBoundingClientRect().height}px`));
    observer.observe(host);
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      root.style.removeProperty('--navbar-height');
    });
  }

  /** The register is for whoever charges money: sellers and those who deliver pending orders. */
  canUseCash(): boolean {
    return this.auth.hasPermission('sale.create') || this.auth.hasPermission('pending_order.manage');
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/']);
  }

}
