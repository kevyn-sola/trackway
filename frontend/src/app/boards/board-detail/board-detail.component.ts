import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { BoardService } from '../../shared/services/board.service';
import { Board, BoardColumn, Priority, TaskItem, ActivityLog } from '../../models/board.model';
import { RoadmapItemCategory } from '../../models/roadmap.model';
import { TaskDialogComponent } from '../task-dialog/task-dialog.component';
import { BoardEditDialogComponent } from '../board-edit-dialog/board-edit-dialog.component';

@Component({
  selector: 'app-board-detail',
  standalone: true,
  imports: [
    CommonModule, FormsModule, DragDropModule,
    MatButtonModule, MatIconModule, MatMenuModule, MatChipsModule,
    MatTooltipModule, MatSnackBarModule, MatProgressSpinnerModule,
    MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule
  ],
  template: `
    @if (loading) {
      <div class="spinner-wrapper"><mat-spinner></mat-spinner></div>
    } @else if (board) {
      <div class="board-header">
        <button mat-icon-button (click)="goBack()"><mat-icon>arrow_back</mat-icon></button>
        @if (board.logo) {
          <img [src]="board.logo" class="board-logo" alt="" />
        }
        <h2>{{ board.name }}</h2>
        <span class="spacer"></span>
        <!-- Filtres -->
        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Rechercher</mat-label>
          <input matInput [(ngModel)]="searchText" (ngModelChange)="applyFilters()" />
        </mat-form-field>
        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Priorite</mat-label>
          <mat-select [(ngModel)]="filterPriority" (ngModelChange)="applyFilters()">
            <mat-option [value]="null">Toutes</mat-option>
            @for (p of priorities; track p) {
              <mat-option [value]="p">{{ p }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Categorie</mat-label>
          <mat-select [(ngModel)]="filterCategory" (ngModelChange)="applyFilters()">
            <mat-option [value]="null">Toutes</mat-option>
            @for (c of categories; track c) {
              <mat-option [value]="c">{{ categoryLabel(c) }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <button mat-icon-button (click)="showCategoryOnCard = !showCategoryOnCard"
                [class.active-btn]="showCategoryOnCard"
                matTooltip="Afficher les categories sur les cartes">
          <mat-icon>label</mat-icon>
        </button>
        <button mat-icon-button (click)="toggleActivity()" [class.active-btn]="showActivity"
                matTooltip="Historique d'activite">
          <mat-icon>history</mat-icon>
        </button>
        <button mat-icon-button [matMenuTriggerFor]="boardMenu">
          <mat-icon>more_vert</mat-icon>
        </button>
        <mat-menu #boardMenu="matMenu">
          <button mat-menu-item (click)="editBoard()">
            <mat-icon>edit</mat-icon> Modifier le board
          </button>
          <button mat-menu-item (click)="addColumn()">
            <mat-icon>view_column</mat-icon> Ajouter une colonne
          </button>
        </mat-menu>
      </div>

      <div class="board-body" [class.with-activity]="showActivity">
      <div class="kanban-container" cdkDropListGroup>
        @for (column of board.columns; track column.id) {
          <div class="kanban-column">
            <div class="column-header">
              @if (editingColumnId === column.id) {
                <input class="edit-input" [(ngModel)]="editingColumnName"
                       (keyup.enter)="saveColumnName(column)" (keyup.escape)="editingColumnId = null"
                       (blur)="saveColumnName(column)" autofocus />
              } @else {
                <span class="column-title" (dblclick)="startEditColumn(column)">
                  {{ column.name }}
                  <span class="task-count">({{ getFilteredTasks(column).length }})</span>
                  @if (column.wipLimit) {
                    <span class="wip" [class.over]="getFilteredTasks(column).length > column.wipLimit">
                      / {{ column.wipLimit }}
                    </span>
                  }
                </span>
              }
              <span class="spacer"></span>
              <button mat-icon-button class="small-btn" (click)="addTask(column)">
                <mat-icon>add</mat-icon>
              </button>
              <button mat-icon-button class="small-btn" [matMenuTriggerFor]="colMenu">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #colMenu="matMenu">
                <button mat-menu-item (click)="startEditColumn(column)">
                  <mat-icon>edit</mat-icon> Renommer
                </button>
                <button mat-menu-item (click)="deleteColumn(column)">
                  <mat-icon color="warn">delete</mat-icon> Supprimer
                </button>
              </mat-menu>
            </div>
            <div class="task-list"
                 cdkDropList
                 [cdkDropListData]="getFilteredTasks(column)"
                 [id]="'col-' + column.id"
                 [cdkDropListConnectedTo]="connectedLists"
                 (cdkDropListDropped)="onDrop($event, column)">
              @for (task of getFilteredTasks(column); track task.id) {
                <div class="task-card" cdkDrag [cdkDragData]="task">
                  <div class="task-labels">
                    @for (label of task.labels; track label.id) {
                      <span class="label-dot" [style.background]="label.color" [matTooltip]="label.name"></span>
                    }
                  </div>
                  <div class="task-title" (click)="editTask(task, column)">{{ task.title }}</div>
                  <div class="task-meta">
                    <mat-chip-set>
                      <mat-chip [class]="'priority-' + task.priority.toLowerCase()" highlighted>
                        {{ task.priority }}
                      </mat-chip>
                      @if (showCategoryOnCard && task.category) {
                        <mat-chip [class]="'category-' + task.category.toLowerCase()" highlighted>
                          {{ categoryLabel(task.category) }}
                        </mat-chip>
                      }
                    </mat-chip-set>
                    @if (task.dueDate) {
                      <span class="due-date" [class.overdue]="isOverdue(task)">
                        <mat-icon class="small-icon">event</mat-icon> {{ task.dueDate }}
                      </span>
                    }
                  </div>
                  @if (task.assignees.length) {
                    <div class="assignees">
                      @for (a of task.assignees; track a.id) {
                        <span class="avatar" [matTooltip]="a.firstName + ' ' + a.lastName">
                          {{ a.firstName[0] }}{{ a.lastName[0] }}
                        </span>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        }
      </div>

      <!-- Activity panel -->
      @if (showActivity) {
        <div class="activity-panel">
          <div class="activity-header">
            <h3>Activite</h3>
            <button mat-icon-button (click)="showActivity = false" class="small-btn">
              <mat-icon>close</mat-icon>
            </button>
          </div>
          <div class="activity-filters">
            <mat-form-field appearance="outline" class="activity-filter">
              <mat-label>Type</mat-label>
              <mat-select [(ngModel)]="activityTypeFilter" (ngModelChange)="loadActivity()">
                <mat-option [value]="null">Tous</mat-option>
                <mat-option value="TASK_CREATED">Creation</mat-option>
                <mat-option value="TASK_UPDATED">Modification</mat-option>
                <mat-option value="TASK_MOVED">Deplacement</mat-option>
                <mat-option value="TASK_ASSIGNED">Assignation</mat-option>
                <mat-option value="TASK_DELETED">Suppression</mat-option>
                <mat-option value="COLUMN_CREATED">Colonne creee</mat-option>
                <mat-option value="COLUMN_DELETED">Colonne supprimee</mat-option>
              </mat-select>
            </mat-form-field>
            <mat-form-field appearance="outline" class="activity-filter">
              <mat-label>Membre</mat-label>
              <mat-select [(ngModel)]="activityUserFilter" (ngModelChange)="loadActivity()">
                <mat-option [value]="null">Tous</mat-option>
                @if (board) {
                  <mat-option [value]="board.owner.id">{{ board.owner.firstName }} {{ board.owner.lastName }}</mat-option>
                  @for (m of board.members; track m.id) {
                    <mat-option [value]="m.id">{{ m.firstName }} {{ m.lastName }}</mat-option>
                  }
                }
              </mat-select>
            </mat-form-field>
          </div>
          <div class="activity-list">
            @for (log of activityLogs; track log.id) {
              <div class="activity-item">
                <div class="activity-avatar">{{ log.userFirstName[0] }}</div>
                <div class="activity-content">
                  <div class="activity-desc">{{ log.description }}</div>
                  <div class="activity-time">{{ getTimeAgo(log.createdAt) }}</div>
                </div>
              </div>
            } @empty {
              <div class="activity-empty">Aucune activite.</div>
            }
          </div>
        </div>
      }
      </div>
    }
  `,
  styles: [`
    .board-header {
      display: flex; align-items: center; gap: 12px;
      margin-bottom: 20px; flex-wrap: wrap;
      h2 { margin: 0; font-size: 20px; font-weight: 600; letter-spacing: -0.02em; }
    }
    .board-logo {
      max-height: 56px; max-width: 180px; object-fit: contain;
      border-radius: var(--radius-md);
      background: rgba(255,255,255,0.9); padding: 6px 10px;
    }
    .spacer { flex: 1; }
    .filter-field { width: 150px; font-size: 12px; }
    .filter-field ::ng-deep .mat-mdc-form-field-subscript-wrapper { display: none; }
    .filter-field ::ng-deep .mat-mdc-form-field-infix { min-height: 40px; padding-top: 8px; padding-bottom: 8px; }
    .filter-field ::ng-deep .mdc-floating-label:not(.mdc-floating-label--float-above) { top: 50%; transform: translateY(-50%); }
    .spinner-wrapper { display: flex; justify-content: center; padding: 48px; }

    .kanban-container {
      display: flex; gap: 14px; overflow-x: auto;
      padding-bottom: 16px; min-height: calc(100vh - 200px);
    }
    .kanban-column {
      min-width: 280px; max-width: 310px; flex-shrink: 0;
      background: var(--bg-secondary); border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      padding: 12px; display: flex; flex-direction: column;
    }
    .column-header {
      display: flex; align-items: center; margin-bottom: 12px;
      font-weight: 600; font-size: 13px; color: var(--text-secondary);
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    .column-title { cursor: pointer; }
    .task-count { color: var(--text-muted); font-weight: 400; }
    .wip { color: var(--text-muted); font-weight: 400; }
    .wip.over { color: var(--error); font-weight: 700; }
    .edit-input {
      border: 1px solid var(--accent); border-radius: var(--radius-sm);
      padding: 4px 8px; font-size: 13px; width: 120px;
      background: var(--bg-input); color: var(--text-primary);
      outline: none;
    }
    .small-btn { transform: scale(0.8); }

    .task-list { flex: 1; min-height: 40px; }
    .task-card {
      background: var(--bg-card); border-radius: var(--radius-md);
      border: 1px solid var(--border-subtle);
      padding: 12px; margin-bottom: 8px; cursor: grab;
      transition: border-color var(--transition);
    }
    .task-card:hover {
      border-color: var(--border-hover);
    }
    .cdk-drag-preview {
      box-shadow: 0 8px 32px rgba(0,0,0,0.5);
      border-radius: var(--radius-md);
      border: 1px solid var(--accent) !important;
    }
    .cdk-drag-placeholder { opacity: 0.15; }
    .cdk-drag-animating { transition: transform 0ms !important; }

    .task-labels { display: flex; gap: 4px; margin-bottom: 6px; }
    .label-dot { width: 24px; height: 5px; border-radius: 3px; display: inline-block; }
    .task-title { font-weight: 500; margin-bottom: 8px; cursor: pointer; font-size: 13px; }
    .task-title:hover { color: var(--accent); }
    .task-meta { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .priority-basse {
      --mdc-chip-elevated-container-color: rgba(34,197,94,0.12);
      --mdc-chip-label-text-color: #4ade80;
    }
    .priority-moyenne {
      --mdc-chip-elevated-container-color: rgba(245,158,11,0.12);
      --mdc-chip-label-text-color: #fbbf24;
    }
    .priority-haute {
      --mdc-chip-elevated-container-color: rgba(249,115,22,0.12);
      --mdc-chip-label-text-color: #fb923c;
    }
    .priority-critique {
      --mdc-chip-elevated-container-color: rgba(239,68,68,0.12);
      --mdc-chip-label-text-color: #f87171;
    }
    .category-fonctionnalite {
      --mdc-chip-elevated-container-color: rgba(99,102,241,0.12);
      --mdc-chip-label-text-color: #818cf8;
    }
    .category-amelioration {
      --mdc-chip-elevated-container-color: rgba(20,184,166,0.12);
      --mdc-chip-label-text-color: #2dd4bf;
    }
    .category-correctif {
      --mdc-chip-elevated-container-color: rgba(239,68,68,0.12);
      --mdc-chip-label-text-color: #f87171;
    }
    .due-date {
      font-size: 11px; color: var(--text-muted);
      display: flex; align-items: center; gap: 2px;
    }
    .due-date.overdue { color: var(--error); }
    .small-icon { font-size: 16px; width: 16px; height: 16px; }
    .assignees { display: flex; gap: -4px; margin-top: 8px; }
    .avatar {
      width: 26px; height: 26px; border-radius: 50%; font-size: 10px;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      color: white; display: flex;
      align-items: center; justify-content: center; font-weight: 600;
      border: 2px solid var(--bg-card);
    }
    .active-btn { background: var(--accent-subtle) !important; color: var(--accent) !important; border-radius: 50%; }
    .board-body { display: flex; gap: 16px; }
    .board-body.with-activity .kanban-container { flex: 1; min-width: 0; }

    .activity-panel {
      width: 320px; flex-shrink: 0;
      background: var(--bg-secondary);
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      display: flex; flex-direction: column;
      max-height: calc(100vh - 200px);
    }
    .activity-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 16px; border-bottom: 1px solid var(--border-subtle);
    }
    .activity-header h3 { margin: 0; font-size: 14px; font-weight: 600; }
    .activity-filters { padding: 8px 12px; display: flex; gap: 8px; }
    .activity-filter { width: 50%; font-size: 12px; }
    .activity-filter .mat-mdc-form-field-subscript-wrapper { display: none; }
    .activity-list { flex: 1; overflow-y: auto; padding: 4px 0; }
    .activity-item {
      display: flex; gap: 10px; padding: 10px 16px;
      border-bottom: 1px solid var(--border-subtle);
      transition: background var(--transition);
    }
    .activity-item:hover { background: var(--bg-hover); }
    .activity-avatar {
      width: 28px; height: 28px; border-radius: 50%; flex-shrink: 0;
      background: var(--accent-subtle); color: var(--accent);
      display: flex; align-items: center; justify-content: center;
      font-weight: 600; font-size: 11px;
    }
    .activity-content { flex: 1; min-width: 0; }
    .activity-desc { font-size: 12px; line-height: 1.4; color: var(--text-secondary); }
    .activity-time { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
    .activity-empty { padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px; }

    @media (max-width: 768px) {
      .board-header { gap: 8px; row-gap: 10px; }
      .board-header h2 { font-size: 16px; flex: 1; min-width: 0; }
      .board-header .spacer { flex-basis: 100%; height: 0; margin: 0; }
      .filter-field { width: 120px; flex: 1; }
      .board-logo { max-height: 40px; max-width: 120px; padding: 4px 8px; }
      .kanban-column { min-width: 260px; max-width: 280px; }
      .board-body { flex-direction: column; }
      .board-body.with-activity .kanban-container { flex: unset; }
      .activity-panel { width: 100%; max-height: 50vh; }
    }
  `]
})
export class BoardDetailComponent implements OnInit {
  board: Board | null = null;
  loading = true;
  priorities = Object.values(Priority);
  categories = Object.values(RoadmapItemCategory);
  searchText = '';
  filterPriority: Priority | null = null;
  filterCategory: RoadmapItemCategory | null = null;
  showCategoryOnCard = true;
  editingColumnId: number | null = null;
  editingColumnName = '';
  showActivity = false;
  activityLogs: ActivityLog[] = [];
  activityTypeFilter: string | null = null;
  activityUserFilter: number | null = null;
  connectedLists: string[] = [];

  // Cache pour les taches filtrees
  private filteredTasksCache = new Map<number, TaskItem[]>();

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private boardService: BoardService,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    this.loadBoard(id);
  }

  loadBoard(id: number): void {
    this.loading = true;
    this.boardService.getBoard(id).subscribe({
      next: (board) => {
        this.board = board;
        this.connectedLists = board.columns.map(c => 'col-' + c.id);
        this.loading = false;
        this.applyFilters();
      },
      error: () => { this.loading = false; this.router.navigate(['/boards']); }
    });
  }

  goBack(): void {
    this.router.navigate(['/boards']);
  }

  getFilteredTasks(column: BoardColumn): TaskItem[] {
    return this.filteredTasksCache.get(column.id) ?? column.tasks;
  }

  applyFilters(): void {
    this.filteredTasksCache.clear();
    if (!this.board) return;

    for (const column of this.board.columns) {
      let tasks = column.tasks;
      if (this.searchText) {
        const search = this.searchText.toLowerCase();
        tasks = tasks.filter(t =>
          t.title.toLowerCase().includes(search) ||
          t.description?.toLowerCase().includes(search)
        );
      }
      if (this.filterPriority) {
        tasks = tasks.filter(t => t.priority === this.filterPriority);
      }
      if (this.filterCategory) {
        tasks = tasks.filter(t => t.category === this.filterCategory);
      }
      this.filteredTasksCache.set(column.id, tasks);
    }
  }

  categoryLabel(c: RoadmapItemCategory): string {
    const labels: Record<RoadmapItemCategory, string> = {
      [RoadmapItemCategory.FONCTIONNALITE]: 'Fonctionnalite',
      [RoadmapItemCategory.AMELIORATION]: 'Amelioration',
      [RoadmapItemCategory.CORRECTIF]: 'Correctif'
    };
    return labels[c] ?? c;
  }

  isOverdue(task: TaskItem): boolean {
    if (!task.dueDate) return false;
    return new Date(task.dueDate) < new Date();
  }

  // --- Drag & Drop ---
  onDrop(event: CdkDragDrop<TaskItem[]>, targetColumn: BoardColumn): void {
    const task: TaskItem = event.item.data;
    if (!this.board) return;

    const sourceColumnId = task.columnId;
    const sourceColumn = this.board.columns.find(c => c.id === sourceColumnId)!;

    if (event.previousContainer === event.container) {
      moveItemInArray(sourceColumn.tasks, event.previousIndex, event.currentIndex);
    } else {
      transferArrayItem(sourceColumn.tasks, targetColumn.tasks, event.previousIndex, event.currentIndex);
      task.columnId = targetColumn.id;
    }

    // Update positions locally
    sourceColumn.tasks.forEach((t, i) => t.position = i);
    targetColumn.tasks.forEach((t, i) => t.position = i);

    // Only update filtered cache if filters are active
    if (this.searchText || this.filterPriority || this.filterCategory) {
      this.updateColumnFilters(sourceColumnId);
      this.updateColumnFilters(targetColumn.id);
    }

    this.boardService.moveTask(this.board.id, task.id, {
      columnId: targetColumn.id,
      position: event.currentIndex
    }).subscribe({
      error: () => {
        this.snackBar.open('Erreur lors du deplacement', 'Fermer', { duration: 3000 });
        this.loadBoard(this.board!.id);
      }
    });
  }

  private updateColumnFilters(columnId: number): void {
    if (!this.board) return;
    const column = this.board.columns.find(c => c.id === columnId);
    if (!column) return;

    let tasks = column.tasks;
    if (this.searchText) {
      const search = this.searchText.toLowerCase();
      tasks = tasks.filter(t =>
        t.title.toLowerCase().includes(search) ||
        t.description?.toLowerCase().includes(search)
      );
    }
    if (this.filterPriority) {
      tasks = tasks.filter(t => t.priority === this.filterPriority);
    }
    if (this.filterCategory) {
      tasks = tasks.filter(t => t.category === this.filterCategory);
    }
    this.filteredTasksCache.set(columnId, tasks);
  }

  // --- Board ---
  editBoard(): void {
    if (!this.board) return;
    const ref = this.dialog.open(BoardEditDialogComponent, {
      width: '520px',
      data: { board: this.board }
    });
    ref.afterClosed().subscribe(result => {
      if (result) {
        this.board!.name = result.name;
        this.board!.description = result.description;
        this.board!.members = result.members;
      }
    });
  }

  // --- Colonnes ---
  addColumn(): void {
    if (!this.board) return;
    const name = prompt('Nom de la nouvelle colonne :');
    if (!name) return;
    this.boardService.addColumn(this.board.id, { name }).subscribe({
      next: (col) => {
        this.board!.columns.push({ ...col, tasks: [] });
        this.applyFilters();
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }

  startEditColumn(column: BoardColumn): void {
    this.editingColumnId = column.id;
    this.editingColumnName = column.name;
  }

  saveColumnName(column: BoardColumn): void {
    if (this.editingColumnName && this.editingColumnName !== column.name) {
      this.boardService.updateColumn(column.id, { name: this.editingColumnName, wipLimit: column.wipLimit }).subscribe({
        next: () => { column.name = this.editingColumnName; },
        error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
      });
    }
    this.editingColumnId = null;
  }

  deleteColumn(column: BoardColumn): void {
    if (!this.board || !confirm(`Supprimer la colonne "${column.name}" et toutes ses taches ?`)) return;
    this.boardService.deleteColumn(column.id).subscribe({
      next: () => {
        this.board!.columns = this.board!.columns.filter(c => c.id !== column.id);
        this.applyFilters();
      },
      error: () => this.snackBar.open('Erreur', 'Fermer', { duration: 3000 })
    });
  }

  // --- Taches ---
  addTask(column: BoardColumn): void {
    if (!this.board) return;
    const dialogRef = this.dialog.open(TaskDialogComponent, {
      width: '500px',
      data: { boardId: this.board.id, columnId: column.id, members: this.board.members }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        column.tasks.push(result);
        this.applyFilters();
      }
    });
  }

  toggleActivity(): void {
    this.showActivity = !this.showActivity;
    if (this.showActivity) this.loadActivity();
  }

  loadActivity(): void {
    if (!this.board) return;
    this.boardService.getActivity(
      this.board.id,
      this.activityTypeFilter ?? undefined,
      this.activityUserFilter ?? undefined
    ).subscribe({
      next: (logs) => this.activityLogs = logs
    });
  }

  getTimeAgo(dateStr: string): string {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "a l'instant";
    if (diffMin < 60) return `il y a ${diffMin}min`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `il y a ${diffH}h`;
    const diffD = Math.floor(diffH / 24);
    return `il y a ${diffD}j`;
  }

  editTask(task: TaskItem, column: BoardColumn): void {
    if (!this.board) return;
    const dialogRef = this.dialog.open(TaskDialogComponent, {
      width: '500px',
      data: {
        boardId: this.board.id,
        columnId: column.id,
        task,
        members: this.board.members,
        columns: this.board.columns
      }
    });
    dialogRef.afterClosed().subscribe(result => {
      if (result === 'deleted') {
        column.tasks = column.tasks.filter(t => t.id !== task.id);
        this.applyFilters();
      } else if (result) {
        // Si la colonne a change, deplacer
        if (result.columnId !== column.id) {
          column.tasks = column.tasks.filter(t => t.id !== task.id);
          const targetCol = this.board!.columns.find(c => c.id === result.columnId);
          if (targetCol) targetCol.tasks.push(result);
        } else {
          const idx = column.tasks.findIndex(t => t.id === task.id);
          if (idx !== -1) column.tasks[idx] = result;
        }
        this.applyFilters();
      }
    });
  }
}
