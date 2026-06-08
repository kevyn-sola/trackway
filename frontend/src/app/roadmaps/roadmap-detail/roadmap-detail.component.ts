import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatMenuModule } from '@angular/material/menu';
import { RoadmapService } from '../../shared/services/roadmap.service';
import { Roadmap, RoadmapItem, RoadmapItemStatus } from '../../models/roadmap.model';
import { RoadmapItemDialogComponent } from '../roadmap-item-dialog/roadmap-item-dialog.component';
import { LinkTasksDialogComponent } from '../link-tasks-dialog/link-tasks-dialog.component';
import { ShareDialogComponent } from '../share-dialog/share-dialog.component';
import { RoadmapEditDialogComponent } from '../roadmap-edit-dialog/roadmap-edit-dialog.component';

@Component({
  selector: 'app-roadmap-detail',
  standalone: true,
  imports: [
    CommonModule, DragDropModule,
    MatButtonModule, MatIconModule, MatChipsModule,
    MatProgressBarModule, MatProgressSpinnerModule,
    MatSnackBarModule, MatDialogModule, MatTooltipModule, MatMenuModule
  ],
  template: `
    @if (loading) {
      <div class="spinner-wrapper"><mat-spinner></mat-spinner></div>
    } @else if (roadmap) {
      <div class="rm-header">
        <button mat-icon-button (click)="goBack()"><mat-icon>arrow_back</mat-icon></button>
        <div class="client-info">
          @if (roadmap.clientLogo) {
            <img [src]="roadmap.clientLogo" class="client-img" alt="" />
          } @else {
            <div class="client-avatar">{{ roadmap.clientName[0] }}</div>
          }
          <div>
            <h2>{{ roadmap.clientName }}</h2>
            @if (roadmap.description) {
              <p class="description">{{ roadmap.description }}</p>
            }
          </div>
        </div>
        <span class="spacer"></span>
        <button mat-stroked-button (click)="editRoadmap()">
          <mat-icon>edit</mat-icon> Modifier
        </button>
        <button mat-stroked-button (click)="openShare()">
          <mat-icon>share</mat-icon> Partager
        </button>
        <button mat-raised-button color="primary" (click)="addItem()">
          <mat-icon>add</mat-icon> Ajouter un item
        </button>
      </div>

      <!-- Timeline -->
      <div class="timeline" cdkDropList (cdkDropListDropped)="onReorder($event)">
        @for (item of roadmap.items; track item.id) {
          <div class="timeline-item" cdkDrag>
            <div class="timeline-marker" [class]="'status-' + item.status.toLowerCase()"></div>
            <div class="timeline-content">
              <div class="item-header">
                <div class="item-title-row">
                  <h3 (click)="editItem(item)">{{ item.title }}</h3>
                  <mat-chip-set>
                    <mat-chip [class]="'cat-' + item.category.toLowerCase()">
                      {{ categoryLabels[item.category] }}
                    </mat-chip>
                    <mat-chip [class]="'status-chip-' + item.status.toLowerCase()">
                      {{ statusLabels[item.status] }}
                    </mat-chip>
                  </mat-chip-set>
                </div>
                <button mat-icon-button [matMenuTriggerFor]="itemMenu" class="small-btn">
                  <mat-icon>more_vert</mat-icon>
                </button>
                <mat-menu #itemMenu="matMenu">
                  <button mat-menu-item (click)="editItem(item)">
                    <mat-icon>edit</mat-icon> Modifier
                  </button>
                  <button mat-menu-item (click)="openLinkTasks(item)">
                    <mat-icon>link</mat-icon> Lier des taches
                  </button>
                </mat-menu>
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

              <!-- Progression basee sur les taches liees -->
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
                  <div class="linked-tasks">
                    @for (task of item.linkedTasks; track task.id) {
                      <span class="linked-task" [matTooltip]="task.columnName">
                        {{ task.title }}
                        <mat-icon class="tiny-icon"
                          [class.done]="task.columnName === 'Termine'">
                          {{ task.columnName === 'Termine' ? 'check_circle' : 'radio_button_unchecked' }}
                        </mat-icon>
                      </span>
                    }
                  </div>
                </div>
              } @else {
                <div class="no-tasks">
                  <button mat-stroked-button (click)="openLinkTasks(item)">
                    <mat-icon>link</mat-icon> Lier des taches Kanban
                  </button>
                </div>
              }
            </div>
          </div>
        } @empty {
          <div class="empty">
            <p>Aucun item dans cette roadmap.</p>
            <button mat-raised-button color="primary" (click)="addItem()">
              <mat-icon>add</mat-icon> Ajouter le premier item
            </button>
          </div>
        }
      </div>
    }
  `,
  styles: [`
    .rm-header {
      display: flex; align-items: center; gap: 12px; margin-bottom: 32px;
    }
    .client-info { display: flex; align-items: center; gap: 14px; }
    .client-img {
      max-height: 56px; max-width: 180px; object-fit: contain;
      border-radius: var(--radius-md);
      background: rgba(255,255,255,0.9); padding: 6px 10px;
    }
    .client-avatar {
      width: 46px; height: 46px; border-radius: 12px;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      color: white; display: flex;
      align-items: center; justify-content: center; font-weight: 700; font-size: 20px;
    }
    .client-info h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    .description { margin: 4px 0 0; color: var(--text-muted); font-size: 13px; }
    .spacer { flex: 1; }
    .spinner-wrapper { display: flex; justify-content: center; padding: 48px; }

    .timeline { max-width: 800px; margin: 0 auto; }

    .timeline-item {
      display: flex; gap: 16px; margin-bottom: 8px;
      padding: 16px; border-radius: var(--radius-md);
      background: var(--bg-card);
      border: 1px solid var(--border-subtle);
      cursor: grab; transition: border-color var(--transition);
    }
    .timeline-item:hover {
      border-color: var(--border-hover);
    }
    .cdk-drag-preview {
      box-shadow: 0 8px 32px rgba(0,0,0,0.5);
      border-radius: var(--radius-md);
      border: 1px solid var(--accent) !important;
    }
    .cdk-drag-placeholder { opacity: 0.15; }
    .cdk-drag-animating { transition: transform 0ms !important; }

    .timeline-marker {
      width: 14px; height: 14px; border-radius: 50%; margin-top: 4px; flex-shrink: 0;
    }
    .timeline-marker.status-planifie { background: var(--text-muted); }
    .timeline-marker.status-en_cours { background: var(--info); box-shadow: 0 0 8px rgba(59,130,246,0.4); }
    .timeline-marker.status-livre { background: var(--success); box-shadow: 0 0 8px rgba(34,197,94,0.4); }

    .timeline-content { flex: 1; min-width: 0; }
    .item-header { display: flex; align-items: flex-start; gap: 8px; }
    .item-title-row { flex: 1; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .item-title-row h3 { margin: 0; cursor: pointer; font-size: 14px; font-weight: 600; }
    .item-title-row h3:hover { color: var(--accent); }
    .small-btn { transform: scale(0.85); }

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

    .item-desc { color: var(--text-secondary); margin: 8px 0; font-size: 13px; }
    .item-dates {
      display: flex; align-items: center; gap: 4px;
      color: var(--text-muted); font-size: 12px; margin: 8px 0;
    }
    .small-icon { font-size: 16px; width: 16px; height: 16px; }

    .progress-section { margin-top: 12px; }
    .progress-label { font-size: 12px; color: var(--text-muted); margin-bottom: 4px; }
    .linked-tasks { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
    .linked-task {
      display: flex; align-items: center; gap: 4px;
      font-size: 11px; padding: 3px 10px;
      background: var(--bg-elevated);
      border: 1px solid var(--border-subtle);
      border-radius: 20px; color: var(--text-secondary);
    }
    .tiny-icon { font-size: 14px; width: 14px; height: 14px; }
    .tiny-icon.done { color: var(--success); }
    .no-tasks { margin-top: 8px; }
    .empty { text-align: center; padding: 64px; color: var(--text-muted); font-size: 14px; }

    @media (max-width: 768px) {
      .rm-header { flex-wrap: wrap; gap: 8px; margin-bottom: 20px; }
      .client-info h2 { font-size: 16px; }
      .client-img { max-height: 40px; max-width: 120px; padding: 4px 8px; }
      .client-avatar { width: 36px; height: 36px; font-size: 16px; border-radius: 10px; }
      .timeline-item { padding: 12px; gap: 10px; }
      .item-title-row { flex-direction: column; align-items: flex-start; gap: 6px; }
    }
  `]
})
export class RoadmapDetailComponent implements OnInit {
  roadmap: Roadmap | null = null;
  loading = true;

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
    private router: Router,
    private roadmapService: RoadmapService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadRoadmap(id);
  }

  loadRoadmap(id: number): void {
    this.loading = true;
    this.roadmapService.getRoadmap(id).subscribe({
      next: (rm) => { this.roadmap = rm; this.loading = false; },
      error: () => { this.loading = false; this.router.navigate(['/roadmaps']); }
    });
  }

  goBack(): void {
    this.router.navigate(['/roadmaps']);
  }

  addItem(): void {
    if (!this.roadmap) return;
    const ref = this.dialog.open(RoadmapItemDialogComponent, {
      width: '520px',
      data: { roadmapId: this.roadmap.id }
    });
    ref.afterClosed().subscribe(result => {
      if (result && result !== 'deleted') {
        this.roadmap!.items.push(result);
      }
    });
  }

  editItem(item: RoadmapItem): void {
    if (!this.roadmap) return;
    const ref = this.dialog.open(RoadmapItemDialogComponent, {
      width: '520px',
      data: { roadmapId: this.roadmap.id, item }
    });
    ref.afterClosed().subscribe(result => {
      if (result === 'deleted') {
        this.roadmap!.items = this.roadmap!.items.filter(i => i.id !== item.id);
      } else if (result) {
        const idx = this.roadmap!.items.findIndex(i => i.id === item.id);
        if (idx !== -1) this.roadmap!.items[idx] = result;
      }
    });
  }

  openLinkTasks(item: RoadmapItem): void {
    const ref = this.dialog.open(LinkTasksDialogComponent, {
      width: '550px',
      data: { item }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        const idx = this.roadmap!.items.findIndex(i => i.id === item.id);
        if (idx !== -1) this.roadmap!.items[idx] = result;
      }
    });
  }

  editRoadmap(): void {
    if (!this.roadmap) return;
    const ref = this.dialog.open(RoadmapEditDialogComponent, {
      width: '520px',
      data: { roadmap: this.roadmap }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        this.roadmap = { ...this.roadmap!, ...result };
      }
    });
  }

  openShare(): void {
    if (!this.roadmap) return;
    this.dialog.open(ShareDialogComponent, {
      width: '620px',
      data: { roadmapId: this.roadmap.id }
    });
  }

  onReorder(event: CdkDragDrop<RoadmapItem[]>): void {
    if (!this.roadmap) return;
    moveItemInArray(this.roadmap.items, event.previousIndex, event.currentIndex);
    this.roadmap.items.forEach((item, i) => item.position = i);

    const itemIds = this.roadmap.items.map(i => i.id);
    this.roadmapService.reorderItems(this.roadmap.id, itemIds).subscribe({
      error: () => this.snackBar.open('Erreur lors du reordonnement', 'Fermer', { duration: 3000 })
    });
  }
}
