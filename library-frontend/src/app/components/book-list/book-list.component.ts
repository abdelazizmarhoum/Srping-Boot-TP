import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookService } from '../../services/book.service';
import { Book } from '../../models/book';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="book-list-container">
      <div class="list-header">
        <div>
          <h1 class="list-title">Catalogue des livres</h1>
          <p class="list-subtitle">
            <ng-container *ngIf="!loading && !error">
              <span class="count-badge">{{ books.length }}</span>
              <ng-container *ngIf="books.length === 1">livre enregistré</ng-container>
              <ng-container *ngIf="books.length !== 1">livres enregistrés</ng-container>
              <ng-container *ngIf="searchAuthor"> · Recherche: « {{ searchAuthor }} »</ng-container>
              <ng-container *ngIf="showAvailableOnly && !searchAuthor"> · Filtre: disponibles</ng-container>
            </ng-container>
            <ng-container *ngIf="loading">Chargement en cours…</ng-container>
            <ng-container *ngIf="error">Une erreur est survenue</ng-container>
          </p>
        </div>
        <a [routerLink]="['/books/new']" class="btn-add">
          + Nouveau livre
        </a>
      </div>

      <div class="toolbar">
        <div class="toolbar-search">
          <input
            type="text"
            class="search-input"
            [(ngModel)]="searchAuthor"
            (keyup.enter)="onSearch()"
            placeholder="Rechercher par auteur…"
          />
          <button (click)="onSearch()" class="btn btn-secondary">Rechercher</button>
          <button (click)="clearSearch()" class="btn btn-ghost" *ngIf="searchAuthor">Effacer</button>
        </div>
        <div class="toolbar-right">
          <label class="filter-check">
            <input type="checkbox" [(ngModel)]="showAvailableOnly" (change)="onFilterChange()" />
            <span>Afficher seulement les disponibles</span>
          </label>
          <button (click)="retry()" class="btn btn-ghost">Actualiser</button>
        </div>
      </div>

      <div *ngIf="error" class="alert alert-error">
        <span class="alert-title">Impossible de charger la liste</span>
        <span class="alert-text">{{ error }}</span>
        <button (click)="retry()" class="btn btn-error">Réessayer</button>
      </div>

      <div *ngIf="loading" class="loading-block">
        <div class="loading-spinner"></div>
        <span>Chargement des livres…</span>
      </div>

      <div *ngIf="!loading && !error && books.length === 0" class="empty-block">
        <div class="empty-symbol">∅</div>
        <div class="empty-title">Aucun livre à afficher</div>
        <div class="empty-text">
          <ng-container *ngIf="searchAuthor || showAvailableOnly">
            Aucun résultat pour le filtre actuel. Essayez d'élargir votre recherche.
          </ng-container>
          <ng-container *ngIf="!searchAuthor && !showAvailableOnly">
            La bibliothèque est vide. Ajoutez votre premier livre pour commencer.
          </ng-container>
        </div>
        <div class="empty-actions" *ngIf="!searchAuthor && !showAvailableOnly">
          <a [routerLink]="['/books/new']" class="btn btn-primary">Créer un livre</a>
        </div>
      </div>

      <div class="table-wrap" *ngIf="!loading && !error && books.length > 0">
        <table class="book-table">
          <thead>
            <tr>
              <th class="col col-id">ID</th>
              <th class="col col-title">Titre</th>
              <th class="col col-author">Auteur</th>
              <th class="col col-isbn">ISBN</th>
              <th class="col col-year">Année</th>
              <th class="col col-status">Statut</th>
              <th class="col col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let book of paginatedBooks">
              <td class="cell cell-id">{{ book.id }}</td>
              <td class="cell cell-title">
                <a [routerLink]="['/books', book.id]" class="title-link">{{ book.title }}</a>
              </td>
              <td class="cell cell-author">{{ book.author }}</td>
              <td class="cell cell-isbn">{{ book.isbn }}</td>
              <td class="cell cell-year">{{ book.publicationYear }}</td>
              <td class="cell cell-status">
                <span [class.badge]="true" [class.badge-ok]="book.available" [class.badge-off]="!book.available">
                  {{ book.available ? 'Disponible' : 'Emprunté' }}
                </span>
              </td>
              <td class="cell cell-actions">
                <a [routerLink]="['/books', book.id]" class="link-btn link-btn-view">Voir</a>
                <a [routerLink]="['/books', book.id, 'edit']" class="link-btn link-btn-edit">Modifier</a>
                <button (click)="deleteBook(book.id!)" class="link-btn link-btn-delete">Supprimer</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager" *ngIf="!loading && !error && totalPages > 1">
        <div class="pager-info">
          Affichage de <strong>{{ firstRowIndex }}</strong> à <strong>{{ lastRowIndex }}</strong>
          sur <strong>{{ books.length }}</strong>
        </div>
        <div class="pager-controls">
          <button
            (click)="previousPage()"
            [disabled]="currentPage === 1"
            class="btn btn-page"
          >
            ← Précédent
          </button>
          <span class="pager-status">
            Page <strong>{{ currentPage }}</strong> / {{ totalPages }}
          </span>
          <button
            (click)="nextPage()"
            [disabled]="currentPage === totalPages"
            class="btn btn-page"
          >
            Suivant →
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .book-list-container {
      width: 100%;
      font-size: 14px;
      color: #1f2937;
      background: transparent;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    * { border-radius: 0 !important; }
    .list-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding: 8px 0 4px 0;
      flex-wrap: wrap;
    }
    .list-title {
      margin: 0 0 4px 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.01em;
    }
    .list-subtitle {
      margin: 0;
      font-size: 13px;
      color: #64748b;
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 4px;
    }
    .count-badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 24px;
      padding: 2px 8px;
      background: #2563eb;
      color: #ffffff;
      font-weight: 700;
      font-size: 12px;
      line-height: 1.4;
    }
    .btn-add {
      display: inline-flex;
      align-items: center;
      padding: 10px 18px;
      background: #2563eb;
      color: #ffffff;
      border: 1px solid #1d4ed8;
      font-weight: 600;
      font-size: 14px;
      cursor: pointer;
      transition: background 0.08s linear, border-color 0.08s linear;
      white-space: nowrap;
    }
    .btn-add:hover {
      background: #1d4ed8;
      border-color: #1e40af;
    }
    .toolbar {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-bottom: 2px solid #dbeafe;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .toolbar-search {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .search-input {
      width: 280px;
      max-width: 100%;
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 14px;
      outline: none;
      transition: border-color 0.08s linear, box-shadow 0.08s linear;
    }
    .search-input:focus {
      border-color: #2563eb;
      box-shadow: inset 0 0 0 2px #dbeafe;
    }
    .toolbar-right {
      display: flex;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .filter-check {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      cursor: pointer;
      font-size: 13px;
      color: #475569;
      user-select: none;
    }
    .filter-check input[type="checkbox"] {
      width: 16px;
      height: 16px;
      cursor: pointer;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 8px 14px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1f2937;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.08s linear, border-color 0.08s linear, color 0.08s linear;
      white-space: nowrap;
      text-decoration: none;
    }
    .btn:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #94a3b8;
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .btn-primary {
      background: #2563eb;
      color: #ffffff;
      border-color: #1d4ed8;
      font-weight: 600;
    }
    .btn-primary:hover:not(:disabled) {
      background: #1d4ed8;
      border-color: #1e40af;
    }
    .btn-secondary {
      background: #f1f5f9;
      color: #0f172a;
      border-color: #cbd5e1;
    }
    .btn-secondary:hover:not(:disabled) {
      background: #e2e8f0;
      border-color: #94a3b8;
    }
    .btn-ghost {
      background: transparent;
      border-color: transparent;
      color: #475569;
    }
    .btn-ghost:hover:not(:disabled) {
      background: #f1f5f9;
      border-color: #e2e8f0;
      color: #0f172a;
    }
    .btn-error {
      background: #ef4444;
      color: #ffffff;
      border-color: #dc2626;
      font-weight: 500;
    }
    .btn-error:hover:not(:disabled) {
      background: #dc2626;
      border-color: #b91c1c;
    }
    .btn-page {
      background: #ffffff;
      border: 1px solid #cbd5e1;
      color: #334155;
      font-size: 13px;
      padding: 6px 12px;
    }
    .btn-page:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #2563eb;
      color: #2563eb;
    }
    .alert {
      padding: 14px 16px;
      border: 1px solid transparent;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
    }
    .alert-error {
      background: #fef2f2;
      border-color: #fecaca;
      border-left: 3px solid #dc2626;
    }
    .alert-title {
      font-weight: 600;
      color: #991b1b;
      display: block;
    }
    .alert-text {
      font-size: 13px;
      color: #7f1d1d;
      flex: 1;
      min-width: 0;
    }
    .loading-block {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      padding: 60px 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 14px;
      color: #475569;
      font-size: 14px;
    }
    .loading-spinner {
      width: 30px;
      height: 30px;
      border: 3px solid #dbeafe;
      border-top-color: #2563eb;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
    .empty-block {
      background: #ffffff;
      border: 1px dashed #cbd5e1;
      border-left: 3px solid #cbd5e1;
      padding: 48px 24px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .empty-symbol {
      font-size: 32px;
      color: #cbd5e1;
      font-weight: 700;
      line-height: 1;
      margin-bottom: 4px;
    }
    .empty-title {
      font-size: 17px;
      font-weight: 600;
      color: #334155;
    }
    .empty-text {
      max-width: 480px;
      font-size: 13px;
      color: #64748b;
      line-height: 1.6;
    }
    .empty-actions {
      margin-top: 12px;
    }
    .table-wrap {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      overflow-x: auto;
    }
    .book-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 14px;
    }
    thead tr {
      background: #f8fafc;
      border-bottom: 2px solid #dbeafe;
    }
    .col {
      text-align: left;
      padding: 12px 14px;
      font-weight: 600;
      color: #475569;
      font-size: 12px;
      letter-spacing: 0.02em;
      text-transform: uppercase;
      border-bottom: 1px solid #e2e8f0;
      white-space: nowrap;
    }
    .col-id { width: 70px; text-align: right; }
    .col-year { width: 90px; }
    .col-status { width: 140px; }
    .col-actions { width: 260px; text-align: right; }
    .cell {
      padding: 12px 14px;
      vertical-align: middle;
      border-bottom: 1px solid #f1f5f9;
      color: #1f2937;
    }
    tbody tr:hover .cell {
      background: #f8fafc;
    }
    tbody tr:last-child .cell {
      border-bottom: none;
    }
    .cell-id {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: #64748b;
      font-size: 13px;
    }
    .cell-title {
      font-weight: 500;
      color: #0f172a;
    }
    .title-link {
      color: #1e40af;
      font-weight: 600;
      border-bottom: 1px solid transparent;
    }
    .title-link:hover {
      color: #2563eb;
      border-bottom-color: #2563eb;
    }
    .cell-author { color: #334155; }
    .cell-isbn {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      color: #475569;
      letter-spacing: 0.02em;
    }
    .cell-year {
      text-align: left;
      font-variant-numeric: tabular-nums;
      color: #475569;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 3px 10px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid transparent;
      letter-spacing: 0;
    }
    .badge-ok {
      background: #ecfdf5;
      border-color: #a7f3d0;
      color: #047857;
      border-left: 3px solid #059669;
    }
    .badge-off {
      background: #fef2f2;
      border-color: #fecaca;
      color: #991b1b;
      border-left: 3px solid #dc2626;
    }
    .cell-actions {
      text-align: right;
    }
    .link-btn {
      display: inline-flex;
      align-items: center;
      padding: 6px 10px;
      background: transparent;
      border: 1px solid transparent;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      text-decoration: none;
      margin-left: 4px;
      color: #475569;
      transition: background 0.08s linear, color 0.08s linear, border-color 0.08s linear;
    }
    .link-btn:first-child { margin-left: 0; }
    .link-btn-view:hover {
      background: #eff6ff;
      color: #1d4ed8;
      border-color: #bfdbfe;
    }
    .link-btn-edit:hover {
      background: #fffbeb;
      color: #b45309;
      border-color: #fde68a;
    }
    .link-btn-delete:hover {
      background: #fef2f2;
      color: #b91c1c;
      border-color: #fecaca;
    }
    .pager {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 2px solid #e2e8f0;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      font-size: 13px;
      color: #475569;
    }
    .pager-info strong {
      color: #0f172a;
      font-weight: 600;
    }
    .pager-controls {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .pager-status {
      font-size: 13px;
      color: #475569;
    }
    .pager-status strong {
      color: #0f172a;
      font-weight: 700;
    }
    @media (max-width: 640px) {
      .list-title { font-size: 19px; }
      .toolbar { padding: 10px 12px; }
      .search-input { width: 100%; }
      .btn-add { padding: 9px 14px; font-size: 13px; }
      .col, .cell { padding: 10px 10px; font-size: 13px; }
      .col-actions { width: auto; }
      .link-btn { padding: 5px 6px; margin-left: 2px; }
    }
  `]
})
export class BookListComponent implements OnInit {
  books: Book[] = [];
  loading = false;
  error: string | null = null;
  searchAuthor = '';
  showAvailableOnly = false;
  pageSize = 5;
  currentPage = 1;

  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);

  constructor(private bookService: BookService) {}

  ngOnInit(): void {
    this.loadBooks();
  }

  loadBooks(): void {
    this.loading = true;
    this.error = null;

    let request$: Observable<Book[]>;

    if (this.searchAuthor.trim()) {
      request$ = this.bookService.searchByAuthor(this.searchAuthor.trim());
    } else if (this.showAvailableOnly) {
      request$ = this.bookService.getAvailableBooks();
    } else {
      request$ = this.bookService.getAllBooks();
    }

    request$.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (data: Book[]) => {
        this.books = data ?? [];
        this.currentPage = 1;
      },
      error: (err: any) => {
        const status = err?.status ?? 0;
        if (status === 0) {
          this.error = 'Erreur réseau: Impossible de contacter le backend. Vérifiez que Spring Boot est démarré sur le port 8080.';
        } else {
          this.error = 'Erreur serveur: Impossible de charger la liste des livres.';
        }
        this.books = [];
      }
    });
  }

  retry(): void {
    this.loadBooks();
  }

  onSearch(): void {
    this.loadBooks();
  }

  clearSearch(): void {
    this.searchAuthor = '';
    this.loadBooks();
  }

  onFilterChange(): void {
    this.loadBooks();
  }

  get totalPages(): number {
    return Math.ceil(this.books.length / this.pageSize);
  }

  get firstRowIndex(): number {
    return this.books.length === 0 ? 0 : (this.currentPage - 1) * this.pageSize + 1;
  }

  get lastRowIndex(): number {
    const end = this.currentPage * this.pageSize;
    return Math.min(end, this.books.length);
  }

  get paginatedBooks(): Book[] {
    const start = (this.currentPage - 1) * this.pageSize;
    return this.books.slice(start, start + this.pageSize);
  }

  previousPage(): void {
    if (this.currentPage > 1) {
      this.currentPage--;
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage++;
    }
  }

  deleteBook(id: number): void {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce livre ?')) {
      this.bookService.deleteBook(id).subscribe({
        next: () => {
          this.loadBooks();
        },
        error: (_err: any) => {
          this.error = 'Erreur: Impossible de supprimer le livre.';
        }
      });
    }
  }
}
