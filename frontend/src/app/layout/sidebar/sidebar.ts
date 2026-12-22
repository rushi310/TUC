import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { DOMAIN_GROUPS } from '../../content/domains';
import { CurriculumService } from '../../core/services/curriculum.service';
import { ProgressService } from '../../core/services/progress.service';
import { LayoutService } from '../layout.service';

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <nav id="primary-nav" class="sidebar" [class.open]="layout.sidebarOpen()" aria-label="Primary">
      <ul class="list">
        @for (item of primary; track item.link) {
          <li>
            <a
              class="item"
              [routerLink]="item.link"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: item.link === '/' }"
              ariaCurrentWhenActive="page"
            >
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path [attr.d]="item.icon" /></svg>
              {{ item.label }}
            </a>
          </li>
        }
      </ul>

      @for (group of groups(); track group.name) {
        <div class="group">
          <h2 class="group-title" [id]="'nav-' + $index">{{ group.name }}</h2>
          <ul class="list" [attr.aria-labelledby]="'nav-' + $index">
            @for (d of group.domains; track d.id) {
              <li>
                <a class="item" [routerLink]="['/learn', d.id]" routerLinkActive="active" ariaCurrentWhenActive="page">
                  <span class="mark mark-sm" [style.--hue]="d.hue" aria-hidden="true">{{ d.mark }}</span>
                  <span class="name">{{ d.shortTitle }}</span>
                  @if (d.lessons) {
                    <span class="count" [attr.aria-label]="d.done + ' of ' + d.lessons + ' lessons complete'">{{ d.done }}/{{ d.lessons }}</span>
                  }
                </a>
              </li>
            }
          </ul>
        </div>
      }
    </nav>
  `,
  styleUrl: './sidebar.scss',
})
export class Sidebar {
  protected readonly layout = inject(LayoutService);
  private readonly curriculum = inject(CurriculumService);
  private readonly progress = inject(ProgressService);

  protected readonly primary = [
    { label: 'Dashboard', link: '/', icon: 'M3 12l9-8 9 8M5 10v10h5v-6h4v6h5V10' },
    { label: 'Learning Paths', link: '/paths', icon: 'M4 19h4l3-14h2l3 14h4M7 12h10' },
    { label: 'Interactive Diagrams', link: '/diagrams', icon: 'M4 5h6v6H4zM14 13h6v6h-6zM10 8h4v8' },
    { label: 'Interview Bank', link: '/interview', icon: 'M5 4h14v12H9l-4 4zM9 9h6M9 12h4' },
    { label: 'My Library', link: '/library', icon: 'M6 3h12v18l-6-4-6 4z' },
  ];

  protected readonly groups = computed(() => {
    // Reading completed() makes the counters reactive to progress changes.
    this.progress.completed();
    return DOMAIN_GROUPS.map((name) => ({
      name,
      domains: this.curriculum.domains
        .filter((d) => d.group === name)
        .map((d) => ({
          ...d,
          lessons: this.curriculum.lessonCount(d.id),
          done: this.progress.completedIn(d.id),
        })),
    }));
  });
}
