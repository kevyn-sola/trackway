import { Routes } from '@angular/router';
import { authGuard, adminGuard, guestGuard } from './shared/guards/auth.guard';
import { LayoutComponent } from './shared/layout/layout.component';

export const routes: Routes = [
  {
    path: 'shared/:token',
    loadComponent: () => import('./shared-roadmap/shared-roadmap.component').then(m => m.SharedRoadmapComponent)
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () => import('./auth/register/register.component').then(m => m.RegisterComponent)
  },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () => import('./home/home.component').then(m => m.HomeComponent)
      },
      {
        path: 'boards',
        loadComponent: () => import('./boards/board-list/board-list.component').then(m => m.BoardListComponent)
      },
      {
        path: 'boards/:id',
        loadComponent: () => import('./boards/board-detail/board-detail.component').then(m => m.BoardDetailComponent)
      },
      {
        path: 'roadmaps',
        loadComponent: () => import('./roadmaps/roadmap-list/roadmap-list.component').then(m => m.RoadmapListComponent)
      },
      {
        path: 'roadmaps/:id',
        loadComponent: () => import('./roadmaps/roadmap-detail/roadmap-detail.component').then(m => m.RoadmapDetailComponent)
      },
      {
        path: 'admin/users',
        canActivate: [adminGuard],
        loadComponent: () => import('./admin/users/users.component').then(m => m.UsersComponent)
      }
    ]
  }
];
