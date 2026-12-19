import { Component, computed, inject, input, linkedSignal, resource, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { QUESTION_COUNTS } from '../../content/lesson-summaries';
import { InterviewQuestion } from '../../core/models/curriculum.models';
import { CurriculumService } from '../../core/services/curriculum.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';
import { RichText } from '../../shared/text/rich-text';

type LevelFilter = 'all' | InterviewQuestion['level'];

/** Question bank aggregated from every published lesson. Filterable by domain, level and text. */
@Component({
  selector: 'app-interview-page',
  imports: [RouterLink, Breadcrumbs, RichText],
  template: `
    <div class="page">
      <app-breadcrumbs [items]="[{ label: 'Dashboard', link: ['/'] }, { label: 'Interview question bank' }]" />
      <header class="page-header">
        <p class="eyebrow">Interview preparation</p>
        <h1>Interview question bank</h1>
        <p>
          Every question from every published lesson, with detailed answers in simple English. Levels run from beginner to
          scenario-based and production questions asked of developers with 3–5 years of experience.
        </p>
      </header>

      <div class="controls card">
        <div class="control">
          <label for="iq-domain">Domain</label>
          <select id="iq-domain" class="input" (change)="onDomain($event)">
            <option value="all" [selected]="domainFilter() === 'all'">All domains ({{ totalQuestions }})</option>
            @for (d of domainsWithQuestions; track d.id) {
              <option [value]="d.id" [selected]="domainFilter() === d.id">{{ d.title }} ({{ d.count }})</option>
            }
          </select>
        </div>
        <div class="control grow">
          <label for="iq-text">Search questions</label>
          <input id="iq-text" class="input" type="search" placeholder="e.g. closure, bucket, next()" [value]="text()" (input)="onText($event)" />
        </div>
        <div class="control full">
          <span class="label" id="iq-level">Level</span>
          <div class="filters" role="radiogroup" aria-labelledby="iq-level">
            @for (l of levels; track l) {
              <button type="button" role="radio" class="chip filter" [attr.aria-checked]="level() === l" (click)="level.set(l)">
                {{ l === 'all' ? 'All levels' : l }}
              </button>
            }
          </div>
        </div>
      </div>

      <p class="muted" role="status">{{ lessons.isLoading() ? 'Loading questions…' : filtered().length + ' questions' }}</p>

      <div class="qa-list">
        @for (q of filtered(); track q.domainId + q.topicId + q.question) {
          <details class="qa">
            <summary>
              <span [class]="'level level-' + q.level">{{ q.level }}</span>
              <span class="q">{{ q.question }}</span>
            </summary>
            <div class="answer">
              <p class="prose"><app-rich-text [value]="q.answer" /></p>
              <a class="small" [routerLink]="['/learn', q.domainId, q.topicId]">From the lesson: {{ q.lessonTitle }} ({{ q.domainTitle }})</a>
            </div>
          </details>
        } @empty {
          @if (!lessons.isLoading()) {
            <p class="empty-state">No questions match these filters.</p>
          }
        }
      </div>
    </div>
  `,
  styles: `
    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 14px;
      margin-bottom: 16px;
    }
    .control {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 220px;
    }
    .control.grow {
      flex: 1;
    }
    .control.full {
      flex-basis: 100%;
    }
    label,
    .label {
      font-size: 0.8rem;
      font-weight: 650;
      color: var(--text-muted);
    }
    .filters {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }
    .filter {
      font: inherit;
      font-size: 0.8rem;
      cursor: pointer;
      text-transform: capitalize;
    }
    .filter[aria-checked='true'] {
      color: var(--accent);
      border-color: var(--accent);
      background: var(--accent-soft);
    }
    .qa-list {
      display: grid;
      gap: 8px;
    }
    .qa {
      border: 1px solid var(--border);
      border-radius: var(--radius);
      background: var(--surface);
      overflow-wrap: anywhere; /* questions may contain long code */
    }
    .qa summary {
      display: flex;
      gap: 10px;
      align-items: baseline;
      padding: 12px 14px;
      cursor: pointer;
      font-weight: 580;
    }
    .q {
      flex: 1;
    }
    .answer {
      padding: 0 14px 14px;
      color: var(--text-muted);
    }
    .answer p {
      white-space: pre-line;
    }
  `,
})
export class InterviewPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly router = inject(Router);

  /** Optional ?domain= query parameter. `all` loads every domain, so it is opt-in. */
  readonly domain = input<string>();

  protected readonly domainsWithQuestions = this.curriculum.domains
    .filter((d) => d.id in QUESTION_COUNTS)
    .map((d) => ({ id: d.id, title: d.title, count: QUESTION_COUNTS[d.id] }));
  protected readonly totalQuestions = this.domainsWithQuestions.reduce((n, d) => n + d.count, 0);

  protected readonly levels: LevelFilter[] = ['all', 'beginner', 'intermediate', 'advanced', 'scenario', 'production'];
  protected readonly domainFilter = linkedSignal(() => this.domain() || (this.domainsWithQuestions[0]?.id ?? 'all'));
  protected readonly level = signal<LevelFilter>('all');
  protected readonly text = signal('');

  protected readonly lessons = resource({
    params: () => this.domainFilter(),
    loader: ({ params }) => this.curriculum.loadLessons(params === 'all' ? undefined : params),
  });

  private readonly all = computed(() =>
    (this.lessons.value() ?? []).flatMap((l) =>
      l.interview.map((q) => ({
        ...q,
        domainId: l.domainId,
        topicId: l.topicId,
        lessonTitle: l.title,
        domainTitle: this.curriculum.domain(l.domainId)?.title ?? l.domainId,
      })),
    ),
  );

  protected readonly filtered = computed(() => {
    const lv = this.level();
    const terms = this.text().toLowerCase().split(/\s+/).filter(Boolean);
    return this.all().filter(
      (q) =>
        (lv === 'all' || q.level === lv) &&
        terms.every((t) => `${q.question} ${q.answer}`.toLowerCase().includes(t)),
    );
  });

  protected onDomain(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.domainFilter.set(value);
    void this.router.navigate([], { queryParams: { domain: value }, replaceUrl: true });
  }

  protected onText(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }
}
