import { isPlatformBrowser } from '@angular/common';
import { inject, PLATFORM_ID } from '@angular/core';
import { type CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Lets signed-in users through; sends everyone else to sign-in with a return URL. */
export const authGuard: CanActivateFn = async (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    // Prerendered HTML holds no account data; the browser re-runs the guard after hydration.
    return true;
  }
  await auth.restore();
  return auth.isAuthenticated() ? true : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Keeps signed-in users away from the sign-in and register pages. */
export const guestGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  if (!isPlatformBrowser(inject(PLATFORM_ID))) {
    return true;
  }
  await auth.restore();
  return auth.isAuthenticated() ? inject(Router).createUrlTree(['/account']) : true;
};

/** Only same-site paths are allowed as return URLs, so a crafted link cannot send users elsewhere. */
export function safeReturnUrl(value: string | null | undefined): string {
  return value && value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\') ? value : '/';
}
