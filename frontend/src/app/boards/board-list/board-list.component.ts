import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatMenuModule } from '@angular/material/menu';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { BoardService } from '../../shared/services/board.service';
import { Board, BoardRequest } from '../../models/board.model';
import { BoardEditDialogComponent } from '../board-edit-dialog/board-edit-dialog.component';

@Component({
  selector: 'app-board-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatMenuModule, MatCheckboxModule,
    MatSelectModule, MatAutocompleteModule
  ],
  template: `
    <div class="board-list-container">
      <div class="header">
        <h2>Mes Boards</h2>
        <button mat-raised-button color="primary" (click)="showCreate = !showCreate">
          <mat-icon>add</mat-icon> Nouveau board
        </button>
      </div>

      @if (showCreate) {
        <mat-card class="create-card">
          <form [formGroup]="form" (ngSubmit)="onCreate()">
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Nom du board</mat-label>
              <input matInput formControlName="name" />
            </mat-form-field>
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Description</mat-label>
              <textarea matInput formControlName="description" rows="2"></textarea>
            </mat-form-field>
            <div class="form-row">
              <mat-form-field appearance="outline" class="flex-field">
                <mat-label>Categorie (optionnel)</mat-label>
                <input matInput formControlName="category" [matAutocomplete]="catAuto" />
                <mat-autocomplete #catAuto="matAutocomplete">
                  @for (cat of existingCategories; track cat) {
                    <mat-option [value]="cat">{{ cat }}</mat-option>
                  }
                </mat-autocomplete>
              </mat-form-field>
              <mat-form-field appearance="outline" class="flex-field">
                <mat-label>URL logo / image (optionnel)</mat-label>
                <input matInput formControlName="logo" />
              </mat-form-field>
            </div>
            <mat-checkbox formControlName="createRoadmap" color="primary">
              Creer une roadmap client associee
            </mat-checkbox>
            @if (form.get('createRoadmap')?.value) {
              <mat-form-field appearance="outline" class="full-width roadmap-field">
                <mat-label>Nom du client</mat-label>
                <input matInput formControlName="clientName" />
              </mat-form-field>
              <mat-form-field appearance="outline" class="full-width">
                <mat-label>Description de la roadmap</mat-label>
                <textarea matInput formControlName="roadmapDescription" rows="2"></textarea>
              </mat-form-field>
            }
            <div class="actions">
              <button mat-button type="button" (click)="showCreate = false">Annuler</button>
              <button mat-raised-button color="primary" type="submit" [disabled]="form.invalid">Creer</button>
            </div>
          </form>
        </mat-card>
      }

      @if (loading) {
        <div class="spinner-wrapper">
          <mat-spinner></mat-spinner>
        </div>
      } @else if (groupedBoards.length === 0) {
        <p class="empty">Aucun board. Creez-en un pour commencer !</p>
      } @else {
        @for (group of groupedBoards; track group.category) {
          <div class="category-group">
            <div class="category-header">
              <span class="category-label">{{ group.category }}</span>
              <span class="category-count">{{ group.boards.length }}</span>
            </div>
            <div class="boards-grid">
              @for (board of group.boards; track board.id) {
                <mat-card class="board-card" (click)="openBoard(board)">
                  @if (board.logo) {
                    <div class="card-image-wrapper">
                      <img [src]="board.logo" class="card-image" alt="" />
                    </div>
                  }
                  <mat-card-header>
                    <mat-card-title>
                      {{ board.name }}
                      <span class="count-badge" title="Nombre de taches">{{ board.taskCount ?? 0 }}</span>
                    </mat-card-title>
                    <span class="spacer"></span>
                    <button mat-icon-button [matMenuTriggerFor]="boardMenu" (click)="$event.stopPropagation()">
                      <mat-icon>more_vert</mat-icon>
                    </button>
                    <mat-menu #boardMenu="matMenu">
                      <button mat-menu-item (click)="onEdit(board)">
                        <mat-icon>edit</mat-icon> Modifier
                      </button>
                      <button mat-menu-item (click)="onDelete(board)">
                        <mat-icon color="warn">delete</mat-icon> Supprimer
                      </button>
                    </mat-menu>
                  </mat-card-header>
                  <mat-card-content>
                    <p>{{ board.description || 'Aucune description' }}</p>
                    <small class="owner">Par {{ board.owner?.firstName }} {{ board.owner?.lastName }}</small>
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
    .board-list-container { max-width: 960px; margin: 0 auto; }
    .header {
      display: flex; align-items: center; justify-content: space-between;
      margin-bottom: 28px;
      h2 { font-size: 22px; font-weight: 600; letter-spacing: -0.02em; margin: 0; }
    }
    .create-card {
      padding: 20px; margin-bottom: 24px;
      background: var(--bg-card) !important;
      border: 1px solid var(--border-default) !important;
    }
    .full-width { width: 100%; }
    .form-row { display: flex; gap: 12px; }
    .flex-field { flex: 1; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
    .roadmap-field { margin-top: 12px; }
    mat-checkbox { margin-bottom: 8px; }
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
    .boards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 14px; }
    .board-card {
      cursor: pointer; transition: all var(--transition);
      background: var(--bg-card) !important;
      border: 1px solid var(--border-subtle) !important;
    }
    .board-card:hover {
      border-color: var(--border-hover) !important;
      transform: translateY(-1px);
    }
    .card-image-wrapper {
      width: 100%; padding: 14px 14px 0; box-sizing: border-box;
      background: rgba(255,255,255,0.92); border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    }
    .card-image {
      width: 100%; height: 80px; object-fit: contain;
      border-radius: var(--radius-md);
    }
    mat-card-header { display: flex; align-items: center; }
    mat-card-title { display: inline-flex; align-items: center; gap: 8px; }
    .count-badge {
      font-size: 11px; font-weight: 600; line-height: 1;
      padding: 2px 8px; border-radius: 10px;
      background: var(--accent-subtle); color: var(--accent);
    }
    .spacer { flex: 1; }
    .owner { color: var(--text-muted); font-size: 12px; }
    mat-card-content p { color: var(--text-secondary); font-size: 13px; margin: 4px 0 8px; }
    .spinner-wrapper { display: flex; justify-content: center; padding: 48px; }
    .empty { text-align: center; color: var(--text-muted); padding: 64px; font-size: 14px; }

    @media (max-width: 768px) {
      .header { flex-direction: column; align-items: stretch; gap: 12px;
        h2 { font-size: 18px; }
      }
      .form-row { flex-direction: column; gap: 0; }
      .boards-grid { grid-template-columns: 1fr; }
    }
  `]
})
export class BoardListComponent implements OnInit {
  boards: Board[] = [];
  groupedBoards: { category: string; boards: Board[] }[] = [];
  existingCategories: string[] = [];
  loading = true;
  showCreate = false;
  form: FormGroup;

  constructor(
    private boardService: BoardService,
    private fb: FormBuilder,
    private router: Router,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {
    this.form = this.fb.group({
      name: ['', Validators.required],
      description: [''],
      category: [''],
      logo: [''],
      createRoadmap: [false],
      clientName: [''],
      roadmapDescription: ['']
    });
  }

  ngOnInit(): void {
    this.loadBoards();
  }

  loadBoards(): void {
    this.loading = true;
    this.boardService.getBoards().subscribe({
      next: (boards) => {
        this.boards = boards;
        this.buildGroups();
        this.loading = false;
      },
      error: () => { this.loading = false; }
    });
  }

  private buildGroups(): void {
    // Extract unique categories for autocomplete
    this.existingCategories = [...new Set(
      this.boards.map(b => b.category).filter((c): c is string => !!c)
    )].sort();

    // Group by category, sorted alphabetically. Uncategorized last.
    const map = new Map<string, Board[]>();
    for (const board of this.boards) {
      const cat = board.category?.trim() || '';
      if (!map.has(cat)) map.set(cat, []);
      map.get(cat)!.push(board);
    }

    // Sort boards within each group alphabetically
    for (const boards of map.values()) {
      boards.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    }

    // Sort groups: named categories alphabetically first, uncategorized last
    const sorted = [...map.entries()].sort((a, b) => {
      if (!a[0] && b[0]) return 1;
      if (a[0] && !b[0]) return -1;
      return a[0].localeCompare(b[0], 'fr');
    });

    this.groupedBoards = sorted.map(([cat, boards]) => ({
      category: cat || 'Sans categorie',
      boards
    }));
  }

  onCreate(): void {
    if (this.form.invalid) return;
    const { name, description, category, logo, createRoadmap, clientName, roadmapDescription } = this.form.value;
    const boardLogo = logo?.trim() || undefined;
    const boardCategory = category?.trim() || undefined;

    const request: BoardRequest = { name, description, logo: boardLogo, category: boardCategory };
    if (createRoadmap) {
      request.createLinkedRoadmap = true;
      request.clientName = clientName?.trim() || name;
      request.roadmapDescription = roadmapDescription?.trim() || description;
    }

    this.boardService.createBoard(request).subscribe({
      next: (board) => {
        this.boards.push(board);
        this.buildGroups();
        this.showCreate = false;
        this.form.reset();
        const msg = createRoadmap ? 'Board et roadmap lies crees' : 'Board cree';
        this.snackBar.open(msg, 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Erreur lors de la creation', 'Fermer', { duration: 3000 })
    });
  }

  onEdit(board: Board): void {
    const ref = this.dialog.open(BoardEditDialogComponent, {
      width: '520px',
      data: { board, existingCategories: this.existingCategories }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        const idx = this.boards.findIndex(b => b.id === board.id);
        if (idx !== -1) {
          this.boards[idx] = { ...this.boards[idx], ...result };
          this.buildGroups();
        }
      }
    });
  }

  openBoard(board: Board): void {
    this.router.navigate(['/boards', board.id]);
  }

  onDelete(board: Board): void {
    if (!confirm(`Supprimer le board "${board.name}" ?`)) return;
    this.boardService.deleteBoard(board.id).subscribe({
      next: () => {
        this.boards = this.boards.filter(b => b.id !== board.id);
        this.buildGroups();
        this.snackBar.open('Board supprime', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Erreur lors de la suppression', 'Fermer', { duration: 3000 })
    });
  }
}
