import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'angular',
  topicId: 'sorting',
  title: 'Sorting',
  level: 'intermediate',
  minutes: 20,
  summary: 'Sorting lists and tables: comparing correctly, direction and several criteria, sorting on the server, and accessible column headings.',

  definition: [
    'Sorting determines the order of entries by one or more criteria, ascending or descending.',
  ],
  why: [
    'Users want to see the cheapest, newest or largest at the top. The order is often more important than the filter.',
  ],
  internals: [
    '`toSorted()` returns a new array. `sort()` changes the original, which is an error with signals and inputs.',
    'Without a comparison function, JavaScript compares as text: `[10, 9, 1]` becomes `[1, 10, 9]`.',
    'For texts, `Intl.Collator` gives the right order for a language, and with `numeric: true` "file 2" comes before "file 10".',
    'A comparison function returns a negative number, 0 or a positive number. Sorting is stable: equal entries keep their order.',
    'Missing values should always be at the end, regardless of the direction.',
    'With a paged list, the server must sort. Otherwise only the visible page would be sorted.',
    'The heading is a `<button>` in the `<th>`, and `aria-sort` on the `<th>` names the direction.',
  ],
  syntax: [
    {
      title: 'Comparing',
      level: 'beginner',
      language: 'typescript',
      code: `interface Product { readonly name: string; readonly price: number; readonly added: Date; }
declare const products: readonly Product[];

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export const byPrice = products.toSorted((a, b) => a.price - b.price);
export const byPriceDown = products.toSorted((a, b) => b.price - a.price);
export const byName = products.toSorted((a, b) => collator.compare(a.name, b.name));
export const byDate = products.toSorted((a, b) => a.added.getTime() - b.added.getTime());
export const byPriceThenName = products.toSorted((a, b) => a.price - b.price || collator.compare(a.name, b.name));`,
    },
  ],
  examples: [
    {
      title: 'Traps when comparing',
      level: 'beginner',
      language: 'typescript',
      filename: 'sorting.ts',
      code: `const numbers = [10, 9, 1];
console.log('as text:   ', numbers.toSorted());
console.log('as numbers:', numbers.toSorted((a, b) => a - b));
console.log('original:  ', numbers);

const files = ['file 10', 'File 2', 'file 1'];
const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
console.log('simple:    ', files.toSorted());
console.log('collator:  ', files.toSorted(collator.compare));

const people = [{ name: 'Ravi', age: 30 }, { name: 'Asha', age: 25 }, { name: 'Ben', age: 30 }];
const sorted = people.toSorted((a, b) => b.age - a.age || collator.compare(a.name, b.name));
console.log(sorted.map((p) => p.name + ' ' + p.age).join(', '));`,
      output: `as text:    [ 1, 10, 9 ]
as numbers: [ 1, 9, 10 ]
original:   [ 10, 9, 1 ]
simple:     [ 'File 2', 'file 1', 'file 10' ]
collator:   [ 'file 1', 'File 2', 'file 10' ]
Ben 30, Ravi 30, Asha 25`,
      runnable: true,
      steps: [
        'Without a function, numbers are compared as text.',
        '`toSorted` leaves the original unchanged.',
        'The simple comparison puts capitals before small letters. The collator ignores the case and understands numbers.',
        '`||` adds the second criterion: only with the same age does the name decide.',
      ],
    },
    {
      title: 'A sortable table',
      level: 'intermediate',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { Component, computed, signal } from '@angular/core';

interface Product { readonly name: string; readonly price: number | null; }
type Key = keyof Product;
interface Sort { readonly key: Key; readonly direction: 'ascending' | 'descending'; }

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export function compare(a: Product, b: Product, { key, direction }: Sort): number {
  const x = a[key], y = b[key];
  if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;      // missing values always at the end
  const result = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(String(x), String(y));
  return direction === 'ascending' ? result : -result;
}

@Component({
  selector: 'app-root',
  template: \`
    <table>
      <caption>Products</caption>
      <thead><tr>
        @for (column of columns; track column.key) {
          <th scope="col" [attr.aria-sort]="sort().key === column.key ? sort().direction : null">
            <button type="button" (click)="toggle(column.key)">{{ column.label }}{{ arrow(column.key) }}</button>
          </th>
        }
      </tr></thead>
      <tbody>
        @for (p of sorted(); track p.name) { <tr><td>{{ p.name }}</td><td>{{ p.price ?? 'on request' }}</td></tr> }
      </tbody>
    </table>
  \`,
})
export class App {
  protected readonly columns = [{ key: 'name', label: 'Name' }, { key: 'price', label: 'Price' }] as const;
  private readonly products: readonly Product[] = [{ name: 'Shelf 10', price: 150 }, { name: 'Shelf 2', price: null }, { name: 'Chair', price: 90 }];
  protected readonly sort = signal<Sort>({ key: 'name', direction: 'ascending' });
  protected readonly sorted = computed(() => this.products.toSorted((a, b) => compare(a, b, this.sort())));

  protected toggle(key: Key): void {
    this.sort.update((s) => ({ key, direction: s.key === key && s.direction === 'ascending' ? 'descending' : 'ascending' }));
  }
  protected arrow(key: Key): string {
    return this.sort().key !== key ? '' : this.sort().direction === 'ascending' ? ' ↑' : ' ↓';
  }
}`,
      output: `Products
[Name ↑] [Price]
Chair 90
Shelf 2 on request
Shelf 10 150
→ click "Price"
[Name] [Price ↑]
Chair 90
Shelf 10 150
Shelf 2 on request
→ click "Price ↑"
[Name] [Price ↓]
Shelf 10 150
Chair 90
Shelf 2 on request`,
      runnable: true,
      steps: [
        'The state consists of a column and a direction. The order is derived from it.',
        '"on request" is always at the end, also when descending.',
        'The button in the heading can be reached with the keyboard. `aria-sort` names the state for screen readers, and the arrow shows it visually.',
        'The first click on another column sorts ascending. For numbers such as sales, descending would often be the better start.',
      ],
    },
    {
      title: 'Sorting on the server, through the URL',
      level: 'advanced',
      language: 'typescript',
      filename: 'app.ts',
      code: `import { HttpBackend, HttpRequest, HttpResponse, httpResource } from '@angular/common/http';
import { ApplicationConfig, Component, computed, inject, input } from '@angular/core';
import { Router, RouterOutlet, provideRouter, withComponentInputBinding, withHashLocation } from '@angular/router';
import { of } from 'rxjs';

const FIELDS = ['date', 'amount'] as const;
type Field = (typeof FIELDS)[number];
interface Sort { readonly field: Field; readonly descending: boolean; }

/** "-amount" means amount, descending. Anything unknown becomes the default. */
export function parseSort(value: string | undefined): Sort {
  const descending = value?.startsWith('-') ?? false;
  const field = FIELDS.find((f) => f === value?.replace(/^-/, ''));
  return field ? { field, descending } : { field: 'date', descending: true };
}
export const formatSort = ({ field, descending }: Sort): string => (descending ? '-' : '') + field;

@Component({
  selector: 'app-orders',
  template: \`
    <button type="button" (click)="by('date')">Date</button> <button type="button" (click)="by('amount')">Amount</button>
    <p>{{ heading() }}</p>
    <ol>@for (o of orders.value(); track o) { <li>{{ o }}</li> }</ol>
  \`,
})
export class Orders {
  private readonly router = inject(Router);
  readonly sort = input<Sort, string | undefined>(parseSort(undefined), { transform: parseSort });
  protected readonly orders = httpResource<readonly string[]>(
    () => ({ url: '/api/orders', params: { sort: formatSort(this.sort()), page: 1 } }), { defaultValue: [] });
  protected readonly heading = computed(() => \`Sorted by \${this.sort().field}, \${this.sort().descending ? 'descending' : 'ascending'}\`);

  protected by(field: Field): void {
    const { field: current, descending } = this.sort();
    const next: Sort = { field, descending: field === current ? !descending : true };
    void this.router.navigate([], { queryParams: { sort: formatSort(next), page: null }, queryParamsHandling: 'merge' });
  }
}

@Component({ selector: 'app-root', imports: [RouterOutlet], template: \`<router-outlet />\` })
export class App {}

/** The server has its own list of permitted fields and a unique last criterion. */
const ORDERS = [{ id: 1, date: '2026-01-05', amount: 50 }, { id: 2, date: '2026-03-01', amount: 20 }, { id: 3, date: '2026-02-10', amount: 50 }];
const server = {
  handle: (r: HttpRequest<unknown>) => {
    console.log(r.urlWithParams);
    const { field, descending } = parseSort(r.params.get('sort') ?? undefined);
    const sorted = ORDERS.toSorted((a, b) => (a[field] < b[field] ? -1 : a[field] > b[field] ? 1 : 0) * (descending ? -1 : 1) || a.id - b.id);
    return of(new HttpResponse({ body: sorted.map((o) => \`#\${o.id} \${o.date} \${o.amount}\`) }));
  },
};
export const appConfig: ApplicationConfig = {
  providers: [{ provide: HttpBackend, useValue: server }, provideRouter([{ path: '', component: Orders }], withHashLocation(), withComponentInputBinding())],
};`,
      output: `console: /api/orders?sort=-date&page=1
[Date] [Amount]
Sorted by date, descending
#2 2026-03-01 20
#3 2026-02-10 50
#1 2026-01-05 50
→ click "Amount"
console: /api/orders?sort=-amount&page=1
Sorted by amount, descending
#1 2026-01-05 50
#3 2026-02-10 50
#2 2026-03-01 20
→ click "Amount"
console: /api/orders?sort=amount&page=1
Sorted by amount, ascending
#2 2026-03-01 20
#1 2026-01-05 50
#3 2026-02-10 50`,
      runnable: true,
      steps: [
        'The order is in the URL as `?sort=-amount`. The minus sign for "descending" is a widespread convention.',
        '`parseSort` accepts only known fields. The server must do the same: a column name from the address must never be inserted unchecked into a query.',
        'For equal amounts, the id decides. Without this rule, orders 1 and 3 could swap between pages.',
        'With a new sorting, the list begins on page 1 again.',
      ],
    },
  ],
  lineByLine: [
    { code: 'products.toSorted(...)', note: 'New sorted array, the original stays.' },
    { code: 'new Intl.Collator(\'en\', { numeric: true })', note: 'Right order for texts and numbers in texts.' },
    { code: 'a.price - b.price || collator.compare(...)', note: 'Second criterion for equal values.' },
    { code: '[attr.aria-sort]', note: 'States the direction to screen readers.' },
  ],
  realWorld: [
    'Tables in administrations can be sorted by each column.',
    'Shops offer "Cheapest first", "Newest first" and "Best rating".',
    'File managers sort names with numbers in the natural order.',
  ],
  mistakes: [
    { mistake: '`array.sort()` on a signal or an input.', fix: 'It changes the original. Use `toSorted()`.' },
    { mistake: 'Sorting numbers without a comparison function.', fix: 'They are compared as text.' },
    { mistake: 'Sorting only the current page.', fix: 'The result is misleading. Let the server sort.' },
    { mistake: 'Using a column name from the URL directly in SQL.', fix: 'Danger of injection. Use a list of permitted names.' },
  ],
  bestPractices: [
    'Use a unique last criterion.',
    'Put missing values at the end.',
    'Create a `Intl.Collator` once and reuse it, since creating it is expensive.',
    'Use buttons in the headings with `aria-sort`.',
    'Choose a sensible default and name it.',
  ],
  interview: [
    { level: 'beginner', question: 'Why does [10, 9, 1].sort() give the order 1, 10, 9?', answer: 'Without a comparison function, JavaScript converts the values to text and compares character by character. "10" comes before "9" because "1" comes before "9". With `(a, b) => a - b`, the numbers are compared as numbers.' },
    { level: 'beginner', question: 'What is the difference between sort() and toSorted()?', answer: '`sort()` changes the array itself. `toSorted()` returns a new one and leaves the original unchanged. In Angular, the second is right, since the value of a signal or an input must not be changed. Otherwise the display does not react, or other places see the changed order.' },
    { level: 'intermediate', question: 'How do you sort by two criteria?', answer: 'The comparison function first compares the main criterion and, if it is equal (result 0), the second: `a.price - b.price || a.name.localeCompare(b.name)`. Alternatively, you can sort twice, first by the second criterion and then by the main one, because sorting in JavaScript is stable.' },
    { level: 'intermediate', question: 'When must the server sort?', answer: 'As soon as the list is delivered in pages or is limited. The browser knows only one section, and sorting it would not give the real first entries. For large lists, the database is also faster because it uses an index. Small, fully loaded lists can be sorted in the browser.' },
    { level: 'advanced', question: 'How do you make a table accessible for sorting?', answer: 'The heading contains a real `<button>`, so that keyboard and screen readers work. The sorted `<th>` has `aria-sort="ascending"` or `"descending"`, the others none. The direction is also shown by a symbol and not only by a colour. After sorting, the focus stays on the button, and the change is announced if necessary, for example "sorted by price, ascending" through a live region. The table has a `<caption>` and `scope="col"`. Clickable headings without a button are a frequent violation.' },
    { level: 'scenario', question: 'A list of German, Swedish and Indian customer names is said to be "wrongly sorted". How do you handle this?', answer: 'There is no order that is right for all languages. In Swedish, "ö" comes after "z", in German it is close to "o". Use `Intl.Collator` with the language of the user, not that of the data. On the server, the database needs the matching collation, otherwise sorting in the browser and on the server differ, which is noticeable with pages. Decide whether capitals and accents count, and sort by family name if this is usual. Agree on examples with the department and record them as tests.' },
    { level: 'production', question: 'Through the parameter sort, an attacker managed to read data. What happened, and how do you fix it?', answer: 'Presumably the server inserted the value directly into the query, such as `ORDER BY ${sort}`. Column names cannot be passed as parameters of a prepared statement, so this place is often overlooked. Immediately: accept only values from a fixed list, which is mapped to column names, and the direction only as ASC or DESC. Then examine the logs for unusual values and the extent of the access, and change affected credentials. Also sorting by confidential columns such as `password_hash` must be impossible, since the order reveals information. Search for similar places and add tests with manipulated values.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Comparison functions', task: 'Write functions for numbers, texts, dates and truth values, each with missing values at the end.', expected: 'Tests prove both directions.' },
    { level: 'intermediate', title: 'Sortable table', task: 'Build a generic table component with a list of columns and accessible headings.', expected: 'It is usable with the keyboard, and axe reports no violations.' },
    { level: 'advanced', title: 'Sorting by several columns', task: 'Allow a second criterion with Shift and click, and alternatively without a mouse, and store both in the URL.', expected: 'The address `?sort=-price,name` restores the state.' },
  ],
  quiz: [
    { question: 'What does [10, 9, 1].toSorted() return?', options: ['[1, 9, 10]', '[1, 10, 9]', '[10, 9, 1]', 'An error'], answer: 1, explanation: 'Without a function, values are compared as text.' },
    { question: 'Which method does not change the original?', options: ['sort', 'reverse', 'splice', 'toSorted'], answer: 3, explanation: 'It returns a new array.' },
    { question: 'What is needed for a stable order across pages?', options: ['A unique last criterion such as the id', 'A larger page', 'A cache', 'Random numbers'], answer: 0, explanation: 'Otherwise the order of equal entries is undefined.' },
  ],
  diagrams: [],
};
