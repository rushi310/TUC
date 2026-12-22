import { DOCUMENT, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export type Theme = 'dark' | 'light';
const STORAGE_KEY = 'fsm.theme';

/** Dark-first theme. The initial theme is applied by an inline script in index.html to avoid a flash. */
@Service()
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly theme = signal<Theme>('dark');

  init(): void {
    if (!this.isBrowser) {
      return;
    }
    const current = this.document.documentElement.dataset['theme'];
    this.theme.set(current === 'light' ? 'light' : 'dark');
  }

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.theme.set(next);
    this.document.documentElement.dataset['theme'] = next;
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // ignore
      }
    }
  }
}
