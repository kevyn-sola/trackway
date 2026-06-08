import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../shared/services/auth.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, MatIconModule],
  template: `
    <div class="home">
      @if (authService.currentUser$ | async; as user) {
        <div class="welcome-badge">Tableau de bord</div>
        <h1>Bienvenue, <span class="accent">{{ user.firstName }}</span></h1>
        <p>Gerez vos boards Kanban et roadmaps client depuis votre espace Trackway.</p>
        <div class="quick-links">
          <a routerLink="/boards" class="quick-card">
            <mat-icon>dashboard</mat-icon>
            <span>Boards</span>
          </a>
          <a routerLink="/roadmaps" class="quick-card">
            <mat-icon>timeline</mat-icon>
            <span>Roadmaps</span>
          </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .home {
      max-width: 600px;
      margin: 80px auto;
      text-align: center;
    }
    .welcome-badge {
      display: inline-block;
      padding: 4px 12px;
      border-radius: 20px;
      background: var(--accent-subtle);
      color: var(--accent);
      font-size: 12px;
      font-weight: 600;
      letter-spacing: 0.02em;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 36px;
      font-weight: 700;
      letter-spacing: -0.03em;
      margin: 0 0 12px;
    }
    .accent { color: var(--accent); }
    p {
      color: var(--text-secondary);
      font-size: 16px;
      margin: 0 0 40px;
    }
    .quick-links {
      display: flex;
      justify-content: center;
      gap: 16px;
    }
    .quick-card {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 14px 28px;
      border-radius: var(--radius-md);
      background: var(--bg-card);
      border: 1px solid var(--border-default);
      color: var(--text-primary);
      text-decoration: none;
      font-weight: 500;
      font-size: 14px;
      transition: all var(--transition);
      cursor: pointer;
    }
    .quick-card:hover {
      border-color: var(--accent);
      background: var(--accent-subtle);
    }
    .quick-card mat-icon {
      font-size: 20px; width: 20px; height: 20px; color: var(--accent);
    }

    @media (max-width: 768px) {
      .home { margin: 40px auto; }
      h1 { font-size: 26px; }
      .quick-links { flex-direction: column; gap: 10px; }
      .quick-card { justify-content: center; }
    }
  `]
})
export class HomeComponent {
  constructor(public authService: AuthService) {}
}
