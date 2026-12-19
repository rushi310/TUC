import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurriculumService } from '../../core/services/curriculum.service';
import { ProgressService } from '../../core/services/progress.service';
import { ThemeService } from '../../core/services/theme.service';
import { LayoutService } from '../layout.service';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink],
  template: `
    <header class="topbar">
      <button
        type="button"
        class="btn btn-ghost btn-icon menu"
        (click)="layout.toggleSidebar()"
        [attr.aria-expanded]="layout.sidebarOpen()"
        aria-controls="primary-nav"
        aria-label="Toggle navigation"
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>

      <a routerLink="/" class="brand" aria-label="FullStack Mastery home">
        <span class="logo" aria-hidden="true">
          <svg viewBox="0 0 32 32" width="28" height="28"><path d="M6 9l10-5 10 5-10 5z" /><path d="M6 15l10 5 10-5" /><path d="M6 21l10 5 10-5" /></svg>
        </span>
        <span class="brand-name">FullStack <span>Mastery</span></span>
      </a>

      <button type="button" class="search" (click)="layout.openPalette()" aria-haspopup="dialog" aria-keyshortcuts="Control+K /">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <span class="search-text">Search topics, lessons, diagrams</span>
        <kbd aria-hidden="true">Ctrl K</kbd>
      </button>

      <div class="actions">
        @if (resume(); as r) {
          <a class="btn btn-sm resume" [routerLink]="['/learn', r.domainId, r.topicId]">
            <span class="resume-label">Resume:</span> <span class="resume-title">{{ r.title }}</span>
          </a>
        }
        <button
          type="button"
          class="btn btn-ghost btn-icon"
          (click)="theme.toggle()"
          [attr.aria-label]="theme.theme() === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'"
        >
          @if (theme.theme() === 'dark') {
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></svg>
          } @else {
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" /></svg>
          }
        </button>
      </div>
    </header>
  `,
  styleUrl: './topbar.scss',
})
export class Topbar {
  protected readonly layout = inject(LayoutService);
  protected readonly theme = inject(ThemeService);
  private readonly progress = inject(ProgressService);
  private readonly curriculum = inject(CurriculumService);

  /** Resume learning from the last visited lesson (only if that lesson still exists). */
  protected readonly resume = computed(() => {
    const last = this.progress.lastVisited();
    return last && this.curriculum.hasLesson(last.domainId, last.topicId) ? last : undefined;
  });
}
