import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'admin-dashboard',
  title: 'Admin Dashboard',
  level: 'advanced',
  minutes: 1200,
  summary: 'Build an admin dashboard: KPI cards with period-over-period change, charts fed by aggregated reporting endpoints, filterable data tables with server-side pagination, role-based navigation, date ranges in the business time zone, accessible charts with table alternatives, and caching for heavy queries.',

  definition: [
    'An admin dashboard is the internal web application where operators watch key metrics and act on data (orders, users, fees, tickets); it combines reporting queries on the back end with dense, accessible data presentation in Angular.',
  ],
  why: [
    'Almost every company has internal dashboards, and building one well shows you can design reporting endpoints, avoid misleading numbers, and present data accessibly, which is valued in both product and services roles.',
  ],
  internals: [
    'Requirements: KPI cards (revenue, orders, average order value, refunds) with change versus the previous period; daily trend chart; top products table; filterable, sortable and paginated lists with CSV export; date range picker with presets; role-based sections and actions.',
    'Reporting API: dedicated endpoints such as GET /api/v1/reports/kpis?from=&to= and /reports/daily-revenue that aggregate in the database and return small payloads, rather than shipping raw rows to the browser for client-side aggregation.',
    'Correct numbers: define every metric in writing (which statuses count as revenue, gross or net of refunds), compute in integer minor units, bucket by day in the business time zone (Asia/Kolkata for an Indian business), fill days with no data with zero, and handle division by zero in percentages.',
    'Performance: index the columns used for date filtering, pre-aggregate into a daily summary table for large datasets, cache report responses briefly, and paginate tables on the server; charts should show a loading skeleton and keep the previous data while refreshing.',
    'Angular design: a DashboardStore service holds the date range and report signals; presentational KPI card, chart and table components take input() values; each chart has a visually hidden or toggleable data table and a text summary so it passes axe and works with screen readers.',
    'Security: dashboards expose aggregated business data, so reporting endpoints require admin roles, CSV exports are audited and protected against formula injection (values starting with =, +, - or @ are escaped), and filters are validated on the server.',
  ],
  syntax: [
    {
      title: 'Dashboard layout and data flow',
      level: 'advanced',
      language: 'text',
      code: `DashboardPage (container)
  DateRangePicker  -> store.range.set({ from, to })
  KpiCard x4       <- store.kpis()        GET /api/v1/reports/kpis?from&to
  RevenueChart     <- store.daily()       GET /api/v1/reports/daily-revenue?from&to (gap-filled)
    DataTable (toggle "Show data")        same signal, rendered as a table
  OrdersTable      <- store.orders()      GET /api/v1/orders?status&page&size&sort (server pagination)
DashboardStore (@Service): range signal -> requests -> kpis, daily, orders signals + loading/error`,
    },
  ],
  examples: [
    {
      title: 'KPI cards with period-over-period change',
      level: 'beginner',
      language: 'javascript',
      filename: 'kpi.js',
      code: `// Node 24, no dependencies: KPI cards for an admin dashboard - totals, change versus the previous period, safe division
const orders = [
  { day: '2026-03-01', amountPaise: 120000, status: 'PAID' },
  { day: '2026-03-02', amountPaise: 80000, status: 'PAID' },
  { day: '2026-03-02', amountPaise: 50000, status: 'REFUNDED' },
  { day: '2026-03-08', amountPaise: 150000, status: 'PAID' },
  { day: '2026-03-09', amountPaise: 90000, status: 'PAID' },
  { day: '2026-03-10', amountPaise: 70000, status: 'PAID' },
];

function inRange(day, from, to) { return day >= from && day <= to; } // ISO dates compare correctly as strings

function kpis(rows, from, to) {
  const period = rows.filter((r) => inRange(r.day, from, to));
  const paid = period.filter((r) => r.status === 'PAID');
  const revenue = paid.reduce((s, r) => s + r.amountPaise, 0);
  return { revenue, orders: paid.length, aov: paid.length ? Math.round(revenue / paid.length) : null, refunds: period.length - paid.length };
}

function change(current, previous) {
  if (previous === null || current === null) return 'n/a';
  if (previous === 0) return current === 0 ? '0%' : 'new';   // never print Infinity% or NaN%
  const pct = ((current - previous) / previous) * 100;
  return \`\${pct > 0 ? '+' : ''}\${pct.toFixed(1)}%\`;
}

const cur = kpis(orders, '2026-03-08', '2026-03-14');
const prev = kpis(orders, '2026-03-01', '2026-03-07');
const rs = (p) => (p === null ? '-' : (p / 100).toFixed(2));
console.log(\`Revenue     \${rs(cur.revenue).padStart(8)}  \${change(cur.revenue, prev.revenue)}\`);
console.log(\`Orders      \${String(cur.orders).padStart(8)}  \${change(cur.orders, prev.orders)}\`);
console.log(\`Avg order   \${rs(cur.aov).padStart(8)}  \${change(cur.aov, prev.aov)}\`);
console.log(\`Refunds     \${String(cur.refunds).padStart(8)}  \${change(cur.refunds, prev.refunds)}\`);
const empty = kpis(orders, '2026-04-01', '2026-04-07');
console.log(\`Empty week  \${rs(empty.aov).padStart(8)}  \${change(empty.revenue, cur.revenue)}\`);`,
      output: `Revenue      3100.00  +55.0%
Orders             3  +50.0%
Avg order    1033.33  +3.3%
Refunds            0  -100.0%
Empty week         -  -100.0%`,
      runnable: true,
      steps: [
        'Save as kpi.js and run node kpi.js (Node 18 or later; written for Node 24).',
        'Revenue counts only PAID orders, so the refunded order is excluded by definition; the definition should be written down and shown in a tooltip on the card.',
        'The change helper never prints Infinity or NaN: an empty previous period shows "new", and a missing value such as average order value for a week with no orders shows "-".',
      ],
    },
    {
      title: 'Dashboard store and accessible KPI cards in Angular',
      level: 'intermediate',
      language: 'typescript',
      filename: 'dashboard.ts',
      code: `// Angular 22 (illustrative): store with signals, presentational card, accessible loading state
import { Component, Service, computed, effect, inject, input, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';

export interface Kpis { revenuePaise: number; orders: number; aovPaise: number | null; revenueChange: string; }
export interface DateRange { from: string; to: string; } // ISO dates in Asia/Kolkata

@Service()
export class DashboardStore {
  private readonly http = inject(HttpClient);
  readonly range = signal<DateRange>({ from: '2026-03-08', to: '2026-03-14' });
  readonly kpis = signal<Kpis | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor() {
    effect((onCleanup) => {
      const params = new HttpParams({ fromObject: { ...this.range() } });
      this.loading.set(true);
      const sub = this.http.get<Kpis>('/api/v1/reports/kpis', { params }).subscribe({
        next: (k) => { this.kpis.set(k); this.error.set(null); this.loading.set(false); },
        error: () => { this.error.set('Could not load metrics. Try again.'); this.loading.set(false); },
      });
      onCleanup(() => sub.unsubscribe()); // a newer range cancels the older request
    });
  }
}

@Component({
  selector: 'app-kpi-card',
  imports: [CurrencyPipe],
  template: \`
    <article class="card" [attr.aria-labelledby]="id() + '-label'">
      <h2 [id]="id() + '-label'">{{ label() }}</h2>
      <p class="value">{{ valuePaise() === null ? '-' : ((valuePaise() ?? 0) / 100 | currency: 'INR' : 'symbol' : '1.2-2' : 'en-IN') }}</p>
      <p class="change" [class.up]="isUp()" [class.down]="isDown()">
        {{ change() }} <span class="visually-hidden">compared with the previous period</span>
      </p>
    </article>
  \`,
})
export class KpiCard {
  readonly id = input.required<string>();
  readonly label = input.required<string>();
  readonly valuePaise = input.required<number | null>();
  readonly change = input('n/a');
  protected readonly isUp = computed(() => this.change().startsWith('+'));
  protected readonly isDown = computed(() => this.change().startsWith('-'));
}

@Component({
  selector: 'app-dashboard-page',
  imports: [KpiCard],
  template: \`
    <h1>Sales overview</h1>
    <p role="status">{{ store.loading() ? 'Loading metrics...' : store.error() ?? '' }}</p>
    @if (store.kpis(); as k) {
      <div class="grid">
        <app-kpi-card id="revenue" label="Revenue" [valuePaise]="k.revenuePaise" [change]="k.revenueChange" />
        <app-kpi-card id="aov" label="Average order value" [valuePaise]="k.aovPaise" />
      </div>
    }
  \`,
})
export class DashboardPage {
  protected readonly store = inject(DashboardStore);
}`,
      output: `Behaviour (illustrative): changing store.range cancels any in-flight request and loads new KPIs;
screen readers hear "Loading metrics..." from the status region, and each card reads, for example,
"Revenue, 3,100.00 rupees, +55.0% compared with the previous period".`,
      steps: [
        'Illustrative; requires provideHttpClient() and a reporting API that returns the Kpis shape.',
        'The effect re-runs whenever range changes, and its cleanup unsubscribes from the previous request, so a slow old response can never overwrite newer data.',
        'Colour alone does not carry meaning: the change text includes the sign and a visually hidden phrase, and the status region announces loading and errors politely.',
      ],
    },
    {
      title: 'Daily revenue with empty days filled',
      level: 'advanced',
      language: 'sql',
      filename: 'daily-revenue.sql',
      code: `-- SQLite 3.8.3+ (WITH RECURSIVE); in PostgreSQL use generate_series, in MySQL 8 the same recursive CTE works
CREATE TABLE orders (id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, amount_paise INTEGER NOT NULL, status TEXT NOT NULL);
CREATE INDEX idx_orders_created ON orders(created_at);
-- created_at stored in UTC; 2026-03-01T20:00Z is 2026-03-02 01:30 in Asia/Kolkata (UTC+05:30)
INSERT INTO orders VALUES
  (1, '2026-03-01T04:00:00Z', 120000, 'PAID'), (2, '2026-03-01T20:00:00Z', 80000, 'PAID'),
  (3, '2026-03-02T06:00:00Z', 50000, 'REFUNDED'), (4, '2026-03-04T10:00:00Z', 150000, 'PAID');
WITH RECURSIVE days(day) AS (
  SELECT '2026-03-01'
  UNION ALL
  SELECT date(day, '+1 day') FROM days WHERE day < '2026-03-05'
),
paid AS (
  SELECT date(created_at, '+5 hours', '+30 minutes') AS ist_day, SUM(amount_paise) AS paise, COUNT(*) AS n
  FROM orders
  WHERE status = 'PAID' AND created_at >= '2026-02-28T18:30:00Z' AND created_at < '2026-03-05T18:30:00Z'
  GROUP BY ist_day
)
SELECT d.day, COALESCE(p.n, 0) AS orders, printf('%.2f', COALESCE(p.paise, 0) / 100.0) AS revenue
FROM days d LEFT JOIN paid p ON p.ist_day = d.day
ORDER BY d.day;`,
      output: `day         orders  revenue
----------  ------  -------
2026-03-01  1       1200.00
2026-03-02  1       800.00
2026-03-03  0       0.00
2026-03-04  1       1500.00
2026-03-05  0       0.00`,
      steps: [
        'Run with sqlite3; the fixed +05:30 offset is correct for India, which has no daylight saving time; for other zones convert with the database\'s time-zone functions.',
        'The WHERE clause filters on the raw UTC column using the IST day boundaries, so the index on created_at is usable; converting the column inside WHERE would prevent that.',
        'The recursive days list plus LEFT JOIN returns zero rows for 3 and 5 March instead of omitting them, so a chart\'s x-axis does not silently skip days.',
      ],
    },
  ],
  lineByLine: [
    { code: 'effect((onCleanup) => { ...; onCleanup(() => sub.unsubscribe()); })', note: 'cancels a stale request when the inputs change' },
    { code: 'LEFT JOIN days ... COALESCE(p.paise, 0)', note: 'keeps days with no sales in a time series' },
    { code: '<p role="status">', note: 'announces loading and error messages to screen readers without moving focus' },
  ],
  realWorld: [
    'At TUC this is an advanced Angular project after the Angular path; the fee collection and batch performance reports from the TUC Institute Management System are typical data sources for it.',
  ],
  mistakes: [
    { mistake: 'Downloading every order to the browser and summing in Angular', fix: 'Aggregate in the database and return only the numbers each widget needs.' },
    { mistake: 'Grouping by the UTC date, so evening orders in India land on the wrong day', fix: 'Bucket by the business time zone and filter with the matching UTC boundaries.' },
    { mistake: 'Charts with no text alternative, which fail accessibility audits', fix: 'Provide a data table toggle and a one-sentence summary for every chart.' },
  ],
  bestPractices: [
    'Aggregate on the server and return small report payloads.',
    'Define each metric, fill empty days and guard divisions.',
    'Give every chart an accessible table and text alternative.',
  ],
  interview: [
    { level: 'beginner', question: 'What makes a good admin dashboard API?', answer: 'Small, purpose-built reporting endpoints that aggregate in the database, validate date ranges and filters, require admin roles and return exactly what each widget displays.' },
    { level: 'beginner', question: 'How do you calculate period-over-period change safely?', answer: 'Compare the current value with the same-length previous period, and handle a zero or missing previous value explicitly instead of dividing by zero and showing Infinity or NaN.' },
    { level: 'intermediate', question: 'Why must dashboard dates use the business time zone?', answer: 'Users read "today" in their local time; grouping by UTC moves late-evening Indian transactions to the next or previous day and makes daily totals disagree with other reports.' },
    { level: 'intermediate', question: 'How do you make charts accessible?', answer: 'Give each chart a text summary, a data table alternative, labels that do not rely on colour alone, keyboard-reachable controls and sufficient contrast, then verify with axe and a screen reader.' },
    { level: 'advanced', question: 'How would you keep a dashboard fast when the orders table has 50 million rows?', answer: 'Index the date column, pre-aggregate into daily summary tables updated incrementally, cache report responses briefly and never compute reports over raw rows on each request.' },
    { level: 'scenario', question: 'Finance says the dashboard revenue does not match their report. How do you resolve it?', answer: 'Write down both definitions (statuses, refunds, taxes, time zone, date boundaries), reconcile one day with order-level data, fix the differing rule and document the agreed metric.' },
    { level: 'production', question: 'What security risks are specific to admin dashboards and CSV exports?', answer: 'Broad data exposure, so enforce roles per report and audit exports; and CSV formula injection, so escape cells that begin with =, +, - or @ before writing the file.' },
  ],
  assignments: [
    { level: 'beginner', title: 'KPI endpoints', task: 'Build /api/v1/reports/kpis and /reports/daily-revenue with validated ranges, written metric definitions and gap-filled days in the business time zone.', expected: 'Responses that match a hand-checked spreadsheet for a sample week.' },
    { level: 'intermediate', title: 'Angular dashboard', task: 'Build the dashboard page with a store service, KPI cards, a chart with a data table toggle and a server-paginated orders table.', expected: 'The page passes axe checks and the range picker updates every widget without stale data.' },
    { level: 'advanced', title: 'Export and caching', task: 'Add audited CSV export with formula-injection escaping and a short cache on report endpoints.', expected: 'A cell value of =HYPERLINK(...) exports as text, and repeated report calls within the cache window hit the cache.' },
  ],
  quiz: [
    { question: 'Why should the KPI endpoint aggregate in the database instead of returning all orders?', options: ['Angular cannot add numbers', 'It transfers far less data and uses indexes, keeping the dashboard fast', 'Databases cannot return lists', 'JSON has a 100-row limit'], answer: 1, explanation: 'Aggregation near the data returns a few numbers instead of thousands of rows the browser would have to download and process.' },
    { question: 'The previous period had zero revenue and the current one has 500. What should the change show?', options: ['Infinity%', 'NaN%', 'A label such as "new" instead of a percentage', '0%'], answer: 2, explanation: 'A percentage change from zero is undefined, so the UI should show a clear label rather than a meaningless number.' },
    { question: 'Which element best announces "Loading metrics..." to screen readers without stealing focus?', options: ['An alert() dialog', 'An element with role="status"', 'A div with a red border', 'The page title only'], answer: 1, explanation: 'role="status" is a polite live region: its updates are read out without interrupting the user or moving focus.' },
  ],
  diagrams: ['angular-signals', 'angular-di', 'fullstack-architecture'],
};
