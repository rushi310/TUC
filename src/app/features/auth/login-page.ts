import { Component, DOCUMENT, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { email, form, FormField, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../../core/auth/auth.guard';
import { AuthService, apiErrorMessage } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login-page',
  imports: [FormField, RouterLink],
  template: `
    <div class="page auth">
      <header class="page-header">
        <h1>Sign in</h1>
        <p>Save your progress, bookmarks, notes and quiz scores to your account. Every lesson stays free to read without one.</p>
      </header>

      <form novalidate (submit)="onSubmit($event)">
        <p id="login-error" class="alert" role="alert" tabindex="-1" #errorBox [hidden]="!error()">{{ error() }}</p>

        <div class="field">
          <label for="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autocomplete="username"
            [formField]="f.email"
            [attr.aria-invalid]="showErrors(f.email().touched(), f.email().invalid())"
            [attr.aria-describedby]="f.email().touched() && f.email().invalid() ? 'login-email-error' : null"
          />
          @if (f.email().touched() && f.email().invalid()) {
            <p id="login-email-error" class="error">{{ f.email().errors()[0]?.message }}</p>
          }
        </div>

        <div class="field">
          <label for="login-password">Password</label>
          <input
            id="login-password"
            type="password"
            autocomplete="current-password"
            [formField]="f.password"
            [attr.aria-invalid]="showErrors(f.password().touched(), f.password().invalid())"
            [attr.aria-describedby]="f.password().touched() && f.password().invalid() ? 'login-password-error' : null"
          />
          @if (f.password().touched() && f.password().invalid()) {
            <p id="login-password-error" class="error">{{ f.password().errors()[0]?.message }}</p>
          }
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="f().submitting()">
          {{ f().submitting() ? 'Signing in…' : 'Sign in' }}
        </button>
      </form>

      <p class="alt">New here? <a routerLink="/register" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}">Create an account</a></p>
    </div>
  `,
  styleUrl: './auth-form.scss',
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly errorBox = viewChild.required<ElementRef<HTMLElement>>('errorBox');

  /** Where to go after signing in; bound from the query string. */
  readonly returnUrl = input<string>();

  protected readonly model = signal({ email: '', password: '' });
  protected readonly f = form(this.model, (p) => {
    required(p.email, { message: 'Enter your email address.' });
    email(p.email, { message: 'Enter a valid email address.' });
    required(p.password, { message: 'Enter your password.' });
  });
  protected readonly error = signal('');

  protected showErrors(touched: boolean, invalid: boolean): 'true' | null {
    return touched && invalid ? 'true' : null;
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set('');
    const ok = await submit(this.f, async () => {
      try {
        const { email: address, password } = this.model();
        await this.auth.login(address, password);
        await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      } catch (err) {
        this.error.set(apiErrorMessage(err, 'Sign-in failed. Please try again.'));
        this.model.update((m) => ({ ...m, password: '' }));
        queueMicrotask(() => this.errorBox().nativeElement.focus());
      }
      return undefined;
    });
    if (!ok && !this.error()) {
      // Client-side validation failed: move focus to the first invalid field.
      queueMicrotask(() => (this.document.querySelector('form [aria-invalid="true"]') as HTMLElement | null)?.focus());
    }
  }
}
