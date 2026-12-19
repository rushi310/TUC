import { Component, computed, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { CodeExample } from '../../core/models/curriculum.models';
import { RichText } from '../text/rich-text';
import { highlight } from './highlight';

const LANGUAGE_LABELS: Record<string, string> = {
  javascript: 'JavaScript',
  typescript: 'TypeScript',
  java: 'Java',
  html: 'HTML',
  css: 'CSS',
  scss: 'SCSS',
  json: 'JSON',
  jsonc: 'JSON with comments',
  bash: 'Terminal',
  sql: 'SQL',
  yaml: 'YAML',
  xml: 'XML',
  text: 'Text',
};

@Component({
  selector: 'app-code-block',
  imports: [RichText],
  template: `
    <figure class="code">
      <figcaption class="code-head">
        <span class="code-title">
          @if (example().filename) {
            <span class="filename">{{ example().filename }}</span>
          }
          <span class="title">{{ example().title }}</span>
        </span>
        <span class="code-meta">
          @if (showLevel()) {
            <span class="level" [class]="'level level-' + example().level">{{ example().level }}</span>
          }
          <span class="lang">{{ languageLabel() }}</span>
          <button type="button" class="btn btn-sm" (click)="copy()" [attr.aria-label]="'Copy code: ' + example().title">
            {{ copied() ? 'Copied' : 'Copy' }}
          </button>
        </span>
      </figcaption>
      <pre tabindex="0" [attr.aria-label]="example().title + ' code'"><code>@for (tok of tokens(); track $index) {@if (tok.type === 'plain') {{{ tok.value }}} @else {<span [class]="'tok-' + tok.type">{{ tok.value }}</span>}}</code></pre>
      @if (example().output; as output) {
        <div class="output">
          <div class="output-label">Expected output</div>
          <pre tabindex="0" aria-label="Expected output"><code>{{ output }}</code></pre>
        </div>
      }
      @if (example().steps?.length) {
        <div class="steps">
          <div class="output-label">How it executes</div>
          <ol>
            @for (step of example().steps; track $index) {
              <li><app-rich-text [value]="step" /></li>
            }
          </ol>
        </div>
      }
    </figure>
    <span class="visually-hidden" aria-live="polite">{{ copied() ? 'Code copied to clipboard' : '' }}</span>
  `,
  styleUrl: './code-block.scss',
})
export class CodeBlock {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));

  readonly example = input.required<CodeExample>();
  readonly showLevel = input(true);

  protected readonly copied = signal(false);
  protected readonly tokens = computed(() => highlight(this.example().code, this.example().language));
  protected readonly languageLabel = computed(() => LANGUAGE_LABELS[this.example().language] ?? this.example().language);

  protected async copy(): Promise<void> {
    if (!this.isBrowser) {
      return;
    }
    try {
      await navigator.clipboard.writeText(this.example().code);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    } catch {
      this.copied.set(false);
    }
  }
}
