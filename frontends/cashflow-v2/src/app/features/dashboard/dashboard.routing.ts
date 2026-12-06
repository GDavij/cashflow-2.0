import { Routes } from '@angular/router';

export const dashboardRoutes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./dashboard.component').then((m) => m.DashboardComponent),
  },
  {
    path: 'categories',
    loadComponent: () =>
      import('./financial-boundaries/categories/categories.component').then(
        (m) => m.CategoriesComponent,
      ),
  },
  {
    path: 'categories/create',
    loadComponent: () =>
      import('./financial-boundaries/categories/edit/edit.component').then(
        (m) => m.EditComponent,
      ),
  },
  {
    path: 'categories/edit/:id',
    loadComponent: () =>
      import('./financial-boundaries/categories/edit/edit.component').then(
        (m) => m.EditComponent,
      ),
  },
  {
    path: 'transactions',
    loadComponent: () =>
      import('../transactions/transactions-list.component').then(
        (m) => m.TransactionsListComponent,
      ),
  },
  {
    path: 'transactions/new',
    loadComponent: () =>
      import('../transactions/transaction-create.component').then(
        (m) => m.TransactionCreateComponent,
      ),
  },
  {
    path: 'buckets',
    loadComponent: () =>
      import('../buckets/buckets-list.component').then(
        (m) => m.BucketsListComponent,
      ),
  },
  {
    path: 'buckets/:id',
    loadComponent: () =>
      import('../buckets/bucket-detail.component').then(
        (m) => m.BucketDetailComponent,
      ),
  },
  {
    path: 'bank-accounts',
    redirectTo: 'buckets',
    pathMatch: 'full',
  },
];
