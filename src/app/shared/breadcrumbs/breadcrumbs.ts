import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface Crumb {
  label: string;
  link?: string[];
  fragment?: string;
}

@Component({
  selector: 'app-breadcrumbs',
  imports: [RouterLink],
  template: `
    <nav aria-label="Breadcrumb">
      <ol>
        @for (c of items(); track $index; let last = $last) {
          <li>
            @if (c.link && !last) {
              <a [routerLink]="c.link" [fragment]="c.fragment">{{ c.label }}</a>
            } @else {
              <span [attr.aria-current]="last ? 'page' : null">{{ c.label }}</span>
            }
          </li>
        }
      </ol>
    </nav>
  `,
  styles: `
    ol {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      list-style: none;
      margin: 0 0 18px;
      padding: 0;
      font-size: 0.85rem;
      color: var(--text-subtle);
    }
    li:not(:last-child)::after {
      content: '/';
      margin-left: 6px;
      color: var(--border-strong);
    }
    a {
      color: var(--text-muted);
      text-decoration: none;
    }
    a:hover {
      color: var(--accent);
      text-decoration: underline;
    }
    [aria-current] {
      color: var(--text);
    }
  `,
})
export class Breadcrumbs {
  readonly items = input.required<Crumb[]>();
}
