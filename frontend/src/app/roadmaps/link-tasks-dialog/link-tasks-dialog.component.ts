import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatInputModule } from '@angular/material/input';
import { BoardService } from '../../shared/services/board.service';
import { RoadmapService } from '../../shared/services/roadmap.service';
import { Board, BoardColumn, TaskItem } from '../../models/board.model';
import { RoadmapItem } from '../../models/roadmap.model';

interface DialogData {
  item: RoadmapItem;
}

@Component({
  selector: 'app-link-tasks-dialog',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatDialogModule, MatButtonModule,
    MatListModule, MatCheckboxModule, MatFormFieldModule,
    MatSelectModule, MatProgressSpinnerModule, MatInputModule
  ],
  template: `
    <h2 mat-dialog-title>Lier des taches Kanban</h2>
    <mat-dialog-content>
      @if (loadingBoards) {
        <div class="spinner-wrapper"><mat-spinner diameter="32"></mat-spinner></div>
      } @else {
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Selectionner un board</mat-label>
          <mat-select [(ngModel)]="selectedBoardId" (ngModelChange)="onBoardChange()">
            @for (b of boards; track b.id) {
              <mat-option [value]="b.id">{{ b.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        @if (loadingTasks) {
          <div class="spinner-wrapper"><mat-spinner diameter="32"></mat-spinner></div>
        } @else if (selectedBoard) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Rechercher une tache</mat-label>
            <input matInput [(ngModel)]="search" />
          </mat-form-field>

          <div class="task-list">
            @for (col of selectedBoard.columns; track col.id) {
              @for (task of filterTasks(col); track task.id) {
                <mat-checkbox
                  [checked]="isSelected(task.id)"
                  (change)="toggleTask(task.id)"
                  class="task-item">
                  <span class="task-title">{{ task.title }}</span>
                  <span class="task-col">{{ col.name }}</span>
                </mat-checkbox>
              }
            }
          </div>
        }
      }
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close [disabled]="saving">Annuler</button>
      <button mat-raised-button color="primary" (click)="onSave()" [disabled]="saving">
        @if (saving) {
          <mat-spinner diameter="20"></mat-spinner>
        } @else {
          Enregistrer
        }
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2 { font-weight: 600; letter-spacing: -0.02em; }
    .full-width { width: 100%; }
    .spinner-wrapper { display: flex; justify-content: center; padding: 24px; }
    mat-dialog-content { min-width: 480px; max-height: 520px; padding-top: 5px !important; }
    mat-dialog-actions { padding: 12px 24px 16px; }
    .task-list {
      max-height: 300px; overflow-y: auto;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 8px;
      background: var(--bg-secondary);
    }
    .task-item {
      display: block;
      padding: 4px 6px;
      border-radius: var(--radius-sm);
      transition: background var(--transition);
    }
    .task-item:hover { background: var(--bg-hover); }
    .task-col { font-size: 12px; color: var(--text-muted); margin-left: 8px; }
  `]
})
export class LinkTasksDialogComponent implements OnInit {
  boards: Board[] = [];
  selectedBoardId: number | null = null;
  selectedBoard: Board | null = null;
  selectedTaskIds = new Set<number>();
  loadingBoards = true;
  loadingTasks = false;
  saving = false;
  search = '';

  constructor(
    private boardService: BoardService,
    private roadmapService: RoadmapService,
    private dialogRef: MatDialogRef<LinkTasksDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    // Pre-selectionner les taches deja liees
    data.item.linkedTasks.forEach(t => this.selectedTaskIds.add(t.id));
  }

  ngOnInit(): void {
    this.boardService.getBoards().subscribe({
      next: (boards) => { this.boards = boards; this.loadingBoards = false; },
      error: () => { this.loadingBoards = false; }
    });
  }

  onBoardChange(): void {
    if (!this.selectedBoardId) return;
    this.loadingTasks = true;
    this.boardService.getBoard(this.selectedBoardId).subscribe({
      next: (board) => { this.selectedBoard = board; this.loadingTasks = false; },
      error: () => { this.loadingTasks = false; }
    });
  }

  filterTasks(col: BoardColumn): TaskItem[] {
    if (!this.search) return col.tasks;
    const s = this.search.toLowerCase();
    return col.tasks.filter(t => t.title.toLowerCase().includes(s));
  }

  isSelected(taskId: number): boolean {
    return this.selectedTaskIds.has(taskId);
  }

  toggleTask(taskId: number): void {
    if (this.selectedTaskIds.has(taskId)) {
      this.selectedTaskIds.delete(taskId);
    } else {
      this.selectedTaskIds.add(taskId);
    }
  }

  onSave(): void {
    this.saving = true;
    this.roadmapService.linkTasks(this.data.item.id, Array.from(this.selectedTaskIds)).subscribe({
      next: (result) => { this.saving = false; this.dialogRef.close(result); },
      error: () => { this.saving = false; }
    });
  }
}
