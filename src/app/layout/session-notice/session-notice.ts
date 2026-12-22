import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ProgressService } from '../../core/services/progress.service';

/**
 * Status messages about the account: an ended session, progress waiting to sync, and the result of
 * uploading this device's progress on first sign-in. Announced politely to screen readers.
 */
@Component({
  selector: 'app-session-notice',
  imports: [RouterLink],
  template: `
    <div class="notices" role="status" aria-live="polite">
      @if (auth.sessionExpired()) {
        <p class="notice warn">
          Your session has ended. Your progress on this page is kept on this device.
          <a [routerLink]="['/login']" [queryParams]="{ returnUrl: router.url }">Sign in again</a>
          <button type="button" class="btn btn-sm btn-ghost" (click)="auth.sessionExpired.set(false)">Dismiss</button>
        </p>
      }
      @if (offlineMessage(); as message) {
        <p class="notice">{{ message }}</p>
      }
      @if (progress.migration(); as m) {
        <p class="notice ok">
          Your progress from this device is now saved to your account.
          @if (m.noteConflicts.length) {
            {{ m.noteConflicts.length }} note(s) already existed in your account and were kept; this device's
            versions are still in its backup copy.
          }
          @if (m.skipped.length) {
            {{ m.skipped.length }} item(s) refer to lessons that no longer exist and were not copied.
          }
          <button type="button" class="btn btn-sm btn-ghost" (click)="progress.dismissMigrationNotice()">Dismiss</button>
        </p>
      }
    </div>
  `,
  styles: `
    .notices:empty { display: none; }
    .notice {
      display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem;
      margin: 0 0 1rem; padding: 0.625rem 0.875rem;
      border: 1px solid var(--border); border-radius: var(--radius);
      background: var(--surface-2); color: var(--text);
    }
    .warn { border-color: var(--warn); }
    .ok { border-color: var(--success); }
    .notice a { color: var(--accent-strong); font-weight: 600; }
  `,
})
export class SessionNotice {
  protected readonly auth = inject(AuthService);
  protected readonly progress = inject(ProgressService);
  protected readonly router = inject(Router);

  protected readonly offlineMessage = computed(() => {
    const pending = this.progress.pendingChanges();
    if (!this.auth.isAuthenticated() || pending === 0) {
      return '';
    }
    const status = this.progress.syncStatus();
    if (status === 'offline') {
      return `You are offline. ${pending} change(s) are saved on this device and will sync when you reconnect.`;
    }
    if (status === 'error') {
      return `${pending} change(s) could not be saved to your account yet. Retrying automatically.`;
    }
    return '';
  });
}
