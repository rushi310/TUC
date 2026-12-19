import { Component, computed, inject, resource, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurriculumService } from '../../core/services/curriculum.service';
import { ProgressService } from '../../core/services/progress.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';

interface Entry {
  key: string;
  domainId: string;
  topicId: string;
  title: string;
  domainTitle: string;
}

@Component({
  selector: 'app-library-page',
  imports: [RouterLink, Breadcrumbs],
  template: `
    <div class="page">
      <app-breadcrumbs [items]="[{ label: 'Dashboard', link: ['/'] }, { label: 'My library' }]" />
      <header class="page-header">
        <h1>My library</h1>
        <p>Bookmarks, notes, quiz scores and recently viewed lessons. Stored in this browser.</p>
      </header>

      @if (!progress.ready()) {
        <p class="muted" role="status">Loading your library…</p>
      } @else {
        <section class="section" aria-labelledby="bm-title">
          <h2 id="bm-title">Bookmarks</h2>
          @if (bookmarks().length) {
            <ul class="list">
              @for (b of bookmarks(); track b.key) {
                <li class="row card">
                  <a [routerLink]="['/learn', b.domainId, b.topicId]">{{ b.title }}</a>
                  <span class="subtle small">{{ b.domainTitle }}</span>
                  <button type="button" class="btn btn-sm btn-ghost" (click)="progress.toggleBookmark(b.key)" [attr.aria-label]="'Remove bookmark ' + b.title">Remove</button>
                </li>
              }
            </ul>
          } @else {
            <p class="empty-state">No bookmarks yet. Press <kbd>B</kbd> on any lesson to bookmark it.</p>
          }
        </section>

        <section class="section" aria-labelledby="notes-title">
          <h2 id="notes-title">Notes</h2>
          @if (notes().length) {
            <ul class="list">
              @for (n of notes(); track n.key) {
                <li class="card note">
                  <a [routerLink]="['/learn', n.domainId, n.topicId]" fragment="notes">{{ n.title }}</a>
                  <span class="subtle small">{{ n.domainTitle }}</span>
                  <p class="note-text">{{ n.text }}</p>
                </li>
              }
            </ul>
          } @else {
            <p class="empty-state">No notes yet. Every lesson ends with a notes box.</p>
          }
        </section>

        <section class="section" aria-labelledby="recent-title">
          <h2 id="recent-title">Recently viewed</h2>
          @if (progress.recent().length) {
            <ul class="list">
              @for (r of progress.recent(); track r.domainId + r.topicId) {
                <li class="row card">
                  <a [routerLink]="['/learn', r.domainId, r.topicId]">{{ r.title }}</a>
                  <span class="subtle small">{{ domainTitle(r.domainId) }}</span>
                  @if (quiz(r.domainId + '/' + r.topicId); as q) {
                    <span class="chip">Quiz {{ q.score }}/{{ q.total }}</span>
                  }
                </li>
              }
            </ul>
          } @else {
            <p class="empty-state">Lessons you open will appear here.</p>
          }
        </section>

        <section class="section" aria-labelledby="reset-title">
          <h2 id="reset-title">Reset progress</h2>
          @if (!confirming()) {
            <button type="button" class="btn" (click)="confirming.set(true)">Reset all progress…</button>
          } @else {
            <div class="card confirm" role="alertdialog" aria-labelledby="confirm-text">
              <p id="confirm-text">This deletes completion, bookmarks, notes, quiz scores and history in this browser. Continue?</p>
              <button type="button" class="btn" (click)="confirming.set(false)">Cancel</button>
              <button type="button" class="btn danger" (click)="reset()">Yes, reset everything</button>
            </div>
          }
        </section>
      }
    </div>
  `,
  styles: `
    .list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 8px;
    }
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      flex-wrap: wrap;
    }
    .row a {
      font-weight: 600;
    }
    .row .btn {
      margin-left: auto;
    }
    .note {
      padding: 14px 16px;
    }
    .note a {
      font-weight: 600;
      margin-right: 10px;
    }
    .note-text {
      margin: 8px 0 0;
      white-space: pre-wrap;
      color: var(--text-muted);
    }
    .confirm {
      display: flex;
      gap: 10px;
      align-items: center;
      flex-wrap: wrap;
    }
    .confirm p {
      margin: 0;
      flex-basis: 100%;
    }
    .danger {
      color: var(--danger);
      border-color: var(--danger);
    }
  `,
})
export class LibraryPage {
  private readonly curriculum = inject(CurriculumService);
  protected readonly progress = inject(ProgressService);
  protected readonly confirming = signal(false);

  /** Topic titles come from the syllabi so bookmarks resolve without loading every lesson. */
  private readonly titles = resource({
    loader: async () => {
      const map = new Map<string, string>();
      for (const s of await this.curriculum.loadAllSyllabi()) {
        for (const m of s.modules) for (const t of m.topics) map.set(`${s.id}/${t.id}`, t.title);
      }
      return map;
    },
  });

  protected readonly bookmarks = computed(() => this.progress.bookmarks().map((k) => this.entry(k)));
  protected readonly notes = computed(() =>
    Object.entries(this.progress.notes()).map(([k, text]) => ({ ...this.entry(k), text })),
  );

  protected domainTitle(id: string): string {
    return this.curriculum.domain(id)?.title ?? id;
  }

  protected quiz(key: string) {
    return this.progress.quizzes()[key];
  }

  protected reset(): void {
    this.progress.reset();
    this.confirming.set(false);
  }

  private entry(key: string): Entry {
    const [domainId, topicId] = key.split('/');
    return {
      key,
      domainId,
      topicId,
      title: this.titles.value()?.get(key) ?? topicId,
      domainTitle: this.domainTitle(domainId),
    };
  }
}
