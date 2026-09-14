import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { Navbar } from './navbar/navbar';
import { Auth } from './core/auth';

@Component({
  selector: 'app-root',
  imports: [CommonModule, RouterOutlet, Navbar],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {

  currentYear = new Date().getFullYear();

  constructor(public auth: Auth) {
    this.auth.loadUserFromStorage();
  }
}
