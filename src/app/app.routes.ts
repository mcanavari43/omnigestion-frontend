import { Routes } from '@angular/router';
import { Login } from './login/login';
import { Products } from './products/products';
import { Pos } from './pos/pos';
import { PendingOrders } from './pending-orders/pending-orders';

export const routes: Routes = [
  { path: '', component: Login },
  { path: 'products', component: Products },
  { path: 'pos', component: Pos },
  { path: 'pending-orders', component: PendingOrders },
];
