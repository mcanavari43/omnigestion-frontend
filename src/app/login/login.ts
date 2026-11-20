import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Auth } from '../core/auth';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [FormsModule, CommonModule],
  templateUrl: './login.html',
  styleUrl: './login.scss'
})
export class Login {

  username = '';
  password = '';
  errorMessage = '';

  constructor(private auth: Auth, private router: Router) { }

  onLogin() {
    this.auth.login(this.username, this.password).subscribe({
      next: () => {
        this.errorMessage = '';
        // Employees work at the counter, so they land on billing; the owner manages products.
        this.router.navigate([this.auth.isOwner() ? '/products' : '/pos']);
      },
      error: (err) => {
        console.error('Error de login:', err);
        this.errorMessage = err.error?.message || 'Usuario o contraseña incorrectos';
      }
    });
  }

}
