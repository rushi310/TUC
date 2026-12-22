import { HttpErrorResponse, type HttpEvent, type HttpInterceptorFn, type HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, type Observable, switchMap, throwError } from 'rxjs';
import { API_BASE } from './auth.models';
import { AuthService } from './auth.service';

/** Endpoints that manage the session themselves and must never trigger a refresh. */
const SESSION_PATHS = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/logout'].map((p) => API_BASE + p);

/**
 * Adds the in-memory access token to API calls, refreshes a stale token first, and on a 401 refreshes once
 * and retries. Requests to other origins are never given the token.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${API_BASE}/`) || SESSION_PATHS.some((p) => req.url.startsWith(p))) {
    return next(req);
  }
  const auth = inject(AuthService);
  const withToken = (r: HttpRequest<unknown>, token: string | null) =>
    token ? r.clone({ setHeaders: { authorization: `Bearer ${token}` } }) : r;

  const send = (token: string | null, retried: boolean): Observable<HttpEvent<unknown>> =>
    next(withToken(req, token)).pipe(
      catchError((err: unknown) => {
        if (!retried && err instanceof HttpErrorResponse && err.status === 401 && auth.isAuthenticated()) {
          return from(auth.refresh()).pipe(
            switchMap((fresh) => (fresh ? send(fresh, true) : throwError(() => err))),
          );
        }
        return throwError(() => err);
      }),
    );

  if (auth.isAuthenticated() && auth.tokenIsStale()) {
    return from(auth.refresh()).pipe(switchMap((token) => send(token, true)));
  }
  return send(auth.accessToken(), false);
};
