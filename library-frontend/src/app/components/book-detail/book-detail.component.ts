import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookService } from '../../services/book.service';
import { Book } from '../../models/book';

@Component({
  selector: 'app-book-detail',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="book-detail-container">
      <div class="detail-header">
        <div>
          <a [routerLink]="['/books']" class="back-link">&larr; Retour au catalogue</a>
          <h1 class="detail-title" *ngIf="book">{{ book.title }}</h1>
          <p class="detail-subtitle" *ngIf="!loading && !error && !notFound && book">
            Fiche livre #{{ book.id }} · Gestion de bibliothèque
          </p>
          <p class="detail-subtitle" *ngIf="loading || error || notFound">Détails du livre</p>
        </div>
        <div class="header-status" *ngIf="!loading && !error && !notFound && book">
          <span [class.badge]="true" [class.badge-ok]="book.available" [class.badge-off]="!book.available">
            {{ book.available ? 'Disponible' : 'Emprunté' }}
          </span>
        </div>
      </div>

      <div *ngIf="loading" class="loading-block">
        <div class="loading-spinner"></div>
        <span>Chargement des détails du livre…</span>
      </div>

      <div *ngIf="notFound" class="empty-block empty-block-error">
        <div class="empty-symbol">!</div>
        <div class="empty-title">Livre introuvable</div>
        <div class="empty-text">
          Aucun enregistrement ne correspond à l'identifiant #{{ bookId }}.
          Il a peut-être été supprimé, ou l'URL est invalide.
        </div>
        <div class="empty-actions">
          <a [routerLink]="['/books']" class="btn btn-primary">Retour au catalogue</a>
        </div>
      </div>

      <div *ngIf="error && !notFound" class="alert alert-error">
        <span class="alert-title">Impossible de charger les détails</span>
        <span class="alert-text">{{ error }}</span>
        <div class="alert-actions">
          <button (click)="retry()" class="btn btn-secondary">Réessayer</button>
          <a [routerLink]="['/books']" class="btn btn-ghost">Retour au catalogue</a>
        </div>
      </div>

      <div *ngIf="!loading && !notFound && !error && book" class="detail-grid">
        <div class="detail-card">
          <div class="card-title">Informations générales</div>
          <div class="card-body">
            <div class="info-row">
              <span class="info-label">Identifiant</span>
              <span class="info-value info-value-num">#{{ book.id }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Titre</span>
              <span class="info-value"><strong>{{ book.title }}</strong></span>
            </div>
            <div class="info-row">
              <span class="info-label">Auteur</span>
              <span class="info-value">{{ book.author }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">ISBN</span>
              <span class="info-value info-value-code">{{ book.isbn }}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Année de publication</span>
              <span class="info-value info-value-num">{{ book.publicationYear }}</span>
            </div>
            <div class="info-row info-row-last">
              <span class="info-label">Statut</span>
              <span class="info-value">
                <span [class.badge]="true" [class.badge-ok]="book.available" [class.badge-off]="!book.available">
                  {{ book.available ? 'Disponible en stock' : 'Actuellement emprunté' }}
                </span>
              </span>
            </div>
          </div>
        </div>

        <div class="detail-card card-summary">
          <div class="card-title">Résumé</div>
          <div class="card-body">
            <div class="summary-stat">
              <span class="stat-label">Type</span>
              <span class="stat-value">Document papier</span>
            </div>
            <div class="summary-stat">
              <span class="stat-label">Collection</span>
              <span class="stat-value">Bibliothèque principale</span>
            </div>
            <div class="summary-stat">
              <span class="stat-label">Dernière mise à jour</span>
              <span class="stat-value">Enregistrement actif</span>
            </div>
            <div class="summary-hint" *ngIf="book.available">
              Ce livre peut être emprunté. Utilisez le bouton <em>Modifier</em> pour changer son statut.
            </div>
            <div class="summary-hint summary-hint-warn" *ngIf="!book.available">
              Ce livre est marqué comme emprunté. Vous pouvez le modifier ou le supprimer.
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="!loading && !notFound && !error && book" class="detail-actions">
        <div class="actions-left">
          <a [routerLink]="['/books']" class="btn btn-ghost">&larr; Retour à la liste</a>
        </div>
        <div class="actions-right">
          <button
            (click)="onDelete()"
            class="btn btn-danger"
            [disabled]="deleting"
          >
            <span *ngIf="deleting">Suppression…</span>
            <span *ngIf="!deleting">Supprimer</span>
          </button>
          <a
            [routerLink]="['/books', book.id, 'edit']"
            class="btn btn-primary"
          >
            Modifier ce livre
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .book-detail-container {
      width: 100%;
      font-size: 14px;
      color: #1f2937;
      background: transparent;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    * { border-radius: 0 !important; }
    .detail-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 16px;
      padding: 8px 0 4px 0;
      flex-wrap: wrap;
    }
    .back-link {
      display: inline-block;
      margin-bottom: 6px;
      font-size: 13px;
      color: #2563eb;
      font-weight: 500;
      border-bottom: 1px solid transparent;
    }
    .back-link:hover { border-bottom-color: #2563eb; }
    .detail-title {
      margin: 0 0 4px 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.01em;
    }
    .detail-subtitle {
      margin: 0;
      font-size: 13px;
      color: #64748b;
    }
    .header-status { display: flex; align-items: center; padding-top: 4px; }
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
    .empty-block-error {
      border-left-color: #dc2626;
      border-style: solid;
      background: #fef2f2;
      border-color: #fecaca;
    }
    .empty-symbol {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 48px;
      height: 48px;
      margin-bottom: 4px;
      background: #ef4444;
      color: #ffffff;
      font-weight: 800;
      font-size: 22px;
    }
    .empty-title {
      font-size: 17px;
      font-weight: 600;
      color: #334155;
    }
    .empty-block-error .empty-title { color: #7f1d1d; }
    .empty-text {
      max-width: 520px;
      font-size: 13px;
      color: #64748b;
      line-height: 1.6;
    }
    .empty-block-error .empty-text { color: #7f1d1d; }
    .empty-actions { margin-top: 12px; }
    .alert {
      padding: 14px 16px;
      border: 1px solid transparent;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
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
      font-size: 14px;
      margin-bottom: 2px;
    }
    .alert-text {
      font-size: 13px;
      color: #7f1d1d;
      flex: 1;
      min-width: 0;
    }
    .alert-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .detail-grid {
      display: grid;
      grid-template-columns: 1.6fr 1fr;
      gap: 16px;
    }
    .detail-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 3px solid #2563eb;
      display: flex;
      flex-direction: column;
    }
    .card-summary {
      border-top-color: #a78bfa;
    }
    .card-title {
      padding: 12px 18px;
      background: #f8fafc;
      border-bottom: 1px solid #e5e7eb;
      font-size: 12px;
      letter-spacing: 0.06em;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
    }
    .card-body { padding: 16px 18px; display: flex; flex-direction: column; }
    .info-row {
      display: grid;
      grid-template-columns: 170px 1fr;
      gap: 14px;
      padding: 10px 0;
      border-bottom: 1px solid #f1f5f9;
      align-items: center;
    }
    .info-row-last { border-bottom: none; }
    .info-label {
      font-size: 13px;
      font-weight: 600;
      color: #475569;
    }
    .info-value {
      font-size: 14px;
      color: #1f2937;
      line-height: 1.5;
    }
    .info-value-num {
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      color: #334155;
    }
    .info-value-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      color: #475569;
      padding: 2px 8px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      display: inline-flex;
    }
    .badge {
      display: inline-flex;
      align-items: center;
      padding: 4px 12px;
      font-size: 12px;
      font-weight: 600;
      border: 1px solid transparent;
      letter-spacing: 0;
      white-space: nowrap;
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
    .summary-stat {
      display: grid;
      grid-template-columns: 110px 1fr;
      gap: 10px;
      padding: 8px 0;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
    }
    .stat-label { color: #64748b; font-weight: 500; }
    .stat-value { color: #1f2937; }
    .summary-hint {
      margin-top: 14px;
      padding: 10px 12px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-left: 3px solid #2563eb;
      font-size: 12px;
      color: #1e3a8a;
      line-height: 1.5;
    }
    .summary-hint-warn {
      background: #fff7ed;
      border-color: #fed7aa;
      border-left-color: #ea580c;
      color: #7c2d12;
    }
    .detail-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
      padding: 0;
      margin-top: 4px;
    }
    .actions-left, .actions-right {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 16px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1f2937;
      font-size: 14px;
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
    .btn-danger {
      background: #ffffff;
      color: #b91c1c;
      border-color: #fecaca;
      font-weight: 500;
    }
    .btn-danger:hover:not(:disabled) {
      background: #fef2f2;
      border-color: #dc2626;
      color: #7f1d1d;
    }
    @media (max-width: 860px) {
      .detail-grid { grid-template-columns: 1fr; }
    }
    @media (max-width: 640px) {
      .detail-title { font-size: 19px; }
      .info-row { grid-template-columns: 1fr; gap: 4px; padding: 8px 0; }
      .card-body { padding: 14px 12px; }
      .card-title { padding: 10px 12px; }
      .summary-stat { grid-template-columns: 1fr; gap: 2px; }
    }
  `]
})
export class BookDetailComponent implements OnInit {
  bookId: number | null = null;
  book: Book | null = null;
  loading = false;
  deleting = false;
  notFound = false;
  error: string | null = null;

  private destroyRef = inject(DestroyRef);
  private cdr = inject(ChangeDetectorRef);

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookService: BookService
  ) {}

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    if (idParam) {
      this.bookId = +idParam;
      this.loadBook();
    }
  }

  loadBook(): void {
    this.loading = true;
    this.notFound = false;
    this.error = null;

    this.bookService.getBook(this.bookId!).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (data: Book) => {
        this.book = data;
      },
      error: (err: any) => {
        const status = err?.status ?? 0;
        if (status === 404) {
          this.notFound = true;
        } else if (status === 0) {
          this.error = 'Erreur réseau: Vérifiez que le backend est bien démarré sur le port 8080.';
        } else {
          this.error = 'Impossible de charger les détails du livre.';
        }
      }
    });
  }

  retry(): void {
    this.loadBook();
  }

  onDelete(): void {
    if (!confirm(`Êtes-vous absolument sûr de vouloir supprimer "${this.book?.title}" ? Cette action est irréversible.`)) {
      return;
    }

    this.deleting = true;
    this.bookService.deleteBook(this.bookId!).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.deleting = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: () => {
        this.router.navigate(['/books'], {
          queryParams: { deleted: this.bookId }
        });
      },
      error: (err: any) => {
        const status = err?.status ?? 0;
        if (status === 404) {
          this.notFound = true;
        } else {
          this.error = 'Erreur: Impossible de supprimer le livre. Réessayez plus tard.';
        }
      }
    });
  }
}
