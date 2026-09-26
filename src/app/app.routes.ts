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

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'products', component: Products },
  { path: 'pos', component: Pos },
  { path: 'pending-orders', component: PendingOrders },
  { path: 'expenses', component: Expenses, canActivate: [ownerGuard] },
  { path: 'users', component: Users, canActivate: [ownerGuard] },
  { path: 'ticket/:id', component: Ticket },
  { path: 'sales-history', component: SalesHistory },
];
