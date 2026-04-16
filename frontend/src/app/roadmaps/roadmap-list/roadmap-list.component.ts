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
import { RoadmapService } from '../../shared/services/roadmap.service';
import { Roadmap } from '../../models/roadmap.model';
import { RoadmapEditDialogComponent } from '../roadmap-edit-dialog/roadmap-edit-dialog.component';

@Component({
  selector: 'app-roadmap-list',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatCardModule, MatButtonModule, MatIconModule, MatFormFieldModule,
    MatInputModule, MatProgressSpinnerModule, MatSnackBarModule, MatMenuModule, MatDialogModule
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

      @if (loading) {
        <div class="spinner-wrapper"><mat-spinner></mat-spinner></div>
      } @else {
        <div class="grid">
          @for (rm of roadmaps; track rm.id) {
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
          } @empty {
            <p class="empty">Aucune roadmap. Creez-en une pour commencer !</p>
          }
        </div>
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
    .full-width { width: 100%; }
    .actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 4px; }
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
      .grid { grid-template-columns: 1fr; }
    }
  `]
})
export class RoadmapListComponent implements OnInit {
  roadmaps: Roadmap[] = [];
  loading = true;
  showCreate = false;
  form: FormGroup;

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
      clientLogo: ['']
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    this.roadmapService.getRoadmaps().subscribe({
      next: (data) => { this.roadmaps = data.sort((a, b) => a.clientName.localeCompare(b.clientName)); this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  onCreate(): void {
    if (this.form.invalid) return;
    this.roadmapService.createRoadmap(this.form.value).subscribe({
      next: (rm) => {
        this.roadmaps.push(rm);
        this.roadmaps.sort((a, b) => a.clientName.localeCompare(b.clientName));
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
      data: { roadmap: rm }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        const idx = this.roadmaps.findIndex(r => r.id === rm.id);
        if (idx !== -1) {
          this.roadmaps[idx] = { ...this.roadmaps[idx], ...result };
          this.roadmaps.sort((a, b) => a.clientName.localeCompare(b.clientName));
        }
      }
    });
  }

  onDelete(rm: Roadmap): void {
    if (!confirm(`Supprimer la roadmap "${rm.clientName}" ?`)) return;
    this.roadmapService.deleteRoadmap(rm.id).subscribe({
      next: () => {
        this.roadmaps = this.roadmaps.filter(r => r.id !== rm.id);
        this.snackBar.open('Roadmap supprimee', 'OK', { duration: 2000 });
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }
}
