import { Component, OnInit, ChangeDetectorRef, DestroyRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { Observable, finalize } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BookService } from '../../services/book.service';
import { Book } from '../../models/book';

@Component({
  selector: 'app-book-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="book-form-container">
      <div class="form-header">
        <div>
          <a [routerLink]="['/books']" class="back-link">&larr; Retour au catalogue</a>
          <h1 class="form-title">
            {{ isEditMode ? 'Modifier le livre' : 'Ajouter un nouveau livre' }}
          </h1>
          <p class="form-subtitle">
            <ng-container *ngIf="isEditMode">
              Modification de l'enregistrement #{{ bookId }} · Les champs marqués d'un astérisque (*) sont obligatoires.
            </ng-container>
            <ng-container *ngIf="!isEditMode">
              Créez un nouvel enregistrement dans la bibliothèque. Remplissez les champs ci-dessous puis validez.
            </ng-container>
          </p>
        </div>
        <div class="form-header-chip" *ngIf="!loading && !notFound">
          <span class="chip-icon">{{ isEditMode ? '✎' : '+' }}</span>
          <span class="chip-label">{{ isEditMode ? 'Mode édition' : 'Nouvel enregistrement' }}</span>
        </div>
      </div>

      <div *ngIf="loading" class="loading-block">
        <div class="loading-spinner"></div>
        <span>Chargement des données du livre…</span>
      </div>

      <div *ngIf="notFound" class="empty-block empty-block-error">
        <div class="empty-symbol">!</div>
        <div class="empty-title">Livre introuvable</div>
        <div class="empty-text">
          L'enregistrement #{{ bookId }} n'existe pas. Il a peut-être été supprimé.
        </div>
        <div class="empty-actions">
          <a [routerLink]="['/books']" class="btn btn-primary">Retour au catalogue</a>
        </div>
      </div>

      <form *ngIf="!loading && !notFound" (ngSubmit)="onSubmit()" #form="ngForm" class="book-form" novalidate>
        <div *ngIf="error" class="alert alert-error">
          <span class="alert-title">Impossible d'enregistrer</span>
          <span class="alert-text">{{ error }}</span>
        </div>

        <div class="form-card">
          <div class="card-title">Informations du livre</div>
          <div class="card-body">
            <div class="field-row">
              <label class="field-label" for="title">
                <span class="field-name">Titre</span>
                <span class="required-mark">*</span>
              </label>
              <div class="field-wrap">
                <input
                  type="text"
                  id="title"
                  name="title"
                  [(ngModel)]="formData.title"
                  #titleField="ngModel"
                  required
                  minlength="2"
                  class="form-field"
                  [class.field-invalid]="titleField.invalid && (titleField.dirty || submitted)"
                  placeholder="Titre du livre"
                />
                <div *ngIf="titleField.invalid && (titleField.dirty || submitted)" class="field-error">
                  <span *ngIf="titleField.errors?.['required']">Le titre est obligatoire.</span>
                  <span *ngIf="titleField.errors?.['minlength']">Le titre doit contenir au moins 2 caractères.</span>
                </div>
              </div>
            </div>

            <div class="field-row">
              <label class="field-label" for="author">
                <span class="field-name">Auteur</span>
                <span class="required-mark">*</span>
              </label>
              <div class="field-wrap">
                <input
                  type="text"
                  id="author"
                  name="author"
                  [(ngModel)]="formData.author"
                  #authorField="ngModel"
                  required
                  minlength="2"
                  class="form-field"
                  [class.field-invalid]="authorField.invalid && (authorField.dirty || submitted)"
                  placeholder="Nom de l'auteur"
                />
                <div *ngIf="authorField.invalid && (authorField.dirty || submitted)" class="field-error">
                  <span *ngIf="authorField.errors?.['required']">L'auteur est obligatoire.</span>
                  <span *ngIf="authorField.errors?.['minlength']">Le nom de l'auteur doit contenir au moins 2 caractères.</span>
                </div>
              </div>
            </div>

            <div class="field-row">
              <label class="field-label" for="isbn">
                <span class="field-name">ISBN <span class="field-hint">(clé unique)</span></span>
                <span class="required-mark">*</span>
              </label>
              <div class="field-wrap">
                <input
                  type="text"
                  id="isbn"
                  name="isbn"
                  [(ngModel)]="formData.isbn"
                  #isbnField="ngModel"
                  required
                  class="form-field form-field-code"
                  [class.field-invalid]="isbnField.invalid && (isbnField.dirty || submitted)"
                  placeholder="Ex: 978-2-07-061275-8"
                />
                <div *ngIf="isbnField.invalid && (isbnField.dirty || submitted)" class="field-error">
                  <span *ngIf="isbnField.errors?.['required']">L'ISBN est obligatoire.</span>
                </div>
                <div class="field-help">
                  L'ISBN doit être unique dans la base de données.
                </div>
              </div>
            </div>

            <div class="field-row">
              <label class="field-label" for="publicationYear">
                <span class="field-name">Année de publication</span>
                <span class="required-mark">*</span>
              </label>
              <div class="field-wrap">
                <input
                  type="number"
                  id="publicationYear"
                  name="publicationYear"
                  [(ngModel)]="formData.publicationYear"
                  #yearField="ngModel"
                  required
                  min="1000"
                  max="2999"
                  class="form-field form-field-num"
                  [class.field-invalid]="yearField.invalid && (yearField.dirty || submitted)"
                  placeholder="ex: 1984"
                />
                <div *ngIf="yearField.invalid && (yearField.dirty || submitted)" class="field-error">
                  <span *ngIf="yearField.errors?.['required']">L'année est obligatoire.</span>
                  <span *ngIf="yearField.errors?.['min'] || yearField.errors?.['max']">
                    L'année doit être comprise entre 1000 et 2999.
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="form-card form-card-soft">
          <div class="card-title">Options</div>
          <div class="card-body">
            <label class="boolean-row">
              <input
                type="checkbox"
                name="available"
                [(ngModel)]="formData.available"
                class="boolean-check"
              />
              <div class="boolean-content">
                <div class="boolean-title">
                  Ce livre est disponible
                  <span
                    class="boolean-badge"
                    [class.badge-ok]="formData.available"
                    [class.badge-off]="!formData.available"
                  >
                    {{ formData.available ? 'Disponible' : 'Emprunté' }}
                  </span>
                </div>
                <div class="boolean-desc">
                  Cochez cette case si le livre est actuellement en stock et peut être emprunté.
                  Décochez-la si le livre est actuellement sorti.
                </div>
              </div>
            </label>
          </div>
        </div>

        <div class="form-submit-bar">
          <div class="submit-hint">
            <span class="required-mark">*</span> Champs obligatoires
          </div>
          <div class="submit-buttons">
            <a [routerLink]="['/books']" class="btn btn-ghost">
              Annuler
            </a>
            <button
              type="submit"
              class="btn btn-primary"
              [disabled]="saving"
            >
              <span *ngIf="saving" class="saving-indicator">
                <span class="mini-spinner"></span>
                Enregistrement…
              </span>
              <span *ngIf="!saving && isEditMode">Enregistrer les modifications</span>
              <span *ngIf="!saving && !isEditMode">Créer le livre</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .book-form-container {
      width: 100%;
      font-size: 14px;
      color: #1f2937;
      background: transparent;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }
    * { border-radius: 0 !important; }
    .form-header {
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
    .form-title {
      margin: 0 0 4px 0;
      font-size: 22px;
      font-weight: 700;
      color: #0f172a;
      letter-spacing: -0.01em;
    }
    .form-subtitle {
      margin: 0;
      font-size: 13px;
      color: #64748b;
      max-width: 640px;
      line-height: 1.5;
    }
    .form-header-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 14px;
      background: #eff6ff;
      border: 1px solid #bfdbfe;
      border-left: 3px solid #2563eb;
      font-size: 12px;
      font-weight: 600;
      color: #1d4ed8;
      white-space: nowrap;
    }
    .chip-icon { line-height: 1; }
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
    .empty-title { font-size: 17px; font-weight: 600; color: #334155; }
    .empty-block-error .empty-title { color: #7f1d1d; }
    .empty-text {
      max-width: 520px;
      font-size: 13px;
      color: #64748b;
      line-height: 1.6;
    }
    .empty-block-error .empty-text { color: #7f1d1d; }
    .empty-actions { margin-top: 12px; }
    .book-form { display: flex; flex-direction: column; gap: 16px; }
    .alert {
      padding: 14px 16px;
      border: 1px solid transparent;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .alert-error {
      background: #fef2f2;
      border-color: #fecaca;
      border-left: 3px solid #dc2626;
    }
    .alert-title { font-weight: 600; color: #991b1b; font-size: 14px; }
    .alert-text { font-size: 13px; color: #7f1d1d; }
    .form-card {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 3px solid #2563eb;
      display: flex;
      flex-direction: column;
    }
    .form-card-soft { border-top-color: #a78bfa; }
    .card-title {
      padding: 12px 20px;
      background: #f8fafc;
      border-bottom: 1px solid #e5e7eb;
      font-size: 12px;
      letter-spacing: 0.06em;
      font-weight: 700;
      text-transform: uppercase;
      color: #475569;
    }
    .card-body { padding: 18px 20px; display: flex; flex-direction: column; gap: 14px; }
    .field-row {
      display: grid;
      grid-template-columns: 220px 1fr;
      gap: 16px;
      align-items: start;
    }
    .field-label {
      display: flex;
      align-items: flex-start;
      justify-content: flex-end;
      gap: 4px;
      padding: 9px 0;
      text-align: right;
      font-size: 14px;
      line-height: 1.4;
    }
    .field-name { font-weight: 600; color: #1f2937; }
    .field-hint {
      font-weight: 400;
      color: #64748b;
      font-size: 12px;
    }
    .required-mark {
      color: #dc2626;
      font-weight: 700;
      line-height: 1;
      margin-top: 2px;
    }
    .field-wrap {
      display: flex;
      flex-direction: column;
      gap: 4px;
      max-width: 520px;
    }
    .form-field {
      width: 100%;
      padding: 8px 10px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #0f172a;
      font-size: 14px;
      line-height: 1.5;
      outline: none;
      transition: border-color 0.08s linear, box-shadow 0.08s linear, background 0.08s linear;
    }
    .form-field::placeholder {
      color: #94a3b8;
      font-weight: 400;
    }
    .form-field:focus {
      border-color: #2563eb;
      box-shadow: inset 0 0 0 2px #dbeafe;
    }
    .form-field-code {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 13px;
      letter-spacing: 0.02em;
    }
    .form-field-num { width: 180px; }
    .field-invalid {
      border-color: #dc2626;
      background: #fef2f2;
      box-shadow: inset 0 0 0 2px #fee2e2;
    }
    .field-invalid:focus {
      border-color: #b91c1c;
      box-shadow: inset 0 0 0 2px #fecaca;
    }
    .field-error {
      font-size: 12px;
      color: #b91c1c;
      font-weight: 500;
      padding: 2px 2px 0 2px;
    }
    .field-help {
      font-size: 12px;
      color: #64748b;
      padding: 2px 2px 0 2px;
    }
    .boolean-row {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 14px;
      align-items: flex-start;
      cursor: pointer;
      padding: 12px 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
    }
    .boolean-check {
      width: 18px;
      height: 18px;
      margin: 2px 0 0 0;
      cursor: pointer;
    }
    .boolean-content { display: flex; flex-direction: column; gap: 6px; }
    .boolean-title {
      font-size: 14px;
      font-weight: 600;
      color: #0f172a;
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }
    .boolean-badge {
      display: inline-flex;
      align-items: center;
      padding: 2px 10px;
      font-size: 11px;
      font-weight: 700;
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
    .boolean-desc {
      font-size: 12px;
      color: #64748b;
      line-height: 1.55;
    }
    .form-submit-bar {
      background: #ffffff;
      border: 1px solid #e5e7eb;
      border-top: 2px solid #e2e8f0;
      padding: 14px 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 14px;
      flex-wrap: wrap;
    }
    .submit-hint {
      font-size: 12px;
      color: #64748b;
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .submit-buttons {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      justify-content: flex-end;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      padding: 9px 18px;
      border: 1px solid #cbd5e1;
      background: #ffffff;
      color: #1f2937;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: background 0.08s linear, border-color 0.08s linear, color 0.08s linear;
      white-space: nowrap;
      text-decoration: none;
      line-height: 1.4;
    }
    .btn:hover:not(:disabled) {
      background: #f8fafc;
      border-color: #94a3b8;
    }
    .btn:disabled {
      opacity: 0.55;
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
    .saving-indicator {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .mini-spinner {
      width: 14px;
      height: 14px;
      border: 2px solid #bfdbfe;
      border-top-color: #ffffff;
      animation: spin 0.7s linear infinite;
    }
    @media (max-width: 800px) {
      .field-row { grid-template-columns: 1fr; gap: 6px; }
      .field-label {
        text-align: left;
        justify-content: flex-start;
        padding: 0;
      }
    }
    @media (max-width: 640px) {
      .form-title { font-size: 19px; }
      .card-body { padding: 14px 12px; }
      .card-title { padding: 10px 12px; }
      .form-field-num { width: 100%; }
      .form-submit-bar { padding: 12px; }
      .submit-buttons { width: 100%; flex-direction: column-reverse; }
      .submit-buttons .btn { width: 100%; }
    }
  `]
})
export class BookFormComponent implements OnInit {
  isEditMode = false;
  bookId: number | null = null;
  loading = false;
  saving = false;
  submitted = false;
  notFound = false;
  error: string | null = null;

  formData: Book = {
    title: '',
    author: '',
    isbn: '',
    publicationYear: new Date().getFullYear(),
    available: true
  };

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
      this.isEditMode = true;
      this.loadBook();
    }
  }

  loadBook(): void {
    this.loading = true;
    this.notFound = false;

    this.bookService.getBook(this.bookId!).pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.loading = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (book: Book) => {
        this.formData = { ...book };
      },
      error: (err: any) => {
        const status = err?.status ?? 0;
        if (status === 404) {
          this.notFound = true;
        } else if (status === 0) {
          this.error = 'Erreur réseau: Impossible de contacter le backend sur le port 8080.';
        } else {
          this.error = 'Erreur serveur: Impossible de charger les données du livre.';
        }
      }
    });
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = null;

    if (!this.isFormValid()) {
      return;
    }

    this.saving = true;

    const payload: Book = {
      title: this.formData.title.trim(),
      author: this.formData.author.trim(),
      isbn: this.formData.isbn.trim(),
      publicationYear: this.formData.publicationYear,
      available: this.formData.available
    };

    const request$: Observable<Book> = this.isEditMode
      ? this.bookService.updateBook(this.bookId!, payload)
      : this.bookService.createBook(payload);

    request$.pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => {
        this.saving = false;
        this.cdr.markForCheck();
      })
    ).subscribe({
      next: (savedBook: Book) => {
        if (savedBook && savedBook.id != null) {
          this.router.navigate(['/books', savedBook.id]);
        } else {
          this.router.navigate(['/books']);
        }
      },
      error: (err: any) => {
        const status = err?.status ?? 0;
        if (status === 400) {
          this.error = 'Erreur de validation: Vérifiez que l\'ISBN est unique.';
        } else if (status === 404) {
          this.notFound = true;
        } else if (status === 0) {
          this.error = 'Erreur réseau: Le livre a peut-être été sauvegardé mais on ne peut pas en être sûr. Vérifiez le catalogue.';
        } else {
          this.error = 'Erreur serveur: Impossible de sauvegarder le livre. Vérifiez que le backend est démarré.';
        }
      }
    });
  }

  isFormValid(): boolean {
    return Boolean(
      this.formData.title &&
      this.formData.title.trim().length >= 2 &&
      this.formData.author &&
      this.formData.author.trim().length >= 2 &&
      this.formData.isbn &&
      this.formData.isbn.trim().length > 0 &&
      this.formData.publicationYear >= 1000 &&
      this.formData.publicationYear <= 2999
    );
  }
}
