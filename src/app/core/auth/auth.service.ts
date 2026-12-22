import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { computed, DestroyRef, inject, PLATFORM_ID, Service, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { firstValueFrom } from 'rxjs';
import { API_BASE, type ApiErrorBody, type AuthStatus, CSRF_HEADER, type PublicUser, type SessionResponse } from './auth.models';

/** Refresh this long before the access token expires, so requests do not race the expiry. */
const EARLY_REFRESH_MS = 30_000;
const CHANNEL = 'tuc-auth';

/**
 * The browser's sign-in session.
 *
 * The access token lives only in memory, never in localStorage. The refresh token is an HttpOnly cookie
 * scoped to /api/v1/auth, so scripts cannot read it. A page load restores the session by calling refresh.
 * Refreshes are single-flight: concurrent callers share one request.
 */
@Service()
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly channel = this.isBrowser && 'BroadcastChannel' in globalThis ? new BroadcastChannel(CHANNEL) : null;

  private token: string | null = null;
  private tokenExpiresAt = 0;
  private inflight: Promise<string | null> | null = null;

  readonly user = signal<PublicUser | null>(null);
  readonly status = signal<AuthStatus>('unknown');
  readonly isAuthenticated = computed(() => this.status() === 'authenticated');
  /** Set when a signed-in session ends without the user signing out (expired or revoked). */
  readonly sessionExpired = signal(false);

  constructor() {
    // Keep tabs in step: signing out in one tab signs out the others; signing in lets them restore.
    if (this.channel) {
      this.channel.onmessage = (event: MessageEvent<{ type: 'logout' | 'login' }>) => {
        if (event.data?.type === 'logout') {
          this.clear(false);
        } else if (event.data?.type === 'login' && !this.isAuthenticated()) {
          void this.refresh();
        }
      };
      inject(DestroyRef).onDestroy(() => this.channel?.close());
    }
  }

  /** The current access token, if any. Used by the interceptor. */
  accessToken(): string | null {
    return this.token;
  }

  /** True when the token is missing or about to expire. */
  tokenIsStale(): boolean {
    return !this.token || Date.now() > this.tokenExpiresAt - EARLY_REFRESH_MS;
  }

  /** Called once in the browser at startup. Anonymous visitors simply end up 'anonymous'. */
  async restore(): Promise<void> {
    if (!this.isBrowser || this.status() !== 'unknown') {
      return;
    }
    await this.refresh();
  }

  async login(email: string, password: string): Promise<PublicUser> {
    const session = await firstValueFrom(this.http.post<SessionResponse>(`${API_BASE}/auth/login`, { email, password }));
    return this.accept(session);
  }

  async register(name: string, email: string, password: string): Promise<PublicUser> {
    const session = await firstValueFrom(this.http.post<SessionResponse>(`${API_BASE}/auth/register`, { name, email, password }));
    return this.accept(session);
  }

  async logout(): Promise<void> {
    try {
      await firstValueFrom(this.http.post(`${API_BASE}/auth/logout`, null, { headers: csrfHeaders() }));
    } catch {
      // Even if the server cannot be reached, forget the session locally.
    }
    this.clear(false);
    this.channel?.postMessage({ type: 'logout' });
  }

  /** Ends every session of this account, on all devices. */
  async logoutEverywhere(): Promise<void> {
    await firstValueFrom(this.http.post(`${API_BASE}/auth/logout-all`, null));
    this.clear(false);
    this.channel?.postMessage({ type: 'logout' });
  }

  /**
   * Gets a fresh access token using the refresh cookie. Returns null when there is no valid session.
   * Shared by every caller that asks while one is already in flight.
   */
  refresh(): Promise<string | null> {
    if (!this.isBrowser) {
      return Promise.resolve(null);
    }
    this.inflight ??= this.doRefresh().finally(() => {
      this.inflight = null;
    });
    return this.inflight;
  }

  private async doRefresh(retried = false): Promise<string | null> {
    try {
      const session = await firstValueFrom(
        this.http.post<SessionResponse>(`${API_BASE}/auth/refresh`, null, { headers: csrfHeaders() }),
      );
      this.accept(session, false);
      return session.accessToken;
    } catch (err) {
      const code = apiErrorCode(err);
      // Another tab rotated the cookie a moment ago; the browser now holds the new one, so try once more.
      if (code === 'REFRESH_RACE' && !retried) {
        await delay(250);
        return this.doRefresh(true);
      }
      if (err instanceof HttpErrorResponse && (err.status === 0 || err.status >= 500)) {
        // Offline or server trouble: keep the user signed in locally and let a later call retry.
        if (this.status() === 'unknown') {
          this.status.set('anonymous');
        }
        return null;
      }
      this.clear(this.isAuthenticated());
      return null;
    }
  }

  private accept(session: SessionResponse, announce = true): PublicUser {
    this.token = session.accessToken;
    this.tokenExpiresAt = Date.now() + session.expiresIn * 1000;
    this.user.set(session.user);
    this.status.set('authenticated');
    this.sessionExpired.set(false);
    if (announce) {
      this.channel?.postMessage({ type: 'login' });
    }
    return session.user;
  }

  private clear(expired: boolean): void {
    this.token = null;
    this.tokenExpiresAt = 0;
    this.user.set(null);
    this.status.set('anonymous');
    this.sessionExpired.set(expired);
  }
}

function csrfHeaders(): HttpHeaders {
  return new HttpHeaders({ [CSRF_HEADER]: '1' });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** The API error code from a failed request, if there is one. */
export function apiErrorCode(err: unknown): string | undefined {
  return err instanceof HttpErrorResponse ? (err.error as ApiErrorBody | null)?.error?.code : undefined;
}

/** A message safe to show the user for a failed request. */
export function apiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Cannot reach the server. Check your connection and try again.';
    }
    if (err.status === 429) {
      return 'Too many attempts. Wait a few minutes and try again.';
    }
    return (err.error as ApiErrorBody | null)?.error?.message ?? fallback;
  }
  return fallback;
}
