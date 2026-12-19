import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurriculumService } from '../../core/services/curriculum.service';
import { ProgressService } from '../../core/services/progress.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';

@Component({
  selector: 'app-paths-page',
  imports: [RouterLink, Breadcrumbs],
  template: `
    <div class="page">
      <app-breadcrumbs [items]="[{ label: 'Dashboard', link: ['/'] }, { label: 'Learning paths' }]" />
      <header class="page-header">
        <p class="eyebrow">End-to-end paths</p>
        <h1>Learning paths</h1>
        <p>
          Two complete routes to a full-stack role. Both start with the same shared foundations (marked
          <span class="chip shared-chip">Shared</span>), so if you switch paths you never repeat work.
        </p>
      </header>

      @for (p of paths(); track p.id) {
        <section class="path card" [id]="p.id" [attr.aria-labelledby]="p.id + '-title'">
          <div class="path-head">
            <div>
              <p class="eyebrow">{{ p.tagline }}</p>
              <h2 [id]="p.id + '-title'">{{ p.title }}</h2>
              <p class="muted">{{ p.description }}</p>
            </div>
            <div class="path-stat">
              <span class="big">{{ p.done }}/{{ p.lessons }}</span>
              <span class="subtle small">published lessons complete</span>
            </div>
          </div>
          <ol class="steps">
            @for (s of p.steps; track s.domainId; let i = $index) {
              <li class="step">
                <span class="step-num" aria-hidden="true">{{ i + 1 }}</span>
                <a class="step-card" [routerLink]="['/learn', s.domainId]">
                  <span class="mark mark-sm" [style.--hue]="s.domain?.hue" aria-hidden="true">{{ s.domain?.mark }}</span>
                  <span class="step-text">
                    <span class="step-title">{{ s.domain?.title }}</span>
                    <span class="subtle small">{{ s.note }}</span>
                  </span>
                  @if (s.shared) {
                    <span class="chip shared-chip">Shared</span>
                  }
                </a>
              </li>
            }
          </ol>
        </section>
      }
    </div>
  `,
  styles: `
    .path {
      margin-bottom: 24px;
      padding: 24px;
      scroll-margin-top: calc(var(--topbar-h) + 16px);
    }
    .path-head {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      flex-wrap: wrap;
    }
    .path-head p.muted {
      max-width: 70ch;
    }
    .path-stat {
      display: flex;
      flex-direction: column;
      align-items: flex-end;
    }
    .big {
      font-size: 1.8rem;
      font-weight: 750;
    }
    .steps {
      list-style: none;
      margin: 16px 0 0;
      padding: 0;
      display: grid;
      gap: 8px;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    }
    .step {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .step-num {
      width: 24px;
      flex: none;
      text-align: right;
      font-size: 0.8rem;
      font-weight: 700;
      color: var(--text-subtle);
    }
    .step-card {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: var(--radius);
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      text-decoration: none;
    }
    .step-card:hover {
      border-color: var(--accent);
    }
    .step-text {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .step-title {
      font-weight: 620;
    }
    .shared-chip {
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }
  `,
})
export class PathsPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly progress = inject(ProgressService);

  protected readonly paths = computed(() => {
    this.progress.completed();
    const all = this.curriculum.paths;
    const counts = new Map<string, number>();
    for (const p of all) for (const s of p.steps) counts.set(s.domainId, (counts.get(s.domainId) ?? 0) + 1);
    return all.map((p) => ({
      ...p,
      lessons: p.steps.reduce((n, s) => n + this.curriculum.lessonCount(s.domainId), 0),
      done: p.steps.reduce((n, s) => n + this.progress.completedIn(s.domainId), 0),
      steps: p.steps.map((s) => ({
        ...s,
        domain: this.curriculum.domain(s.domainId),
        shared: (counts.get(s.domainId) ?? 0) === all.length,
      })),
    }));
  });
}
