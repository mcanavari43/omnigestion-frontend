import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Products } from './products/products';
import { Pos } from './pos/pos';
import { PendingOrders } from './pending-orders/pending-orders';
import { Expenses } from './expenses/expenses';
import { Users } from './users/users';
import {Ticket} from './ticket/ticket';
import {SalesHistory} from './sales-history/sales-history';
import {ownerGuard} from './core/owner.guard';
import {authGuard} from './core/auth.guard';

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'products', component: Products, canActivate: [authGuard] },
  { path: 'pos', component: Pos, canActivate: [authGuard] },
  { path: 'pending-orders', component: PendingOrders, canActivate: [authGuard] },
  { path: 'expenses', component: Expenses, canActivate: [authGuard, ownerGuard] },
  { path: 'users', component: Users, canActivate: [authGuard, ownerGuard] },
  { path: 'business-config', loadComponent: () => import('./business-config/business-config').then(m => m.BusinessConfigPage), canActivate: [authGuard, ownerGuard] },
  { path: 'ticket/:id', component: Ticket, canActivate: [authGuard] },
  { path: 'sales-history', component: SalesHistory, canActivate: [authGuard] },
  { path: 'cash', loadComponent: () => import('./cash-register/cash-register').then(m => m.CashRegister), canActivate: [authGuard] },
  { path: '**', redirectTo: '' },
];
