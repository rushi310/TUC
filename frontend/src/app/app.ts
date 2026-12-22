import { afterNextRender, Component, DestroyRef, DOCUMENT, inject } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from './core/auth/auth.service';
import { ProgressService } from './core/services/progress.service';
import { ThemeService } from './core/services/theme.service';
import { CommandPalette } from './layout/command-palette/command-palette';
import { LayoutService } from './layout/layout.service';
import { Sidebar } from './layout/sidebar/sidebar';
import { SessionNotice } from './layout/session-notice/session-notice';
import { Topbar } from './layout/topbar/topbar';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Sidebar, Topbar, CommandPalette, SessionNotice],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  host: {
    '(document:keydown)': 'onGlobalKey($event)',
  },
})
export class App {
  private readonly document = inject(DOCUMENT);
  private readonly router = inject(Router);
  protected readonly layout = inject(LayoutService);

  constructor() {
    const progress = inject(ProgressService);
    const theme = inject(ThemeService);
    const auth = inject(AuthService);

    // Browser-only state is read after hydration so server and client renders match.
    afterNextRender(() => {
      progress.init();
      theme.init();
      // Restores a signed-in session from the refresh cookie; visitors without one stay anonymous.
      void auth.restore();
    });

    // Focus management: after navigating to a different page, move focus to the main region
    // so keyboard and screen-reader users start at the new content. In-page anchors are left alone.
    let previousPath = this.router.url.split('#')[0];
    const sub = this.router.events.pipe(filter((e): e is NavigationEnd => e instanceof NavigationEnd)).subscribe((e) => {
      const path = e.urlAfterRedirects.split('#')[0];
      this.layout.sidebarOpen.set(false);
      if (path !== previousPath) {
        previousPath = path;
        this.document.getElementById('main')?.focus({ preventScroll: true });
      }
    });
    inject(DestroyRef).onDestroy(() => sub.unsubscribe());
  }

  protected focusMain(event: Event): void {
    event.preventDefault();
    this.document.getElementById('main')?.focus();
  }

  protected onGlobalKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    const typing = !!target?.closest('input, textarea, select, [contenteditable="true"]');
    if ((event.key === 'k' || event.key === 'K') && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      this.layout.openPalette();
    } else if (event.key === '/' && !typing) {
      event.preventDefault();
      this.layout.openPalette();
    }
  }
}
