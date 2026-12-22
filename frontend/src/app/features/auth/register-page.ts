import { Component, DOCUMENT, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { email, form, FormField, maxLength, minLength, required, submit } from '@angular/forms/signals';
import { Router, RouterLink } from '@angular/router';
import { safeReturnUrl } from '../../core/auth/auth.guard';
import type { ApiErrorBody } from '../../core/auth/auth.models';
import { AuthService, apiErrorMessage } from '../../core/auth/auth.service';

@Component({
  selector: 'app-register-page',
  imports: [FormField, RouterLink],
  template: `
    <div class="page auth">
      <header class="page-header">
        <h1>Create an account</h1>
        <p>Your progress on this device is copied into the new account when you sign in. Nothing is deleted from this device.</p>
      </header>

      <form novalidate (submit)="onSubmit($event)">
        <div id="register-error" class="alert" role="alert" tabindex="-1" #errorBox [hidden]="!error()">
          {{ error() }}
          @if (problems().length) {
            <ul>
              @for (problem of problems(); track problem) {
                <li>{{ problem }}</li>
              }
            </ul>
          }
        </div>

        <div class="field">
          <label for="register-name">Name</label>
          <input
            id="register-name"
            type="text"
            autocomplete="name"
            [formField]="f.name"
            [attr.aria-invalid]="invalid(f.name().touched(), f.name().invalid())"
            [attr.aria-describedby]="f.name().touched() && f.name().invalid() ? 'register-name-error' : null"
          />
          @if (f.name().touched() && f.name().invalid()) {
            <p id="register-name-error" class="error">{{ f.name().errors()[0]?.message }}</p>
          }
        </div>

        <div class="field">
          <label for="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autocomplete="email"
            [formField]="f.email"
            [attr.aria-invalid]="invalid(f.email().touched(), f.email().invalid())"
            [attr.aria-describedby]="f.email().touched() && f.email().invalid() ? 'register-email-error' : null"
          />
          @if (f.email().touched() && f.email().invalid()) {
            <p id="register-email-error" class="error">{{ f.email().errors()[0]?.message }}</p>
          }
        </div>

        <div class="field">
          <label for="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            autocomplete="new-password"
            [formField]="f.password"
            [attr.aria-invalid]="invalid(f.password().touched(), f.password().invalid())"
            [attr.aria-describedby]="
              f.password().touched() && f.password().invalid() ? 'register-password-hint register-password-error' : 'register-password-hint'
            "
          />
          <p id="register-password-hint" class="hint">
            At least 12 characters. A few unrelated words work well. Avoid common passwords and your name or email.
          </p>
          @if (f.password().touched() && f.password().invalid()) {
            <p id="register-password-error" class="error">{{ f.password().errors()[0]?.message }}</p>
          }
        </div>

        <button type="submit" class="btn btn-primary" [disabled]="f().submitting()">
          {{ f().submitting() ? 'Creating account…' : 'Create account' }}
        </button>
      </form>

      <p class="alt">Already have an account? <a routerLink="/login" [queryParams]="returnUrl() ? { returnUrl: returnUrl() } : {}">Sign in</a></p>
    </div>
  `,
  styleUrl: './auth-form.scss',
})
export class RegisterPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly document = inject(DOCUMENT);
  private readonly errorBox = viewChild.required<ElementRef<HTMLElement>>('errorBox');

  readonly returnUrl = input<string>();

  protected readonly model = signal({ name: '', email: '', password: '' });
  protected readonly f = form(this.model, (p) => {
    required(p.name, { message: 'Enter your name.' });
    maxLength(p.name, 80, { message: 'Use at most 80 characters.' });
    required(p.email, { message: 'Enter your email address.' });
    email(p.email, { message: 'Enter a valid email address.' });
    required(p.password, { message: 'Choose a password.' });
    minLength(p.password, 12, { message: 'Use at least 12 characters.' });
    maxLength(p.password, 128, { message: 'Use at most 128 characters.' });
  });
  protected readonly error = signal('');
  protected readonly problems = signal<string[]>([]);

  protected invalid(touched: boolean, isInvalid: boolean): 'true' | null {
    return touched && isInvalid ? 'true' : null;
  }

  protected async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.error.set('');
    this.problems.set([]);
    const ok = await submit(this.f, async () => {
      try {
        const { name, email: address, password } = this.model();
        await this.auth.register(name.trim(), address, password);
        await this.router.navigateByUrl(safeReturnUrl(this.returnUrl()));
      } catch (err) {
        this.error.set(apiErrorMessage(err, 'The account could not be created. Please try again.'));
        this.problems.set(details(err));
        queueMicrotask(() => this.errorBox().nativeElement.focus());
      }
      return undefined;
    });
    if (!ok && !this.error()) {
      queueMicrotask(() => (this.document.querySelector('form [aria-invalid="true"]') as HTMLElement | null)?.focus());
    }
  }
}

/** The server's list of reasons (password policy problems or field errors), as plain sentences. */
function details(err: unknown): string[] {
  if (!(err instanceof HttpErrorResponse)) {
    return [];
  }
  const list = (err.error as ApiErrorBody | null)?.error?.details;
  return Array.isArray(list) ? list.map((d) => (typeof d === 'string' ? d : d.message)) : [];
}
