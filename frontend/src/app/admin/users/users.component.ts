import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule } from '@angular/material/table';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatChipsModule } from '@angular/material/chips';
import { MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { UserService } from '../../shared/services/user.service';
import { AuthService } from '../../shared/services/auth.service';
import { Role, User } from '../../models/user.model';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    MatTableModule, MatSelectModule, MatButtonModule,
    MatIconModule, MatChipsModule, MatDialogModule,
    MatSnackBarModule, MatProgressSpinnerModule
  ],
  template: `
    <div class="users-container">
      <h2>Gestion des utilisateurs</h2>

      @if (loading) {
        <div class="spinner-wrapper">
          <mat-spinner></mat-spinner>
        </div>
      } @else {
        <div class="table-wrapper">
          <table mat-table [dataSource]="users">
            <ng-container matColumnDef="name">
              <th mat-header-cell *matHeaderCellDef>Nom</th>
              <td mat-cell *matCellDef="let user">{{ user.firstName }} {{ user.lastName }}</td>
            </ng-container>

            <ng-container matColumnDef="email">
              <th mat-header-cell *matHeaderCellDef>Email</th>
              <td mat-cell *matCellDef="let user">{{ user.email }}</td>
            </ng-container>

            <ng-container matColumnDef="role">
              <th mat-header-cell *matHeaderCellDef>Role</th>
              <td mat-cell *matCellDef="let user">
                <mat-select [value]="user.role" (selectionChange)="onRoleChange(user, $event.value)">
                  @for (role of roles; track role) {
                    <mat-option [value]="role">{{ role }}</mat-option>
                  }
                </mat-select>
              </td>
            </ng-container>

            <ng-container matColumnDef="createdAt">
              <th mat-header-cell *matHeaderCellDef>Inscrit le</th>
              <td mat-cell *matCellDef="let user">{{ user.createdAt | date:'dd/MM/yyyy' }}</td>
            </ng-container>

            <ng-container matColumnDef="actions">
              <th mat-header-cell *matHeaderCellDef>Actions</th>
              <td mat-cell *matCellDef="let user">
                <button mat-icon-button color="warn" (click)="onDelete(user)"
                        [disabled]="user.id === currentUserId">
                  <mat-icon>delete</mat-icon>
                </button>
              </td>
            </ng-container>

            <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
            <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .users-container {
      max-width: 960px;
      margin: 0 auto;
      padding: 0 16px;
    }
    h2 {
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.02em;
      margin: 0 0 24px;
      color: var(--text-primary);
    }
    .table-wrapper {
      overflow-x: auto;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      background: var(--bg-card);
    }
    table {
      width: 100%;
      border-collapse: collapse;
      background: var(--bg-card);
    }
    .mat-mdc-header-row {
      background: var(--bg-elevated);
      border-bottom: 1px solid var(--border-default);
    }
    .mat-mdc-header-cell {
      color: var(--text-secondary);
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      padding: 12px 16px !important;
      white-space: nowrap;
    }
    .mat-mdc-cell {
      color: var(--text-primary);
      font-size: 13px;
      padding: 12px 16px !important;
      border-bottom: 1px solid var(--border-subtle);
    }
    .mat-mdc-row {
      transition: background-color var(--transition);
    }
    .mat-mdc-row:hover {
      background: var(--bg-hover);
    }
    .mat-mdc-row:last-child .mat-mdc-cell {
      border-bottom: none;
    }
    mat-select {
      width: 100%;
      max-width: 120px;
      font-size: 13px;
    }
    .spinner-wrapper {
      display: flex;
      justify-content: center;
      padding: 48px;
    }
    button[mat-icon-button][disabled] {
      opacity: 0.4;
    }

    @media (max-width: 768px) {
      .users-container {
        padding: 0 12px;
      }
      h2 {
        font-size: 18px;
        margin: 0 0 16px;
      }
      .table-wrapper {
        border-radius: var(--radius-md);
      }
      .mat-mdc-header-cell,
      .mat-mdc-cell {
        padding: 10px 12px !important;
        font-size: 12px;
      }
      mat-select {
        max-width: 100px;
        font-size: 12px;
      }
      .mat-mdc-cell {
        white-space: nowrap;
      }
    }

    @media (max-width: 480px) {
      h2 {
        font-size: 16px;
        margin: 0 0 12px;
      }
      .mat-mdc-header-cell,
      .mat-mdc-cell {
        padding: 8px 8px !important;
        font-size: 11px;
      }
      mat-select {
        max-width: 90px;
        font-size: 11px;
      }
      button[mat-icon-button] {
        width: 32px;
        height: 32px;
        line-height: 32px;
      }
      mat-icon {
        font-size: 16px !important;
        width: 16px !important;
        height: 16px !important;
      }
    }
  `]
})
export class UsersComponent implements OnInit {
  users: User[] = [];
  loading = true;
  roles = Object.values(Role);
  displayedColumns = ['name', 'email', 'role', 'createdAt', 'actions'];
  currentUserId: number | null = null;

  constructor(
    private userService: UserService,
    private authService: AuthService,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.authService.currentUser$.subscribe(user => {
      this.currentUserId = user?.id ?? null;
    });
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading = true;
    this.userService.getAllUsers().subscribe({
      next: (users) => {
        this.users = users;
        this.loading = false;
      },
      error: () => {
        this.snackBar.open('Erreur lors du chargement des utilisateurs', 'Fermer', { duration: 3000 });
        this.loading = false;
      }
    });
  }

  onRoleChange(user: User, newRole: Role): void {
    this.userService.updateRole(user.id, newRole).subscribe({
      next: (updated) => {
        user.role = updated.role;
        this.snackBar.open(`Role de ${user.firstName} mis a jour`, 'OK', { duration: 2000 });
      },
      error: () => {
        this.snackBar.open('Erreur lors de la mise a jour du role', 'Fermer', { duration: 3000 });
      }
    });
  }

  onDelete(user: User): void {
    if (!confirm(`Supprimer ${user.firstName} ${user.lastName} ?`)) return;

    this.userService.deleteUser(user.id).subscribe({
      next: () => {
        this.users = this.users.filter(u => u.id !== user.id);
        this.snackBar.open('Utilisateur supprime', 'OK', { duration: 2000 });
      },
      error: () => {
        this.snackBar.open('Erreur lors de la suppression', 'Fermer', { duration: 3000 });
      }
    });
  }
}
