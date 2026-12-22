import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../auth/auth.models';

export interface ProgressSnapshot {
  version: 1;
  completed: string[];
  bookmarks: string[];
  recent: { domainId: string; topicId: string; title: string; at: number }[];
  notes: Record<string, string>;
  quizzes: Record<string, { score: number; total: number }>;
}

export interface ImportResult {
  importId: string;
  replayed: boolean;
  imported: { completed: number; bookmarks: number; notes: number; quizzes: number; recent: number };
  skipped: string[];
  noteConflicts: string[];
  state: ProgressSnapshot;
}

/** One change to send to the API. Lesson keys are `${domainId}/${topicId}`. */
export type SyncOp =
  | { kind: 'progress' | 'bookmark'; key: string; on: boolean }
  | { kind: 'note'; key: string; text: string }
  | { kind: 'quiz'; key: string; score: number; total: number }
  | { kind: 'view'; key: string };

/** Thin typed wrapper over the learner-data endpoints. Authentication is added by the interceptor. */
@Service()
export class LearningApi {
  private readonly http = inject(HttpClient);

  state(): Promise<ProgressSnapshot> {
    return firstValueFrom(this.http.get<{ state: ProgressSnapshot }>(`${API_BASE}/me/state`)).then((r) => r.state);
  }

  importLocal(importId: string, state: ProgressSnapshot): Promise<ImportResult> {
    return firstValueFrom(this.http.post<ImportResult>(`${API_BASE}/me/import`, { importId, state }));
  }

  send(op: SyncOp): Promise<unknown> {
    const path = op.key.split('/').map(encodeURIComponent).join('/');
    switch (op.kind) {
      case 'progress':
      case 'bookmark': {
        const url = `${API_BASE}/${op.kind === 'progress' ? 'progress' : 'bookmarks'}/${path}`;
        return firstValueFrom(op.on ? this.http.put(url, null) : this.http.delete(url));
      }
      case 'note':
        return firstValueFrom(this.http.put(`${API_BASE}/notes/${path}`, { text: op.text }));
      case 'quiz':
        return firstValueFrom(this.http.post(`${API_BASE}/quiz-results`, { lessonKey: op.key, score: op.score, total: op.total }));
      case 'view':
        return firstValueFrom(this.http.post(`${API_BASE}/activity`, { type: 'lesson_viewed', lessonKey: op.key }));
    }
  }
}
