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
      next: (user) => {
        console.log('Login exitoso:', user);
        this.errorMessage = '';
        this.router.navigate(['/products']);
      },
      error: (err) => {
        console.error('Error de login:', err);
        this.errorMessage = 'Usuario o contraseña incorrectos';
      }
    });
  }

}
