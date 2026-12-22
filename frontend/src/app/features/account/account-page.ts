import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { AuthService, apiErrorMessage } from '../../core/auth/auth.service';
import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-account-page',
  imports: [DatePipe, RouterLink],
  template: `
    <div class="page">
      <header class="page-header">
        <h1>Your account</h1>
        <p>Progress, bookmarks, notes and quiz scores are saved to this account and follow you across devices.</p>
      </header>

      @if (auth.user(); as user) {
        <section class="card section" aria-labelledby="profile-title">
          <h2 id="profile-title">Profile</h2>
          <dl>
            <dt>Name</dt>
            <dd>{{ user.name }}</dd>
            <dt>Email</dt>
            <dd>{{ user.email }}</dd>
            <dt>Member since</dt>
            <dd>{{ user.createdAt | date: 'longDate' }}</dd>
          </dl>
        </section>

        <section class="card section" aria-labelledby="sync-title">
          <h2 id="sync-title">Sync</h2>
          <p role="status">{{ syncText() }}</p>
          <p>
            {{ progress.completed().size }} lessons completed, {{ progress.bookmarks().length }} bookmarks.
            <a routerLink="/library">Open your library</a>
          </p>
        </section>

        <section class="card section" aria-labelledby="sessions-title">
          <h2 id="sessions-title">Sessions</h2>
          @if (error()) {
            <p class="error" role="alert">{{ error() }}</p>
          }
          <div class="actions">
            <button type="button" class="btn" (click)="signOut()" [disabled]="busy()">Sign out</button>
            <button type="button" class="btn btn-ghost" (click)="signOutEverywhere()" [disabled]="busy()">Sign out of all devices</button>
          </div>
        </section>
      }
    </div>
  `,
  styles: `
    .section { margin-bottom: 1.25rem; }
    dl { display: grid; grid-template-columns: max-content 1fr; gap: 0.375rem 1rem; margin: 0; }
    dt { font-weight: 600; color: var(--text-muted); }
    dd { margin: 0; overflow-wrap: anywhere; }
    .actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }
    .error { color: var(--danger); }
    a { color: var(--accent-strong); font-weight: 600; }
  `,
})
export class AccountPage {
  protected readonly auth = inject(AuthService);
  protected readonly progress = inject(ProgressService);
  private readonly router = inject(Router);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected readonly syncText = computed(() => {
    const pending = this.progress.pendingChanges();
    switch (this.progress.syncStatus()) {
      case 'syncing':
        return 'Saving changes to your account…';
      case 'offline':
        return `Offline: ${pending} change(s) wait on this device and sync when you reconnect.`;
      case 'error':
        return `${pending} change(s) not saved yet. Retrying automatically.`;
      default:
        return pending ? `${pending} change(s) waiting to sync.` : 'All changes are saved to your account.';
    }
  });

  protected async signOut(): Promise<void> {
    this.busy.set(true);
    await this.auth.logout();
    this.busy.set(false);
    await this.router.navigateByUrl('/');
  }

  protected async signOutEverywhere(): Promise<void> {
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.logoutEverywhere();
      await this.router.navigateByUrl('/');
    } catch (err) {
      this.error.set(apiErrorMessage(err));
    } finally {
      this.busy.set(false);
    }
  }
}
