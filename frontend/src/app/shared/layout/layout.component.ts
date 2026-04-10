import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './navbar.component';

@Component({
  selector: 'app-layout',
  standalone: true,
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <app-navbar></app-navbar>
    <main>
      <router-outlet></router-outlet>
    </main>
  `,
  styles: [`
    main {
      padding: 28px 32px;
      min-height: calc(100vh - 56px);
      background: var(--bg-primary);
    }
    @media (max-width: 768px) {
      main { padding: 16px 12px; }
    }
  `]
})
export class LayoutComponent {}
