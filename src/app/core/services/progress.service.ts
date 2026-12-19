import { computed, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface RecentLesson {
  domainId: string;
  topicId: string;
  title: string;
  at: number;
}

export interface QuizResult {
  score: number;
  total: number;
}

interface ProgressState {
  version: 1;
  completed: string[];
  bookmarks: string[];
  recent: RecentLesson[];
  notes: Record<string, string>;
  quizzes: Record<string, QuizResult>;
}

const STORAGE_KEY = 'fsm.progress.v1';
const MAX_RECENT = 12;

const EMPTY: ProgressState = { version: 1, completed: [], bookmarks: [], recent: [], notes: {}, quizzes: {} };

/**
 * Learner progress: completion, bookmarks, recently viewed, notes and quiz scores.
 *
 * Persistence is local (localStorage) behind this single service so it can later be swapped for the
 * authenticated REST API described in docs/ARCHITECTURE.md without touching any component.
 * State is only read in the browser after hydration (see App), so server and client renders match.
 */
@Service()
export class ProgressService {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly state = signal<ProgressState>(EMPTY);

  readonly ready = signal(false);
  readonly completed = computed(() => new Set(this.state().completed));
  readonly bookmarks = computed(() => this.state().bookmarks);
  readonly bookmarkSet = computed(() => new Set(this.state().bookmarks));
  readonly recent = computed(() => this.state().recent);
  readonly lastVisited = computed<RecentLesson | undefined>(() => this.state().recent[0]);
  readonly notes = computed(() => this.state().notes);
  readonly quizzes = computed(() => this.state().quizzes);

  /** Load persisted state. Called once, in the browser, after the first render. */
  init(): void {
    if (!this.isBrowser || this.ready()) {
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ProgressState>;
        this.state.set({
          version: 1,
          completed: Array.isArray(parsed.completed) ? parsed.completed : [],
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          recent: Array.isArray(parsed.recent) ? parsed.recent : [],
          notes: parsed.notes && typeof parsed.notes === 'object' ? parsed.notes : {},
          quizzes: parsed.quizzes && typeof parsed.quizzes === 'object' ? parsed.quizzes : {},
        });
      }
    } catch {
      // Corrupt or inaccessible storage: start fresh rather than break the app.
    }
    this.ready.set(true);
  }

  isCompleted(key: string): boolean {
    return this.completed().has(key);
  }

  toggleCompleted(key: string): void {
    this.patch((s) => ({ ...s, completed: toggle(s.completed, key) }));
  }

  isBookmarked(key: string): boolean {
    return this.bookmarkSet().has(key);
  }

  toggleBookmark(key: string): void {
    this.patch((s) => ({ ...s, bookmarks: toggle(s.bookmarks, key) }));
  }

  recordVisit(entry: Omit<RecentLesson, 'at'>): void {
    if (!this.isBrowser) {
      return;
    }
    this.patch((s) => ({
      ...s,
      recent: [
        { ...entry, at: Date.now() },
        ...s.recent.filter((r) => !(r.domainId === entry.domainId && r.topicId === entry.topicId)),
      ].slice(0, MAX_RECENT),
    }));
  }

  setNote(key: string, text: string): void {
    this.patch((s) => {
      const notes = { ...s.notes };
      if (text.trim()) {
        notes[key] = text;
      } else {
        delete notes[key];
      }
      return { ...s, notes };
    });
  }

  saveQuiz(key: string, result: QuizResult): void {
    this.patch((s) => ({ ...s, quizzes: { ...s.quizzes, [key]: result } }));
  }

  /** Completed lesson count for keys starting with `${domainId}/`. */
  completedIn(domainId: string): number {
    const prefix = `${domainId}/`;
    let count = 0;
    for (const key of this.completed()) {
      if (key.startsWith(prefix)) {
        count++;
      }
    }
    return count;
  }

  reset(): void {
    this.patch(() => EMPTY);
  }

  private patch(fn: (s: ProgressState) => ProgressState): void {
    // Never write before stored state is loaded, or an early write would overwrite saved progress.
    if (!this.ready()) {
      return;
    }
    this.state.update(fn);
    if (this.isBrowser) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state()));
      } catch {
        // Quota exceeded or storage disabled — keep in-memory state.
      }
    }
  }
}

function toggle(list: string[], key: string): string[] {
  return list.includes(key) ? list.filter((k) => k !== key) : [...list, key];
}
