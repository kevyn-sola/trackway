import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RoadmapService } from '../shared/services/roadmap.service';
import { Roadmap, RoadmapItem, RoadmapItemStatus, RoadmapItemCategory } from '../models/roadmap.model';

@Component({
  selector: 'app-shared-roadmap',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressBarModule, MatProgressSpinnerModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatCardModule, MatTooltipModule
  ],
  template: `
    @if (loading) {
      <div class="spinner-wrapper"><mat-spinner></mat-spinner></div>
    } @else if (error) {
      <div class="error-page">
        <mat-icon class="error-icon">error_outline</mat-icon>
        <h2>{{ error }}</h2>
        <p>Ce lien n'est plus valide ou a expire.</p>
      </div>
    } @else if (passwordRequired && !roadmap) {
      <div class="password-page">
        <mat-card class="password-card">
          <mat-card-content>
            <mat-icon class="lock-icon">lock</mat-icon>
            <h2>Roadmap protegee</h2>
            <p>Cette roadmap est protegee par un mot de passe.</p>
            @if (passwordError) {
              <p class="pw-error">{{ passwordError }}</p>
            }
            <mat-form-field appearance="outline" class="full-width">
              <mat-label>Mot de passe</mat-label>
              <input matInput type="password" [(ngModel)]="password"
                     (keydown.enter)="submitPassword()">
            </mat-form-field>
            <button mat-raised-button color="primary" (click)="submitPassword()" [disabled]="!password">
              Acceder
            </button>
          </mat-card-content>
        </mat-card>
      </div>
    } @else if (roadmap) {
      <div class="shared-page">
        <!-- Header -->
        <header class="shared-header">
          <div class="client-info">
            @if (roadmap.clientLogo) {
              <img [src]="roadmap.clientLogo" class="client-img" alt="" />
            } @else {
              <div class="client-avatar">{{ roadmap.clientName[0] }}</div>
            }
            <div>
              <h1>{{ roadmap.clientName }}</h1>
              @if (roadmap.description) {
                <p class="description">{{ roadmap.description }}</p>
              }
            </div>
          </div>
        </header>

        <!-- Filters -->
        @if (roadmap.items.length > 0) {
          <mat-card class="filters-card">
            <div class="filters-container">
              <mat-form-field appearance="outline" class="filter-field">
                <mat-label>Categorie</mat-label>
                <mat-select [(ngModel)]="selectedCategory" (selectionChange)="applyFilters()">
                  <mat-option [value]="null">Toutes les categories</mat-option>
                  <mat-option value="FONCTIONNALITE">Fonctionnalite</mat-option>
                  <mat-option value="AMELIORATION">Amelioration</mat-option>
                  <mat-option value="CORRECTIF">Correctif</mat-option>
                </mat-select>
              </mat-form-field>
              <mat-form-field appearance="outline" class="filter-field">
                <mat-label>Etat</mat-label>
                <mat-select [(ngModel)]="selectedStatus" (selectionChange)="applyFilters()">
                  <mat-option [value]="null">Tous les etats</mat-option>
                  <mat-option value="PLANIFIE">Planifie</mat-option>
                  <mat-option value="EN_COURS">En cours</mat-option>
                  <mat-option value="LIVRE">Livre</mat-option>
                </mat-select>
              </mat-form-field>
            </div>
          </mat-card>
        }

        <!-- Timeline -->
        <div class="timeline">
          @for (item of filteredItems; track item.id) {
            <div class="timeline-item">
              <div class="timeline-marker" [class]="'status-' + item.status.toLowerCase()"></div>
              <div class="timeline-content">
                <div class="item-header">
                  <h3>{{ item.title }}</h3>
                  <mat-chip-set>
                    <mat-chip [class]="'cat-' + item.category.toLowerCase()">
                      {{ categoryLabels[item.category] }}
                    </mat-chip>
                    <mat-chip [class]="'status-chip-' + item.status.toLowerCase()">
                      {{ statusLabels[item.status] }}
                    </mat-chip>
                  </mat-chip-set>
                </div>

                @if (item.description) {
                  <p class="item-desc">{{ item.description }}</p>
                }

                <div class="item-dates">
                  @if (item.startDate) {
                    <span><mat-icon class="small-icon">event</mat-icon> {{ item.startDate }}</span>
                  }
                  @if (item.startDate && item.endDate) {
                    <mat-icon class="small-icon">arrow_forward</mat-icon>
                  }
                  @if (item.endDate) {
                    <span>{{ item.endDate }}</span>
                  }
                </div>

                @if (item.totalTasks > 0) {
                  <div class="progress-section">
                    <div class="progress-label">
                      {{ item.completedTasks }}/{{ item.totalTasks }} taches terminees
                      ({{ item.progressPercent }}%)
                    </div>
                    <mat-progress-bar
                      mode="determinate"
                      [value]="item.progressPercent"
                      [color]="item.progressPercent === 100 ? 'accent' : 'primary'">
                    </mat-progress-bar>
                  </div>
                }
              </div>
            </div>
          } @empty {
            <div class="empty">
              <p>Aucun item dans cette roadmap.</p>
            </div>
          }
        </div>

        <footer class="shared-footer">
          <p>Roadmap partagee en lecture seule</p>
        </footer>
      </div>
    }
  `,
  styles: [`
    :host { display: block; min-height: 100vh; background: var(--bg-primary); }

    .spinner-wrapper { display: flex; justify-content: center; padding: 80px; }

    .error-page {
      display: flex; flex-direction: column; align-items: center;
      justify-content: center; min-height: 60vh; color: var(--text-secondary);
    }
    .error-icon { font-size: 64px; width: 64px; height: 64px; color: var(--error); margin-bottom: 16px; }
    .error-page h2 { margin: 0 0 8px; }

    .password-page {
      display: flex; align-items: center; justify-content: center; min-height: 80vh;
      background-image: radial-gradient(ellipse at 50% 0%, rgba(139,92,246,0.08) 0%, transparent 60%);
    }
    .password-card { max-width: 400px; width: 100%; text-align: center; padding: 36px; }
    .lock-icon { font-size: 48px; width: 48px; height: 48px; color: var(--accent); margin-bottom: 16px; }
    .password-card h2 { margin: 0 0 8px; }
    .password-card p { color: var(--text-secondary); margin-bottom: 20px; }
    .pw-error { color: var(--error); font-size: 13px; }
    .full-width { width: 100%; }

    .shared-page { max-width: 900px; margin: 0 auto; padding: 40px 16px; }

    .shared-header {
      margin-bottom: 32px; padding-bottom: 24px;
      border-bottom: 1px solid var(--border-default);
    }

    .filters-card {
      margin-bottom: 32px;
      background: var(--bg-card) !important;
      border: 1px solid var(--border-default) !important;
      padding: 16px;
    }
    .filters-container {
      display: flex; gap: 12px; flex-wrap: wrap;
    }
    .filter-field { flex: 1; min-width: 200px; }
    .client-info { display: flex; align-items: center; gap: 16px; }
    .client-img {
      max-height: 64px; max-width: 220px; object-fit: contain; border-radius: 12px;
      background: rgba(255,255,255,0.9); padding: 6px 10px;
    }
    .client-avatar {
      width: 52px; height: 52px; border-radius: 14px;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      color: white; display: flex;
      align-items: center; justify-content: center; font-weight: 700; font-size: 24px;
    }
    .client-info h1 { margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.03em; }
    .description { margin: 4px 0 0; color: var(--text-muted); font-size: 14px; }

    .timeline { max-width: 900px; margin: 0 auto; }

    .timeline-item {
      display: flex; gap: 16px; margin-bottom: 8px;
      padding: 18px; border-radius: var(--radius-md);
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      transition: all var(--transition);
    }
    .timeline-item:hover { border-color: var(--border-hover); }

    .timeline-marker {
      width: 14px; height: 14px; border-radius: 50%; margin-top: 4px; flex-shrink: 0;
    }
    .timeline-marker.status-planifie { background: var(--text-muted); }
    .timeline-marker.status-en_cours { background: var(--info); box-shadow: 0 0 8px rgba(59,130,246,0.4); }
    .timeline-marker.status-livre { background: var(--success); box-shadow: 0 0 8px rgba(34,197,94,0.4); }

    .timeline-content { flex: 1; min-width: 0; }
    .item-header { display: flex; align-items: flex-start; gap: 8px; flex-wrap: wrap; }
    .item-header h3 { margin: 0; flex: 1; font-size: 14px; font-weight: 600; }

    .cat-fonctionnalite {
      --mdc-chip-elevated-container-color: rgba(59,130,246,0.12);
      --mdc-chip-label-text-color: #60a5fa;
    }
    .cat-amelioration {
      --mdc-chip-elevated-container-color: rgba(168,85,247,0.12);
      --mdc-chip-label-text-color: #c084fc;
    }
    .cat-correctif {
      --mdc-chip-elevated-container-color: rgba(245,158,11,0.12);
      --mdc-chip-label-text-color: #fbbf24;
    }
    .status-chip-planifie {
      --mdc-chip-elevated-container-color: rgba(113,113,122,0.15);
      --mdc-chip-label-text-color: #a1a1aa;
    }
    .status-chip-en_cours {
      --mdc-chip-elevated-container-color: rgba(59,130,246,0.12);
      --mdc-chip-label-text-color: #60a5fa;
    }
    .status-chip-livre {
      --mdc-chip-elevated-container-color: rgba(34,197,94,0.12);
      --mdc-chip-label-text-color: #4ade80;
    }

    .item-desc { color: var(--text-secondary); margin: 10px 0; line-height: 1.5; font-size: 13px; }
    .item-dates {
      display: flex; align-items: center; gap: 4px;
      color: var(--text-muted); font-size: 12px; margin: 8px 0;
    }
    .small-icon { font-size: 16px; width: 16px; height: 16px; }

    .progress-section { margin-top: 12px; }
    .progress-label { font-size: 12px; color: var(--text-muted); margin-bottom: 4px; }

    .empty { text-align: center; padding: 64px; color: var(--text-muted); font-size: 14px; }

    .shared-footer {
      text-align: center; margin-top: 48px; padding-top: 24px;
      border-top: 1px solid var(--border-subtle); color: var(--text-muted); font-size: 12px;
    }

    @media (max-width: 600px) {
      .shared-page { padding: 16px 8px; }
      .client-info { gap: 12px; }
      .client-info h1 { font-size: 22px; }
      .client-avatar { width: 44px; height: 44px; font-size: 20px; }
      .filters-container { flex-direction: column; }
      .filter-field { min-width: auto; }
      .timeline-item { padding: 14px; gap: 12px; }
      .item-header { flex-direction: column; }
    }
  `]
})
export class SharedRoadmapComponent implements OnInit {
  roadmap: Roadmap | null = null;
  filteredItems: RoadmapItem[] = [];
  loading = true;
  error: string | null = null;
  passwordRequired = false;
  password = '';
  passwordError: string | null = null;
  selectedCategory: RoadmapItemCategory | null = null;
  selectedStatus: RoadmapItemStatus | null = null;
  private token = '';

  categoryLabels: Record<string, string> = {
    FONCTIONNALITE: 'Fonctionnalite',
    AMELIORATION: 'Amelioration',
    CORRECTIF: 'Correctif'
  };
  statusLabels: Record<string, string> = {
    PLANIFIE: 'Planifie',
    EN_COURS: 'En cours',
    LIVRE: 'Livre'
  };

  constructor(
    private route: ActivatedRoute,
    private roadmapService: RoadmapService
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get('token') || '';
    this.loadSharedRoadmap();
  }

  loadSharedRoadmap(): void {
    this.loading = true;
    this.roadmapService.getSharedRoadmap(this.token).subscribe({
      next: (response) => {
        if (response.passwordRequired) {
          this.passwordRequired = true;
          this.loading = false;
        } else {
          this.roadmap = response;
          this.applyFilters();
          this.loading = false;
        }
      },
      error: (err) => {
        this.error = err.error?.error || 'Lien invalide';
        this.loading = false;
      }
    });
  }

  submitPassword(): void {
    this.passwordError = null;
    this.roadmapService.accessSharedRoadmap(this.token, this.password).subscribe({
      next: (roadmap) => {
        this.roadmap = roadmap;
        this.applyFilters();
        this.passwordRequired = false;
      },
      error: (err) => {
        this.passwordError = err.error?.error || 'Mot de passe incorrect';
      }
    });
  }

  applyFilters(): void {
    if (!this.roadmap) return;
    this.filteredItems = this.roadmap.items.filter(item => {
      const matchCategory = !this.selectedCategory || item.category === this.selectedCategory;
      const matchStatus = !this.selectedStatus || item.status === this.selectedStatus;
      return matchCategory && matchStatus;
    });
  }
}
