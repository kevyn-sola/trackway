import { Component, Inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatIconModule } from '@angular/material/icon';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { RoadmapService } from '../../shared/services/roadmap.service';
import { Roadmap } from '../../models/roadmap.model';

@Component({
  selector: 'app-roadmap-edit-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatIconModule, MatAutocompleteModule, MatSnackBarModule
  ],
  template: `
    <h2 mat-dialog-title>Modifier la roadmap</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Nom du client</mat-label>
          <input matInput formControlName="clientName" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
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
      </form>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>Annuler</button>
      <button mat-raised-button color="primary" (click)="save()" [disabled]="form.invalid || saving">
        Enregistrer
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    h2 { font-weight: 600; letter-spacing: -0.02em; }
    mat-dialog-content { min-width: 460px; padding-top: 5px !important; }
    mat-dialog-actions { padding: 12px 24px 16px; }
    .full-width { width: 100%; }
  `]
})
export class RoadmapEditDialogComponent {
  form: FormGroup;
  saving = false;
  existingCategories: string[] = [];

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { roadmap: Roadmap; existingCategories?: string[] },
    private dialogRef: MatDialogRef<RoadmapEditDialogComponent>,
    private fb: FormBuilder,
    private roadmapService: RoadmapService,
    private snackBar: MatSnackBar
  ) {
    const rm = data.roadmap;
    this.existingCategories = data.existingCategories || [];
    this.form = this.fb.group({
      clientName: [rm.clientName, Validators.required],
      description: [rm.description || ''],
      category: [rm.category || ''],
      clientLogo: [rm.clientLogo || '']
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving = true;
    this.roadmapService.updateRoadmap(this.data.roadmap.id, this.form.value).subscribe({
      next: (rm) => {
        this.saving = false;
        this.dialogRef.close(rm);
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la modification', 'Fermer', { duration: 3000 });
      }
    });
  }
}
