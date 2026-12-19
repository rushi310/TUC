import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <div class="page">
      <div class="empty-state">
        <h1>Page not found</h1>
        <p>The page you are looking for does not exist or has moved.</p>
        <a class="btn btn-primary" routerLink="/">Go to the dashboard</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {}
