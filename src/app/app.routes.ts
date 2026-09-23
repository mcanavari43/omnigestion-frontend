import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Products } from './products/products';
import { Pos } from './pos/pos';
import { PendingOrders } from './pending-orders/pending-orders';
import { Expenses } from './expenses/expenses';
import { Users } from './users/users';
import {Ticket} from './ticket/ticket';
import {SalesHistory} from './sales-history/sales-history';

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'products', component: Products },
  { path: 'pos', component: Pos },
  { path: 'pending-orders', component: PendingOrders },
  { path: 'expenses', component: Expenses },
  { path: 'users', component: Users },
  { path: 'ticket/:id', component: Ticket },
  { path: 'sales-history', component: SalesHistory },
];
