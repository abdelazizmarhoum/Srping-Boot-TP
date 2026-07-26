import { Routes } from '@angular/router';
import { BookListComponent } from './components/book-list/book-list.component';
import { BookDetailComponent } from './components/book-detail/book-detail.component';
import { BookFormComponent } from './components/book-form/book-form.component';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'books' },
  {
    path: 'books',
    component: BookListComponent,
    runGuardsAndResolvers: 'always'
  },
  {
    path: 'books/new',
    component: BookFormComponent
  },
  {
    path: 'books/:id',
    component: BookDetailComponent
  },
  {
    path: 'books/:id/edit',
    component: BookFormComponent
  },
  { path: '**', redirectTo: 'books', pathMatch: 'full' }
];
