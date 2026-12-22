import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'angular-product-management-application',
  title: 'Angular Product Management Application',
  level: 'intermediate',
  minutes: 480,
  summary: 'Build an Angular 22 product management application backed by a REST API: requirements, feature-based architecture, standalone components with signals, a typed HTTP service, list, search, pagination, create and edit with Signal Forms or Reactive Forms, lazy routes, error and loading states, tests and deployment.',

  definition: [
    'The product management application lets an administrator browse, search, create, edit and delete products (name, SKU, price, stock, category) through an Angular front end that talks to a REST API; it is the standard intermediate Angular project.',
  ],
  why: [
    'It brings together everything an Angular job uses daily: routing, dependency injection, HTTP, forms, signals, component communication, accessibility and testing, in a shape interviewers recognise immediately.',
  ],
  internals: [
    'Requirements: product list with search by name, category filter, sorting and server-side pagination; product detail; create and edit forms with validation (name required, SKU unique, price above zero, stock a whole number); delete with confirmation; loading, empty and error states; routes that survive refresh.',
    'Architecture: a products feature folder with a lazy route file, a ProductApi service wrapping HttpClient, a ProductStore service holding signals for query, page and results, presentational components for the table and form, and container pages that connect them.',
    'Folder structure: src/app/core (http interceptors, error handling), src/app/shared (ui components), src/app/features/products (products.routes.ts, product-api.ts, product-store.ts, product-list-page, product-form-page, product-table), environments for the API base URL only.',
    'API specification: GET /api/v1/products?search=&category=&page=&size=&sort=, GET /api/v1/products/:id, POST, PUT /api/v1/products/:id, DELETE /api/v1/products/:id; the list returns { items, page, size, total }.',
    'Testing and deployment: unit-test the store and the form validation with Vitest and HttpTestingController, add an end-to-end test for create and edit, build with ng build, and deploy the static output to a host with a fallback to index.html or with SSR.',
  ],
  syntax: [
    {
      title: 'Feature folder structure',
      level: 'intermediate',
      language: 'text',
      code: `src/app/features/products/
  products.routes.ts            lazy child routes: '', 'new', ':id/edit'
  product.model.ts              Product, ProductPage, ProductQuery interfaces
  product-api.ts                HttpClient calls, typed
  product-store.ts              signals: query, page, loading, error; computed totals
  product-list-page.ts          container: reads store, handles search and paging
  product-table.ts              presentational: input() products, output() edit/delete
  product-form-page.ts          create and edit with validation`,
    },
  ],
  examples: [
    {
      title: 'Typed API service and lazy routes',
      level: 'beginner',
      language: 'typescript',
      filename: 'product-api.ts',
      code: `// Angular 22: product-api.ts and products.routes.ts
import { HttpClient, HttpParams } from '@angular/common/http';
import { Service, inject } from '@angular/core';
import { Routes } from '@angular/router';
import { Observable } from 'rxjs';

export interface Product { id: string; name: string; sku: string; price: number; stock: number; category: string; }
export interface ProductPage { items: Product[]; page: number; size: number; total: number; }
export interface ProductQuery { search: string; category: string; page: number; size: number; }

@Service()
export class ProductApi {
  private readonly http = inject(HttpClient);
  private readonly base = '/api/v1/products';

  list(q: ProductQuery): Observable<ProductPage> {
    const params = new HttpParams({ fromObject: { search: q.search, category: q.category, page: q.page, size: q.size } });
    return this.http.get<ProductPage>(this.base, { params });
  }
  get(id: string): Observable<Product> { return this.http.get<Product>(\`\${this.base}/\${id}\`); }
  create(p: Omit<Product, 'id'>): Observable<Product> { return this.http.post<Product>(this.base, p); }
  update(id: string, p: Omit<Product, 'id'>): Observable<Product> { return this.http.put<Product>(\`\${this.base}/\${id}\`, p); }
  remove(id: string): Observable<void> { return this.http.delete<void>(\`\${this.base}/\${id}\`); }
}

export const PRODUCT_ROUTES: Routes = [
  { path: '', loadComponent: () => import('./product-list-page').then((m) => m.ProductListPage), title: 'Products' },
  { path: 'new', loadComponent: () => import('./product-form-page').then((m) => m.ProductFormPage), title: 'New product' },
  { path: ':id/edit', loadComponent: () => import('./product-form-page').then((m) => m.ProductFormPage), title: 'Edit product' },
];
// app.routes.ts: { path: 'products', loadChildren: () => import('./features/products/products.routes').then((m) => m.PRODUCT_ROUTES) }`,
      output: `Behaviour (illustrative): visiting /products downloads the products chunk on demand and requests
GET /api/v1/products?search=&category=&page=0&size=20; /products/new opens the form page.`,
      steps: [
        'Illustrative; requires provideHttpClient() and provideRouter(routes) in app.config.ts and a running API.',
        'Every request and response is typed, so a renamed field is a compile error rather than a runtime surprise. The base URL is relative, so a dev-server proxy or the same origin in production serves the API.',
        'loadChildren and loadComponent split the feature into its own bundle, which keeps the initial download small; the title property gives each route an accessible document title.',
      ],
    },
    {
      title: 'Signal store with search and pagination',
      level: 'intermediate',
      language: 'typescript',
      filename: 'product-store.ts',
      code: `// Angular 22: state for the list page using signals and rxResource-free plain subscriptions
import { DestroyRef, Service, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, distinctUntilChanged, switchMap, catchError, of, tap } from 'rxjs';
import { ProductApi, ProductPage, ProductQuery } from './product-api';

@Service()
export class ProductStore {
  private readonly api = inject(ProductApi);
  readonly query = signal<ProductQuery>({ search: '', category: '', page: 0, size: 20 });
  readonly result = signal<ProductPage>({ items: [], page: 0, size: 20, total: 0 });
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pageCount = computed(() => Math.max(1, Math.ceil(this.result().total / this.result().size)));
  readonly isEmpty = computed(() => !this.loading() && !this.error() && this.result().items.length === 0);

  private readonly requests = new Subject<ProductQuery>();

  constructor() {
    this.requests.pipe(
      debounceTime(250),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      tap(() => { this.loading.set(true); this.error.set(null); }),
      switchMap((q) => this.api.list(q).pipe(catchError(() => {
        this.error.set('Products could not be loaded. Try again.');
        return of(null);
      }))),
      takeUntilDestroyed(inject(DestroyRef)),
    ).subscribe((page) => {
      if (page) this.result.set(page);
      this.loading.set(false);
    });
    this.load();
  }

  search(text: string) { this.query.update((q) => ({ ...q, search: text.trim(), page: 0 })); this.load(); }
  goTo(page: number) { this.query.update((q) => ({ ...q, page })); this.load(); }
  load() { this.requests.next(this.query()); }
}`,
      output: `Behaviour (illustrative): typing "lap" quickly sends one request after 250 ms; a newer search cancels the
older request through switchMap; a failed request shows the error message and keeps the previous results.`,
      steps: [
        'Illustrative; the list page injects ProductStore and reads store.result(), store.loading(), store.error() and store.isEmpty() in its template with @if and @for.',
        'Searching resets to page 0 so the user never lands on an empty later page. debounceTime and switchMap prevent a request per keystroke and stop slow old responses from overwriting newer ones.',
        'The error is caught inside switchMap, so one failure does not end the stream and the next search still works.',
      ],
    },
    {
      title: 'Validated product form',
      level: 'advanced',
      language: 'typescript',
      filename: 'product-form-page.ts',
      code: `// Angular 22: create and edit with Reactive Forms, inline template
import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ProductApi } from './product-api';

@Component({
  selector: 'app-product-form-page',
  imports: [ReactiveFormsModule],
  template: \`
    <h1>{{ id() ? 'Edit product' : 'New product' }}</h1>
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <label for="name">Name</label>
      <input id="name" formControlName="name" [attr.aria-invalid]="invalid('name')" aria-describedby="name-err">
      @if (invalid('name')) { <p id="name-err" class="error">Name is required.</p> }
      <label for="price">Price (INR)</label>
      <input id="price" type="number" formControlName="price" [attr.aria-invalid]="invalid('price')" aria-describedby="price-err">
      @if (invalid('price')) { <p id="price-err" class="error">Price must be greater than 0.</p> }
      <label for="stock">Stock</label>
      <input id="stock" type="number" formControlName="stock">
      @if (serverError()) { <p role="alert">{{ serverError() }}</p> }
      <button type="submit" [disabled]="saving()">Save</button>
    </form>\`,
})
export class ProductFormPage {
  private readonly api = inject(ProductApi);
  private readonly router = inject(Router);
  readonly id = input<string>();                       // bound from the :id route param (withComponentInputBinding)
  readonly saving = signal(false);
  readonly serverError = signal<string | null>(null);
  readonly form = inject(NonNullableFormBuilder).group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    sku: ['', [Validators.required, Validators.pattern(/^[A-Z0-9-]{4,20}$/)]],
    price: [0, [Validators.required, Validators.min(0.01)]],
    stock: [0, [Validators.required, Validators.min(0), Validators.pattern(/^\\d+$/)]],
    category: ['', Validators.required],
  });

  invalid(name: 'name' | 'price') { const c = this.form.controls[name]; return c.invalid && (c.touched || c.dirty); }

  save() {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.saving.set(true);
    const id = this.id();
    const request = id ? this.api.update(id, this.form.getRawValue()) : this.api.create(this.form.getRawValue());
    request.subscribe({
      next: () => this.router.navigate(['/products']),
      error: (e) => { this.saving.set(false); this.serverError.set(e.status === 409 ? 'That SKU already exists.' : 'Save failed. Try again.'); },
    });
  }
}`,
      output: `Behaviour (illustrative): submitting an empty form marks every field touched and shows the messages;
a 409 Conflict from the API shows "That SKU already exists." in an alert; success returns to /products.`,
      steps: [
        'Illustrative; the edit route also loads the product with api.get(id) and calls form.setValue, omitted here for length. New forms in this codebase may use Signal Forms from @angular/forms/signals, which offer the same validation with signal-based state.',
        'The client validates for fast feedback, but the API must enforce the same rules and the SKU uniqueness, which only the server can know, hence the 409 handling.',
        'aria-invalid and aria-describedby connect messages to fields, role alert announces server errors, and disabling the button while saving prevents double submissions.',
      ],
    },
  ],
  lineByLine: [
    { code: 'loadChildren: () => import(\'./features/products/products.routes\')', note: 'The feature ships in its own lazy chunk.' },
    { code: 'switchMap((q) => this.api.list(q))', note: 'A new query cancels the in-flight request.' },
    { code: 'e.status === 409 ? \'That SKU already exists.\'', note: 'Server-only rules are surfaced to the user.' },
  ],
  realWorld: [
    'In the TUC Angular path this project is the bridge between learning and capstones: the same list, filter and form patterns are reused for students, batches and fees in the TUC Institute Management System front end.',
  ],
  mistakes: [
    { mistake: 'Calling HttpClient directly in components.', fix: 'Wrap HTTP in a typed service.' },
    { mistake: 'Searching on every keystroke without debounce.', fix: 'Debounce and use switchMap.' },
    { mistake: 'Validating only on the client.', fix: 'Enforce the same rules in the API.' },
  ],
  bestPractices: [
    'Keep HTTP in services and state in signals.',
    'Lazy-load the feature route.',
    'Handle loading, empty and error states explicitly.',
  ],
  interview: [
    { level: 'beginner', question: 'How do you structure an Angular feature like products?', answer: 'Put it in its own folder with lazy routes, a typed API service, a store service holding signals, container pages that coordinate and presentational components that only use inputs and outputs.' },
    { level: 'beginner', question: 'Why use switchMap for search requests?', answer: 'It unsubscribes from the previous request when a new query arrives, so slow stale responses cannot overwrite newer results and the browser cancels unneeded calls.' },
    { level: 'intermediate', question: 'How do you implement server-side pagination in Angular?', answer: 'Keep page and size in the query state, send them as HTTP parameters, read the total from the response, compute the page count with computed() and reset to the first page when filters change.' },
    { level: 'intermediate', question: 'How do you show loading, empty and error states?', answer: 'Hold loading and error in signals set around each request, derive an isEmpty computed value, and render each state with @if blocks so users always know what is happening.' },
    { level: 'advanced', question: 'How do you handle a duplicate SKU when saving?', answer: 'Validate format on the client, let the API enforce uniqueness with a unique index and return 409, then map that status to a clear message next to the form.' },
    { level: 'scenario', question: 'Users complain that the product list sometimes shows results for an older search. What is the cause and fix?', answer: 'Overlapping requests resolve out of order and the last to arrive wins; switch to switchMap or cancel the previous subscription so only the latest query can update the list.' },
    { level: 'production', question: 'How do you deploy an Angular single-page application with deep links?', answer: 'Build with ng build, serve the browser output from a static host or SSR server, and configure a fallback to index.html (or prerendered routes) so refreshing /products/42/edit does not return 404.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Build', task: 'Implement list, search, pagination, create, edit and delete.', expected: 'All routes work after refresh.' },
    { level: 'intermediate', title: 'Test', task: 'Unit-test the store with HttpTestingController.', expected: 'Tests cover success and error.' },
    { level: 'advanced', title: 'Accessibility', task: 'Run axe on the list and form pages and fix issues.', expected: 'Zero violations.' },
  ],
  quiz: [
    { question: 'Why reset to page 0 when the search text changes?', options: ['It is faster', 'Later pages may not exist for the new results', 'Angular requires it'], answer: 1, explanation: 'New filters change the total number of pages.' },
    { question: 'Which operator discards stale search requests?', options: ['mergeMap', 'switchMap', 'concatMap'], answer: 1, explanation: 'switchMap cancels the previous inner observable.' },
    { question: 'Where should SKU uniqueness be enforced?', options: ['Only in the form', 'In the API and database', 'In localStorage'], answer: 1, explanation: 'Only the server sees every product.' },
  ],
  diagrams: ['angular-signals', 'angular-di'],
};
