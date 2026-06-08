import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, Router } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatBadgeModule } from '@angular/material/badge';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { Role } from '../../models/user.model';
import { Notification } from '../../models/board.model';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [
    CommonModule, RouterLink, RouterLinkActive,
    MatToolbarModule, MatButtonModule, MatIconModule, MatMenuModule,
    MatBadgeModule, MatDividerModule
  ],
  template: `
    <nav class="navbar">
      <div class="nav-left">
        <span class="brand" routerLink="/">
          <span class="brand-icon">Tr</span>
          <span class="brand-text">Trackway</span>
        </span>
      </div>
      @if (authService.currentUser$ | async; as user) {
        <!-- Desktop nav -->
        <div class="nav-center desktop-only">
          <a class="nav-link" routerLink="/boards" routerLinkActive="active">
            <mat-icon>dashboard</mat-icon> <span>Boards</span>
          </a>
          <a class="nav-link" routerLink="/roadmaps" routerLinkActive="active">
            <mat-icon>timeline</mat-icon> <span>Roadmaps</span>
          </a>
          @if (user.role === adminRole) {
            <a class="nav-link" routerLink="/admin/users" routerLinkActive="active">
              <mat-icon>people</mat-icon> <span>Utilisateurs</span>
            </a>
          }
        </div>

        <div class="nav-right">
          <!-- Mobile hamburger -->
          <button class="icon-btn mobile-only" [matMenuTriggerFor]="mobileMenu">
            <mat-icon>menu</mat-icon>
          </button>
          <mat-menu #mobileMenu="matMenu">
            <a mat-menu-item routerLink="/boards">
              <mat-icon>dashboard</mat-icon> Boards
            </a>
            <a mat-menu-item routerLink="/roadmaps">
              <mat-icon>timeline</mat-icon> Roadmaps
            </a>
            @if (user.role === adminRole) {
              <a mat-menu-item routerLink="/admin/users">
                <mat-icon>people</mat-icon> Utilisateurs
              </a>
            }
            <mat-divider></mat-divider>
            <div mat-menu-item disabled class="user-info">
              <span>{{ user.firstName }} {{ user.lastName }}</span>
              <small>{{ user.email }}</small>
            </div>
            <button mat-menu-item (click)="authService.logout()">
              <mat-icon>logout</mat-icon> Deconnexion
            </button>
          </mat-menu>

          <!-- Notifications -->
          <button class="icon-btn" [matMenuTriggerFor]="notifMenu" (menuOpened)="loadNotifications()">
            <mat-icon [matBadge]="unreadCount > 0 ? unreadCount : null"
                      matBadgeColor="warn" matBadgeSize="small">
              notifications
            </mat-icon>
          </button>
          <mat-menu #notifMenu="matMenu" class="notif-menu">
            <div class="notif-header" (click)="$event.stopPropagation()">
              <strong>Notifications</strong>
              @if (unreadCount > 0) {
                <button mat-button (click)="markAllRead($event)" class="mark-read-btn">
                  Tout marquer lu
                </button>
              }
            </div>
            <mat-divider></mat-divider>
            @if (notifications.length === 0) {
              <div class="notif-empty" (click)="$event.stopPropagation()">Aucune notification</div>
            }
            @for (n of notifications; track n.id) {
              <button mat-menu-item class="notif-item" [class.unread]="!n.read"
                      (click)="onNotifClick(n)">
                <div class="notif-content">
                  <div class="notif-message">{{ n.message }}</div>
                  <div class="notif-meta">
                    @if (n.boardName) {
                      <span class="notif-board">{{ n.boardName }}</span>
                    }
                    <span class="notif-time">{{ getTimeAgo(n.createdAt) }}</span>
                  </div>
                </div>
                @if (!n.read) {
                  <span class="unread-dot"></span>
                }
              </button>
            }
          </mat-menu>

          <!-- User avatar (desktop only) -->
          <button class="user-btn desktop-only" [matMenuTriggerFor]="userMenu">
            <span class="user-avatar">{{ user.firstName[0] }}</span>
          </button>
          <mat-menu #userMenu="matMenu">
            <div mat-menu-item disabled class="user-info">
              <span>{{ user.firstName }} {{ user.lastName }}</span>
              <small>{{ user.email }}</small>
            </div>
            <mat-divider></mat-divider>
            <button mat-menu-item (click)="authService.logout()">
              <mat-icon>logout</mat-icon> Deconnexion
            </button>
          </mat-menu>
        </div>
      }
    </nav>
  `,
  styles: [`
    .navbar {
      display: flex; align-items: center; height: 56px;
      padding: 0 20px;
      background: rgba(9,9,11,0.8);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      position: sticky; top: 0; z-index: 100;
    }
    .nav-left { display: flex; align-items: center; }
    .brand {
      display: flex; align-items: center; gap: 10px;
      cursor: pointer; text-decoration: none; color: inherit;
    }
    .brand-icon {
      width: 30px; height: 30px; border-radius: 8px;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      display: flex; align-items: center; justify-content: center;
      font-weight: 700; font-size: 16px; color: white;
    }
    .brand-text {
      font-weight: 600; font-size: 17px; letter-spacing: -0.02em;
    }
    .nav-center {
      display: flex; align-items: center; gap: 2px;
      margin-left: 32px;
    }
    .nav-link {
      display: flex; align-items: center; gap: 6px;
      padding: 6px 14px; border-radius: 6px;
      color: var(--text-secondary); font-size: 13px; font-weight: 500;
      text-decoration: none; transition: all var(--transition);
      cursor: pointer;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
    }
    .nav-link:hover { color: var(--text-primary); background: rgba(255,255,255,0.06); }
    .nav-link.active {
      color: var(--text-primary); background: rgba(255,255,255,0.08);
    }
    .nav-right {
      margin-left: auto;
      display: flex; align-items: center; gap: 4px;
    }
    .icon-btn {
      width: 36px; height: 36px; border-radius: 8px;
      background: none; border: none; color: var(--text-secondary);
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      transition: all var(--transition);
    }
    .icon-btn:hover { background: rgba(255,255,255,0.06); color: var(--text-primary); }
    .user-btn {
      width: 32px; height: 32px; border-radius: 50%;
      background: none; border: 1px solid rgba(255,255,255,0.1);
      color: var(--text-primary); cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      margin-left: 4px; padding: 0;
    }
    .user-avatar {
      width: 32px; height: 32px; border-radius: 50%;
      background: linear-gradient(135deg, #8b5cf6, #6d28d9);
      display: flex; align-items: center; justify-content: center;
      font-weight: 600; font-size: 13px; color: white;
    }
    .user-info {
      pointer-events: none !important;
    }
    ::ng-deep .user-info .mat-mdc-menu-item-text {
      display: flex !important;
      flex-direction: column !important;
      gap: 4px !important;
    }
    ::ng-deep .user-info .mat-mdc-menu-item-text span {
      font-weight: 500 !important;
      font-size: 13px !important;
      line-height: 1 !important;
    }
    ::ng-deep .user-info .mat-mdc-menu-item-text small {
      color: var(--text-muted) !important;
      font-size: 12px !important;
      line-height: 1 !important;
    }
    .mark-read-btn { color: var(--accent) !important; font-size: 12px !important; }
    .notif-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 10px 16px; min-width: 340px;
      strong { font-size: 14px; }
    }
    .notif-empty { padding: 20px; text-align: center; color: var(--text-muted); font-size: 13px; }
    .notif-item {
      height: auto !important; padding: 10px 16px !important;
      line-height: 1.3 !important; white-space: normal !important;
      display: flex !important; align-items: center !important;
    }
    .notif-item.unread { background: var(--accent-subtle) !important; }
    .notif-content { flex: 1; min-width: 0; }
    .notif-message { font-size: 13px; margin-bottom: 3px; }
    .notif-meta { display: flex; gap: 8px; font-size: 11px; color: var(--text-muted); }
    .notif-board { color: var(--accent); }
    .unread-dot {
      width: 7px; height: 7px; border-radius: 50%;
      background: var(--accent); flex-shrink: 0; margin-left: 8px;
    }

    /* Responsive */
    .mobile-only { display: none !important; }
    .desktop-only { display: flex; }

    @media (max-width: 768px) {
      .mobile-only { display: flex !important; }
      .desktop-only { display: none !important; }
      .navbar { padding: 0 12px; }
      .brand-text { display: none; }
      .notif-header { min-width: 280px; }
    }
  `]
})
export class NavbarComponent implements OnInit, OnDestroy {
  adminRole = Role.ADMIN;
  notifications: Notification[] = [];
  unreadCount = 0;
  private pollInterval: any;

  constructor(
    public authService: AuthService,
    private notificationService: NotificationService,
    private router: Router
  ) {}

  ngOnInit(): void {
    if (this.authService.isLoggedIn()) {
      this.notificationService.refreshUnreadCount();
      this.notificationService.unreadCount$.subscribe(c => this.unreadCount = c);
      // Poll every 30s
      this.pollInterval = setInterval(() => {
        if (this.authService.isLoggedIn()) {
          this.notificationService.refreshUnreadCount();
        }
      }, 30000);
    }
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  loadNotifications(): void {
    this.notificationService.getNotifications(30).subscribe({
      next: (notifs) => this.notifications = notifs
    });
  }

  onNotifClick(n: Notification): void {
    if (!n.read) {
      this.notificationService.markAsRead(n.id).subscribe(() => {
        n.read = true;
        this.unreadCount = Math.max(0, this.unreadCount - 1);
      });
    }
    if (n.boardId) {
      this.router.navigate(['/boards', n.boardId]);
    }
  }

  markAllRead(event: Event): void {
    event.stopPropagation();
    this.notificationService.markAllAsRead().subscribe(() => {
      this.notifications.forEach(n => n.read = true);
      this.unreadCount = 0;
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
}
