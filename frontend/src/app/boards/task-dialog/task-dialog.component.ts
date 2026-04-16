import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { BoardService } from '../../shared/services/board.service';
import { BoardColumn, Priority, TaskItem } from '../../models/board.model';
import { RoadmapItemCategory } from '../../models/roadmap.model';
import { User } from '../../models/user.model';

interface DialogData {
  boardId: number;
  columnId: number;
  task?: TaskItem;
  members?: User[];
  columns?: BoardColumn[];
}

@Component({
  selector: 'app-task-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatDatepickerModule, MatNativeDateModule,
    MatIconModule, MatProgressSpinnerModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Modifier la tache' : 'Nouvelle tache' }}</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Titre</mat-label>
          <input matInput formControlName="title" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>

        <div class="row">
          <mat-form-field appearance="outline" class="half">
            <mat-label>Priorite</mat-label>
            <mat-select formControlName="priority">
              @for (p of priorities; track p) {
                <mat-option [value]="p">{{ p }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          @if (data.columns && data.columns.length) {
            <mat-form-field appearance="outline" class="half">
              <mat-label>Colonne</mat-label>
              <mat-select formControlName="columnId">
                @for (col of data.columns; track col.id) {
                  <mat-option [value]="col.id">{{ col.name }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }
        </div>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Categorie</mat-label>
          <mat-select formControlName="category">
            @for (c of categories; track c) {
              <mat-option [value]="c">{{ categoryLabel(c) }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Date d'echeance</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="dueDate" />
          <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
          <mat-datepicker #picker></mat-datepicker>
        </mat-form-field>

        @if (data.members && data.members.length) {
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Assignes</mat-label>
            <mat-select formControlName="assigneeIds" multiple>
              @for (m of data.members; track m.id) {
                <mat-option [value]="m.id">{{ m.firstName }} {{ m.lastName }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        }
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      @if (isEdit) {
        <button mat-button color="warn" (click)="onDelete()" [disabled]="saving" class="delete-btn">
          <mat-icon>delete</mat-icon> Supprimer
        </button>
      }
      <span class="spacer"></span>
      <button mat-button mat-dialog-close [disabled]="saving">Annuler</button>
      <button mat-raised-button color="primary" (click)="onSave()" [disabled]="form.invalid || saving">
        @if (saving) {
          <mat-spinner diameter="20"></mat-spinner>
        } @else {
          {{ isEdit ? 'Modifier' : 'Creer' }}
        }
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2 { font-weight: 600; letter-spacing: -0.02em; }
    .full-width { width: 100%; }
    .row { display: flex; gap: 12px; }
    .half { flex: 1; }
    .spacer { flex: 1; }
    .delete-btn { margin-right: auto; }
    mat-dialog-content { min-width: 420px; padding-top: 5px !important; }
    mat-dialog-actions { padding: 12px 24px 16px; }
  `]
})
export class TaskDialogComponent {
  form: FormGroup;
  isEdit: boolean;
  saving = false;
  priorities = Object.values(Priority);
  categories = Object.values(RoadmapItemCategory);

  categoryLabel(c: RoadmapItemCategory): string {
    switch (c) {
      case RoadmapItemCategory.FONCTIONNALITE: return 'Fonctionnalite';
      case RoadmapItemCategory.AMELIORATION: return 'Amelioration';
      case RoadmapItemCategory.CORRECTIF: return 'Correctif';
    }
  }

  constructor(
    private fb: FormBuilder,
    private boardService: BoardService,
    private dialogRef: MatDialogRef<TaskDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    this.isEdit = !!data.task;
    const task = data.task;

    this.form = this.fb.group({
      title: [task?.title || '', Validators.required],
      description: [task?.description || ''],
      priority: [task?.priority || Priority.MOYENNE, Validators.required],
      category: [task?.category || RoadmapItemCategory.FONCTIONNALITE],
      columnId: [task?.columnId || data.columnId, Validators.required],
      dueDate: [task?.dueDate ? new Date(task.dueDate) : null],
      assigneeIds: [task?.assignees?.map(a => a.id) || []]
    });
  }

  onSave(): void {
    if (this.form.invalid) return;
    this.saving = true;

    const value = this.form.value;
    const request = {
      ...value,
      dueDate: value.dueDate ? this.formatDate(value.dueDate) : null,
      labelIds: this.data.task?.labels?.map(l => l.id) || []
    };

    const obs = this.isEdit
      ? this.boardService.updateTask(this.data.boardId, this.data.task!.id, request)
      : this.boardService.createTask(this.data.boardId, request);

    obs.subscribe({
      next: (result) => { this.saving = false; this.dialogRef.close(result); },
      error: () => { this.saving = false; }
    });
  }

  onDelete(): void {
    if (!confirm('Supprimer cette tache ?')) return;
    this.saving = true;
    this.boardService.deleteTask(this.data.boardId, this.data.task!.id).subscribe({
      next: () => { this.dialogRef.close('deleted'); },
      error: () => { this.saving = false; }
    });
  }

  private formatDate(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
