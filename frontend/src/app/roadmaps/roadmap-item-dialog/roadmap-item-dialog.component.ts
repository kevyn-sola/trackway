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
import { RoadmapService } from '../../shared/services/roadmap.service';
import { RoadmapItem, RoadmapItemCategory, RoadmapItemStatus } from '../../models/roadmap.model';

interface DialogData {
  roadmapId: number;
  item?: RoadmapItem;
}

@Component({
  selector: 'app-roadmap-item-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule, MatDialogModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatButtonModule, MatDatepickerModule, MatNativeDateModule,
    MatIconModule, MatProgressSpinnerModule
  ],
  template: `
    <h2 mat-dialog-title>{{ isEdit ? 'Modifier l\\'item' : 'Nouvel item' }}</h2>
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
            <mat-label>Categorie</mat-label>
            <mat-select formControlName="category">
              @for (c of categories; track c) {
                <mat-option [value]="c">{{ categoryLabels[c] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" class="half">
            <mat-label>Statut</mat-label>
            <mat-select formControlName="status">
              @for (s of statuses; track s) {
                <mat-option [value]="s">{{ statusLabels[s] }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>

        <div class="row">
          <mat-form-field appearance="outline" class="half">
            <mat-label>Date de debut</mat-label>
            <input matInput [matDatepicker]="startPicker" formControlName="startDate" />
            <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
            <mat-datepicker #startPicker></mat-datepicker>
          </mat-form-field>

          <mat-form-field appearance="outline" class="half">
            <mat-label>Date de fin estimee</mat-label>
            <input matInput [matDatepicker]="endPicker" formControlName="endDate" />
            <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
            <mat-datepicker #endPicker></mat-datepicker>
          </mat-form-field>
        </div>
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
    mat-dialog-content { min-width: 460px; padding-top: 5px !important; }
    mat-dialog-actions { padding: 12px 24px 16px; }
  `]
})
export class RoadmapItemDialogComponent {
  form: FormGroup;
  isEdit: boolean;
  saving = false;
  categories = Object.values(RoadmapItemCategory);
  statuses = Object.values(RoadmapItemStatus);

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
    private fb: FormBuilder,
    private roadmapService: RoadmapService,
    private dialogRef: MatDialogRef<RoadmapItemDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: DialogData
  ) {
    this.isEdit = !!data.item;
    const item = data.item;

    this.form = this.fb.group({
      title: [item?.title || '', Validators.required],
      description: [item?.description || ''],
      category: [item?.category || RoadmapItemCategory.FONCTIONNALITE, Validators.required],
      status: [item?.status || RoadmapItemStatus.PLANIFIE, Validators.required],
      startDate: [item?.startDate ? new Date(item.startDate) : null],
      endDate: [item?.endDate ? new Date(item.endDate) : null]
    });
  }

  onSave(): void {
    if (this.form.invalid) return;
    this.saving = true;

    const value = this.form.value;
    const request = {
      ...value,
      startDate: value.startDate ? this.fmt(value.startDate) : null,
      endDate: value.endDate ? this.fmt(value.endDate) : null
    };

    const obs = this.isEdit
      ? this.roadmapService.updateItem(this.data.item!.id, request)
      : this.roadmapService.addItem(this.data.roadmapId, request);

    obs.subscribe({
      next: (result) => { this.saving = false; this.dialogRef.close(result); },
      error: () => { this.saving = false; }
    });
  }

  onDelete(): void {
    if (!confirm('Supprimer cet item ?')) return;
    this.saving = true;
    this.roadmapService.deleteItem(this.data.item!.id).subscribe({
      next: () => this.dialogRef.close('deleted'),
      error: () => { this.saving = false; }
    });
  }

  private fmt(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
