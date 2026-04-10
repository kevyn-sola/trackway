import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { RoadmapService } from '../../shared/services/roadmap.service';
import { SharedLink } from '../../models/roadmap.model';

@Component({
  selector: 'app-share-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatDialogModule, MatButtonModule, MatIconModule,
    MatFormFieldModule, MatInputModule,
    MatDatepickerModule, MatNativeDateModule,
    MatSnackBarModule, MatChipsModule, MatTooltipModule, MatDividerModule
  ],
  template: `
    <h2 mat-dialog-title>Partager la roadmap</h2>
    <mat-dialog-content>
      <!-- Formulaire de creation -->
      <div class="create-section">
        <h3>Generer un nouveau lien</h3>
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Date d'expiration (optionnel)</mat-label>
          <input matInput [matDatepicker]="picker" [(ngModel)]="expiresAt">
          <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
          <mat-datepicker #picker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Mot de passe (optionnel)</mat-label>
          <input matInput type="password" [(ngModel)]="password" placeholder="Laisser vide pour acces libre">
        </mat-form-field>

        <button mat-raised-button color="primary" (click)="createLink()" [disabled]="creating">
          <mat-icon>add_link</mat-icon> Generer le lien
        </button>
      </div>

      <mat-divider class="divider"></mat-divider>

      <!-- Liste des liens existants -->
      <div class="links-section">
        <h3>Liens actifs</h3>
        @if (loading) {
          <p class="hint">Chargement...</p>
        } @else if (links.length === 0) {
          <p class="hint">Aucun lien de partage pour cette roadmap.</p>
        } @else {
          @for (link of links; track link.id) {
            <div class="link-card" [class.revoked]="!link.active">
              <div class="link-info">
                <div class="link-url" (click)="copyLink(link)">
                  <mat-icon class="small-icon">link</mat-icon>
                  <span class="token">{{ getShareUrl(link) }}</span>
                  <mat-icon class="copy-icon" matTooltip="Copier le lien">content_copy</mat-icon>
                </div>
                <div class="link-meta">
                  @if (link.hasPassword) {
                    <mat-chip><mat-icon class="tiny-icon">lock</mat-icon> Protege</mat-chip>
                  }
                  @if (link.expiresAt) {
                    <mat-chip>
                      <mat-icon class="tiny-icon">schedule</mat-icon>
                      Expire le {{ link.expiresAt | date:'dd/MM/yyyy' }}
                    </mat-chip>
                  }
                  @if (!link.active) {
                    <mat-chip class="revoked-chip">Revoque</mat-chip>
                  }
                  <span class="created">Cree le {{ link.createdAt | date:'dd/MM/yyyy HH:mm' }}</span>
                </div>
              </div>
              <div class="link-actions">
                @if (link.active) {
                  <button mat-icon-button matTooltip="Revoquer" (click)="revokeLink(link)">
                    <mat-icon>block</mat-icon>
                  </button>
                }
                <button mat-icon-button matTooltip="Supprimer" color="warn" (click)="deleteLink(link)">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>
          }
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Fermer</button>
    </mat-dialog-actions>
  `,
  styles: [`
    mat-dialog-content { min-width: 500px; }
    .create-section h3, .links-section h3 { margin: 0 0 12px; font-size: 15px; color: #333; }
    .full-width { width: 100%; }
    .divider { margin: 20px 0; }

    .link-card {
      display: flex; align-items: flex-start; gap: 8px;
      padding: 12px; margin-bottom: 8px; border-radius: 8px;
      background: #f8f9fa; border: 1px solid #e0e0e0;
    }
    .link-card.revoked { opacity: 0.5; }
    .link-info { flex: 1; min-width: 0; }
    .link-url {
      display: flex; align-items: center; gap: 6px;
      cursor: pointer; padding: 4px 0;
    }
    .link-url:hover .copy-icon { opacity: 1; }
    .token {
      font-family: monospace; font-size: 13px;
      color: #1976d2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
    }
    .copy-icon { font-size: 16px; width: 16px; height: 16px; opacity: 0.3; transition: opacity 0.2s; }
    .small-icon { font-size: 18px; width: 18px; height: 18px; color: #666; }
    .tiny-icon { font-size: 14px; width: 14px; height: 14px; }
    .link-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
    .created { font-size: 12px; color: #999; }
    .revoked-chip { --mdc-chip-elevated-container-color: #ffcdd2; }
    .link-actions { display: flex; flex-direction: column; }
    .hint { color: #999; font-size: 14px; }
  `]
})
export class ShareDialogComponent implements OnInit {
  links: SharedLink[] = [];
  loading = true;
  creating = false;
  expiresAt: Date | null = null;
  password = '';

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { roadmapId: number },
    private dialogRef: MatDialogRef<ShareDialogComponent>,
    private roadmapService: RoadmapService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadLinks();
  }

  loadLinks(): void {
    this.loading = true;
    this.roadmapService.getSharedLinks(this.data.roadmapId).subscribe({
      next: (links) => { this.links = links; this.loading = false; },
      error: () => { this.loading = false; }
    });
  }

  createLink(): void {
    this.creating = true;
    const request: any = {};
    if (this.expiresAt) {
      request.expiresAt = this.expiresAt.toISOString();
    }
    if (this.password) {
      request.password = this.password;
    }

    this.roadmapService.createSharedLink(this.data.roadmapId, request).subscribe({
      next: (link) => {
        this.links.unshift(link);
        this.creating = false;
        this.expiresAt = null;
        this.password = '';
        this.copyLink(link);
        this.snackBar.open('Lien cree et copie dans le presse-papiers', 'Fermer', { duration: 3000 });
      },
      error: () => {
        this.creating = false;
        this.snackBar.open('Erreur lors de la creation du lien', 'Fermer', { duration: 3000 });
      }
    });
  }

  getShareUrl(link: SharedLink): string {
    return `${window.location.origin}/shared/${link.token}`;
  }

  copyLink(link: SharedLink): void {
    navigator.clipboard.writeText(this.getShareUrl(link));
  }

  revokeLink(link: SharedLink): void {
    this.roadmapService.revokeSharedLink(this.data.roadmapId, link.id).subscribe({
      next: () => {
        link.active = false;
        this.snackBar.open('Lien revoque', 'Fermer', { duration: 3000 });
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }

  deleteLink(link: SharedLink): void {
    this.roadmapService.deleteSharedLink(this.data.roadmapId, link.id).subscribe({
      next: () => {
        this.links = this.links.filter(l => l.id !== link.id);
        this.snackBar.open('Lien supprime', 'Fermer', { duration: 3000 });
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }
}
