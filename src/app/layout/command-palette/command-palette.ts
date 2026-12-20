import { Component, computed, effect, ElementRef, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { SearchEntry, SearchKind, SearchService } from '../../core/services/search.service';
import { DOMAINS } from '../../content/domains';
import { LayoutService } from '../layout.service';

const FILTERS: { label: string; kinds?: SearchKind[] }[] = [
  { label: 'All' },
  { label: 'Topics', kinds: ['topic'] },
  { label: 'Modules', kinds: ['module'] },
  { label: 'Domains', kinds: ['domain', 'path'] },
  { label: 'Diagrams', kinds: ['diagram'] },
];

const KIND_LABEL: Record<SearchKind, string> = {
  domain: 'Domain',
  module: 'Module',
  topic: 'Topic',
  diagram: 'Diagram',
  path: 'Path',
};

@Component({
  selector: 'app-command-palette',
  template: `
    <dialog #dialog class="palette" aria-labelledby="palette-title" (close)="layout.closePalette()" (click)="onBackdrop($event)">
      <div class="panel">
        <h2 id="palette-title" class="visually-hidden">Search the curriculum</h2>
        <div class="field">
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input
            #input
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-controls="palette-results"
            [attr.aria-expanded]="results().length > 0"
            [attr.aria-activedescendant]="results().length ? 'palette-opt-' + active() : null"
            aria-label="Search topics, modules, domains and diagrams"
            placeholder="Search e.g. closures, HashMap, middleware, JWT…"
            [value]="query()"
            (input)="onInput($event)"
            (keydown)="onKey($event)"
          />
          <kbd aria-hidden="true">Esc</kbd>
        </div>

        <div class="filters" role="radiogroup" aria-label="Filter results">
          @for (f of filters; track f.label; let i = $index) {
            <button type="button" role="radio" class="chip filter" [attr.aria-checked]="filter() === i" (click)="setFilter(i)">
              {{ f.label }}
            </button>
          }
        </div>

        <div class="body">
          @if (loading()) {
            <p class="status">Loading curriculum index…</p>
          } @else if (!query().trim()) {
            <p class="status">Search {{ total() }} entries across all {{ domainCount }} domains. Use <kbd>↑</kbd> <kbd>↓</kbd> and <kbd>Enter</kbd>.</p>
          } @else if (!results().length) {
            <p class="status">No results for “{{ query() }}”.</p>
          }
          <ul id="palette-results" role="listbox" aria-label="Search results" class="results">
            @for (r of results(); track $index; let i = $index) {
              <li
                [id]="'palette-opt-' + i"
                role="option"
                class="result"
                [class.active]="i === active()"
                [attr.aria-selected]="i === active()"
                (click)="open(r)"
                (mousemove)="active.set(i)"
              >
                <span class="kind">{{ kindLabel[r.kind] }}</span>
                <span class="text">
                  <span class="title">{{ r.title }}</span>
                  <span class="context">{{ r.context }}</span>
                </span>
                @if (r.level) {
                  <span [class]="'level level-' + r.level">{{ r.level }}</span>
                }
                @if (r.kind === 'topic') {
                  <span class="lesson-flag">{{ r.hasLesson ? 'Lesson' : 'Syllabus' }}</span>
                }
              </li>
            }
          </ul>
        </div>
        <p class="visually-hidden" aria-live="polite">{{ query().trim() ? results().length + ' results' : '' }}</p>
      </div>
    </dialog>
  `,
  styleUrl: './command-palette.scss',
})
export class CommandPalette {
  protected readonly layout = inject(LayoutService);
  private readonly search = inject(SearchService);
  private readonly router = inject(Router);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly input = viewChild.required<ElementRef<HTMLInputElement>>('input');

  protected readonly filters = FILTERS;
  protected readonly kindLabel = KIND_LABEL;
  protected readonly query = signal('');
  protected readonly filter = signal(0);
  protected readonly active = signal(0);
  protected readonly loading = signal(false);
  private readonly index = signal<SearchEntry[]>([]);
  protected readonly total = computed(() => this.index().length);
  protected readonly domainCount = DOMAINS.length;

  protected readonly results = computed(() => {
    const kinds = this.filters[this.filter()].kinds;
    return this.search.query(this.index(), this.query(), kinds ? new Set(kinds) : undefined);
  });

  constructor() {
    effect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.layout.paletteOpen() && !dialog.open) {
        dialog.showModal();
        this.input().nativeElement.select();
        void this.ensureIndex();
      } else if (!this.layout.paletteOpen() && dialog.open) {
        dialog.close();
      }
    });
  }

  private async ensureIndex(): Promise<void> {
    if (this.index().length) {
      return;
    }
    this.loading.set(true);
    try {
      this.index.set(await this.search.loadIndex());
    } finally {
      this.loading.set(false);
    }
  }

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.active.set(0);
  }

  protected setFilter(i: number): void {
    this.filter.set(i);
    this.active.set(0);
    this.input().nativeElement.focus();
  }

  protected onKey(event: KeyboardEvent): void {
    const count = this.results().length;
    if (event.key === 'ArrowDown' && count) {
      event.preventDefault();
      this.active.update((a) => (a + 1) % count);
      this.scrollActive();
    } else if (event.key === 'ArrowUp' && count) {
      event.preventDefault();
      this.active.update((a) => (a - 1 + count) % count);
      this.scrollActive();
    } else if (event.key === 'Enter' && count) {
      event.preventDefault();
      this.open(this.results()[this.active()]);
    }
  }

  private scrollActive(): void {
    queueMicrotask(() => this.dialog().nativeElement.querySelector('.result.active')?.scrollIntoView({ block: 'nearest' }));
  }

  protected open(entry: SearchEntry): void {
    this.layout.closePalette();
    void this.router.navigate(entry.link, { fragment: entry.fragment });
  }

  protected onBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog().nativeElement) {
      this.layout.closePalette();
    }
  }
}
