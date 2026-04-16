import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { BoardService } from '../../shared/services/board.service';
import { UserService } from '../../shared/services/user.service';
import { Board } from '../../models/board.model';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-board-edit-dialog',
  standalone: true,
  imports: [
    CommonModule, ReactiveFormsModule,
    MatDialogModule, MatButtonModule, MatFormFieldModule,
    MatInputModule, MatSelectModule, MatAutocompleteModule, MatIconModule, MatSnackBarModule
  ],
  template: `
    <h2 mat-dialog-title>Modifier le board</h2>
    <mat-dialog-content>
      <form [formGroup]="form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Nom</mat-label>
          <input matInput formControlName="name" />
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Description</mat-label>
          <textarea matInput formControlName="description" rows="3"></textarea>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>URL logo / image (optionnel)</mat-label>
          <input matInput formControlName="logo" />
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
          <mat-label>Membres</mat-label>
          <mat-select formControlName="memberIds" multiple>
            @for (u of availableUsers; track u.id) {
              <mat-option [value]="u.id">{{ u.firstName }} {{ u.lastName }} ({{ u.email }})</mat-option>
            }
          </mat-select>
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
export class BoardEditDialogComponent implements OnInit {
  form: FormGroup;
  availableUsers: User[] = [];
  existingCategories: string[] = [];
  saving = false;

  constructor(
    @Inject(MAT_DIALOG_DATA) public data: { board: Board; existingCategories: string[] },
    private dialogRef: MatDialogRef<BoardEditDialogComponent>,
    private fb: FormBuilder,
    private boardService: BoardService,
    private userService: UserService,
    private snackBar: MatSnackBar
  ) {
    const board = data.board;
    this.existingCategories = data.existingCategories || [];
    this.form = this.fb.group({
      name: [board.name, Validators.required],
      description: [board.description || ''],
      logo: [board.logo || ''],
      category: [board.category || ''],
      memberIds: [board.members.map(m => m.id)]
    });
  }

  ngOnInit(): void {
    this.userService.getUsers().subscribe({
      next: (users) => {
        // Exclude the board owner from the members list
        this.availableUsers = users.filter(u => u.id !== this.data.board.owner.id);
      }
    });
  }

  save(): void {
    if (this.form.invalid) return;
    this.saving = true;
    this.boardService.updateBoard(this.data.board.id, this.form.value).subscribe({
      next: (board) => {
        this.saving = false;
        this.dialogRef.close(board);
      },
      error: () => {
        this.saving = false;
        this.snackBar.open('Erreur lors de la modification', 'Fermer', { duration: 3000 });
      }
    });
  }
}
