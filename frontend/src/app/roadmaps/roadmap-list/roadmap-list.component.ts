import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { RoadmapService } from '../../shared/services/roadmap.service';
import { Roadmap } from '../../models/roadmap.model';
import { RoadmapEditDialogComponent } from '../roadmap-edit-dialog/roadmap-edit-dialog.component';

@Component({
  selector: 'app-roadmap-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatProgressSpinnerModule, MatSnackBarModule, MatMenuModule, MatDialogModule,
    MatSelectModule, MatAutocompleteModule
  ],
  template: `
    <div class="container">
      <div class="header">
        <h2>Roadmaps Client</h2>
        <button mat-raised-button color="primary" (click)="showCreate = !showCreate">
          <mat-icon>add</mat-icon> Nouvelle roadmap
        </button>
      </div>

      @if (showCreate) {
        <mat-card class="create-card">
          <form [formGroup]="form" (ngSubmit)="onCreate()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Nom du client</mat-label>
              <input matInput formControlName="clientName" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Description</mat-label>
              <textarea matInput formControlName="description" rows="2"></textarea>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Categorie (optionnel)</mat-label>
              <input matInput formControlName="category" [matAutocomplete]="catAuto" />
              <mat-autocomplete #catAuto="matAutocomplete">
                @for (cat of existingCategories; track cat) {
                  <mat-option [value]="cat">{{ cat }}</mat-option>
                }
              </mat-autocomplete>
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>URL logo client (optionnel)</mat-label>
              <input matInput formControlName="clientLogo" />
            </mat-form-field>
            <div class="actions">
              <button mat-button type="button" (click)="showCreate = false">Annuler</button>
              <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid">Creer</button>
            </div>
          </form>
        </mat-card>
      }

      <!-- Filters -->
      @if (!loading && roadmaps.length > 0) {
        <mat-card class="filters-card">
          <div class="filters-container">
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Rechercher par client</mat-label>
              <input matInput (input)="onSearchChange($event)" placeholder="Nom du client..." />
              <mat-icon matSuffix>search</mat-icon>
            </mat-form-field>
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Categorie</mat-label>
              <mat-select (selectionChange)="onCategoryChange($event)">
                <mat-option [value]="null">Toutes les categories</mat-option>
                @for (cat of existingCategories; track cat) {
                  <mat-option [value]="cat">{{ cat }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="filter-field">
              <mat-label>Board lie</mat-label>
              <mat-select (selectionChange)="onBoardChange($event)">
                <mat-option [value]="null">Tous les boards</mat-option>
                @for (board of linkedBoards; track board) {
                  <mat-option [value]="board">{{ board }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          </div>
        </mat-card>
      }

      @if (loading) {
        <div class="spinner-wrapper"><mat-spinner></mat-spinner></div>
      } @else if (filteredGroupedRoadmaps.length === 0) {
        <p class="empty">Aucune roadmap. Creez-en une pour commencer !</p>
      } @else {
        @for (group of filteredGroupedRoadmaps; track group.category) {
          <div class="category-group">
            <div class="category-header">
              <span class="category-label">{{ group.category }}</span>
              <span class="category-count">{{ group.roadmaps.length }}</span>
            </div>
            <div class="grid">
              @for (rm of group.roadmaps; track rm.id) {
                <mat-card class="rm-card" (click)="open(rm)">
                  @if (rm.clientLogo) {
                  <div class="card-image-wrapper">
                    <img [src]="rm.clientLogo" class="card-image" alt="" />
                  </div>
                }
                <mat-card-header>
                    @if (!rm.clientLogo) {
                      <div class="client-avatar">{{ rm.clientName[0] }}</div>
                    }
                    <mat-card-title>
                      {{ rm.clientName }}
                      <span class="count-badge" title="Nombre d'items">{{ rm.itemCount ?? 0 }}</span>
                    </mat-card-title>
                    <span class="spacer"></span>
                    <button mat-icon-button [matMenuTriggerFor]="menu" (click)="$event.stopPropagation()">
                      <mat-icon>more_vert</mat-icon>
                    </button>
                    <mat-menu #menu="matMenu">
                      <button mat-menu-item (click)="onEdit(rm)">
                        <mat-icon>edit</mat-icon> Modifier
                      </button>
                      <button mat-menu-item (click)="onDelete(rm)">
                        <mat-icon color="warn">delete</mat-icon> Supprimer
                      </button>
                    </mat-menu>
                  </mat-card-header>
                  <mat-card-content>
                    <p>{{ rm.description || 'Aucune description' }}</p>
                    @if (rm.linkedBoardName) {
                      <small class="linked-badge">
                        <mat-icon class="linked-icon">link</mat-icon> Lie a {{ rm.linkedBoardName }}
                      </small>
                    }
                  </mat-card-content>
                </mat-card>
              }
            </div>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .container { max-width: 960px; margin: 0 auto; }
    .header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 28px;
      h2 { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; margin: 0; }
    }
    .create-card { padding: 20px; margin-bottom: 24px; }
    .filters-card {
      padding: 16px; margin-bottom: 24px;
      background: var(--bg-card) !important;
      border: 1px solid var(--border-default) !important;
    }
    .filters-container {
      display: flex; gap: 12px; flex-wrap: wrap;
    }
    .filter-field { flex: 1; min-width: 200px; }
    .full-width { width: 100%; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
    .category-group { margin-bottom: 28px; }
    .category-header {
      display: flex; align-items: center; gap: 8px;
      margin-bottom: 12px; padding-bottom: 8px;
      border-bottom: 1px solid var(--border-subtle);
    }
    .category-label {
      font-size: 13px; font-weight: 600; text-transform: uppercase;
      letter-spacing: 0.05em; color: var(--text-secondary);
    }
    .category-count {
      font-size: 11px; font-weight: 500;
      padding: 1px 8px; border-radius: 10px;
      background: var(--accent-subtle); color: var(--accent);
    }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .rm-card {
      cursor: pointer; transition: all var(--transition);
      border: 1px solid var(--border-subtle) !important;
    }
    .rm-card:hover {
      border-color: var(--border-hover) !important;
      transform: translateY(-1px);
    }
    mat-card-header { display: flex; align-items: center; }
    mat-card-title { display: inline-flex; align-items: center; gap: 8px; }
    .count-badge {
      font-size: 11px; font-weight: 600; line-height: 1;
      padding: 2px 8px; border-radius: 10px;
      background: var(--accent-subtle); color: var(--accent);
    }
    .spacer { flex: 1; }
    .card-image-wrapper {
      width: 100%; padding: 14px 14px 0; box-sizing: border-box;
      background: rgba(255,255,255,0.92);
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    }
    .card-image {
      width: 100%; height: 80px; object-fit: contain;
      border-radius: var(--radius-md);
    }
    .client-avatar {
      width: 38px; height: 38px; border-radius: 10px; margin-right: 12px;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      color: white; display: flex;
      align-items: center; justify-content: center; font-weight: 700; font-size: 16px;
      order: -1;
    }
    mat-card-content p { color: var(--text-secondary); font-size: 13px; margin: 4px 0 0; }
    .linked-badge {
      display: inline-flex; align-items: center; gap: 4px;
      font-size: 11px; color: var(--accent); margin-top: 6px;
    }
    .linked-icon { font-size: 14px; width: 14px; height: 14px; }
    .spinner-wrapper { display: flex; justify-content: center; padding: 48px; }
    .empty { text-align: center; color: var(--text-muted); padding: 64px; font-size: 14px; }

    @media (max-width: 768px) {
      .header { flex-direction: column; align-items: stretch; gap: 12px;
        h2 { font-size: 18px; }
      }
      .filters-container { flex-direction: column; }
      .filter-field { min-width: auto; }
      .grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RoadmapListComponent implements OnInit {
  roadmaps: Roadmap[] = [];
  filteredGroupedRoadmaps: { category: string; roadmaps: Roadmap[] }[] = [];
  existingCategories: string[] = [];
  linkedBoards: string[] = [];
  loading = true;
  showCreate = false;
  form: FormGroup;
  searchTerm = '';
  selectedCategory: string | null = null;
  selectedBoard: string | null = null;

  constructor(
    private roadmapService: RoadmapService,
    private fb: FormBuilder,
    private router: Router,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.form = this.fb.group({
      clientName: ['', Validators.required],
      description: [''],
      category: [''],
      clientLogo: ['']
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.roadmapService.getRoadmaps().subscribe({
      next: (data) => {
        this.roadmaps = data;
        this.buildFilters();
        this.applyFilters();
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  private buildFilters(): void {
    this.existingCategories = [...new Set(
      this.roadmaps.map(r => r.category).filter((c): c is string => !!c)
    )].sort();

    this.linkedBoards = [...new Set(
      this.roadmaps.map(r => r.linkedBoardName).filter((b): b is string => !!b)
    )].sort();
  }

  private applyFilters(): void {
    let filtered = this.roadmaps.filter(rm => {
      const matchSearch = !this.searchTerm || rm.clientName.toLowerCase().includes(this.searchTerm.toLowerCase());
      const matchCategory = !this.selectedCategory || rm.category === this.selectedCategory;
      const matchBoard = !this.selectedBoard || rm.linkedBoardName === this.selectedBoard;
      return matchSearch && matchCategory && matchBoard;
    });

    const map = new Map<string, Roadmap[]>();
    for (const rm of filtered) {
      const cat = rm.category?.trim() || '';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(rm);
    }

    for (const rms of map.values()) {
      rms.sort((a, b) => a.clientName.localeCompare(b.clientName, 'fr'));
    }

    const sorted = [...map.entries()].sort((a, b) => {
      if (!a[0] && b[0]) return 1;
      if (a[0] && !b[0]) return -1;
      return a[0].localeCompare(b[0], 'fr');
    });

    this.filteredGroupedRoadmaps = sorted.map(([cat, rms]) => ({
      category: cat || 'Sans categorie',
      roadmaps: rms
    }));
  }

  onSearchChange(event: Event): void {
    this.searchTerm = (event.target as HTMLInputElement).value;
    this.applyFilters();
  }

  onCategoryChange(event: any): void {
    this.selectedCategory = event.value;
    this.applyFilters();
  }

  onBoardChange(event: any): void {
    this.selectedBoard = event.value;
    this.applyFilters();
  }

  onCreate(): void {
    if (this.form.invalid) return;
    const { clientName, description, category, clientLogo } = this.form.value;
    const logo = clientLogo?.trim() || undefined;
    const cat = category?.trim() || undefined;
    this.roadmapService.createRoadmap({ clientName, description, category: cat, clientLogo: logo }).subscribe({
      next: (rm) => {
        this.roadmaps.push(rm);
        this.buildFilters();
        this.applyFilters();
        this.showCreate = false;
        this.form.reset();
        this.snackBar.open('Roadmap creee', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }

  open(rm: Roadmap): void {
    this.router.navigate(['/roadmaps', rm.id]);
  }

  onEdit(rm: Roadmap): void {
    const ref = this.dialog.open(RoadmapEditDialogComponent, {
      width: '520px',
      data: { roadmap: rm, existingCategories: this.existingCategories }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        const idx = this.roadmaps.findIndex(r => r.id === rm.id);
        if (idx !== -1) {
          this.roadmaps[idx] = { ...this.roadmaps[idx], ...result };
          this.buildFilters();
          this.applyFilters();
        }
      }
    });
  }

  onDelete(rm: Roadmap): void {
    if (!confirm(`Supprimer la roadmap "${rm.clientName}" ?`)) return;
    this.roadmapService.deleteRoadmap(rm.id).subscribe({
      next: () => {
        this.roadmaps = this.roadmaps.filter(r => r.id !== rm.id);
        this.buildFilters();
        this.applyFilters();
        this.snackBar.open('Roadmap supprimee', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }
}
