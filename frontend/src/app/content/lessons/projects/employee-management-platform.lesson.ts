import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'employee-management-platform',
  title: 'Employee Management Platform',
  level: 'advanced',
  minutes: 1800,
  summary: 'Build an employee management platform beyond basic CRUD: organisation hierarchy, attendance and leave, payroll with loss-of-pay, approval workflows, multi-tenant data isolation for several companies, tamper-evident audit logs, reports, and role-based access for HR, managers and employees.',

  definition: [
    'An employee management platform (an HRMS) serves several companies at once: each company manages its departments, reporting lines, attendance, leave, payroll and documents, and every sensitive change is recorded; it grows the intermediate Employee Management System into a multi-tenant product.',
  ],
  why: [
    'HR data is sensitive and rule-heavy, so this project shows you can model hierarchies, implement calculations exactly, isolate tenants, and keep an audit trail, which are skills enterprise employers in India hire for directly.',
  ],
  internals: [
    'Requirements: tenants (companies) with their own admins; departments and designations; employee profiles with a manager; attendance capture and regularisation; leave types with balances and approvals; monthly payroll with payslips; documents; reports such as headcount, attrition and leave utilisation.',
    'Multi-tenancy: every table carries tenant_id, every query filters by the tenant from the verified token, unique constraints include tenant_id, and a repository-level guard (Hibernate filter, a base repository method or row-level security in PostgreSQL) makes forgetting the filter hard.',
    'Hierarchy: employees reference their manager; recursive queries produce reporting chains and team trees; a manager may act on anyone in their subtree, which is checked on the server for every approval.',
    'Payroll: salaries in integer paise; loss-of-pay days come from unapproved absences; statutory deductions such as PF and professional tax follow configurable rules per state and year; payslips are immutable once the payroll run is locked.',
    'Audit: salary changes, role grants and approvals are appended to an audit log with actor, time, before and after values; chaining entry hashes and periodically storing the latest hash elsewhere makes silent edits detectable.',
    'Testing and operations: tenant-isolation tests using two tenants with identical employee codes, payroll calculations against worked examples, approval permission tests across the hierarchy, encrypted backups, and data export and deletion procedures for privacy requests.',
  ],
  syntax: [
    {
      title: 'Platform modules',
      level: 'advanced',
      language: 'text',
      code: `tenant        companies, plans, tenant admins, settings (state for PT rules, payroll day)
org           departments, designations, employees(manager_id), reporting tree queries
attendance    daily records, regularisation requests, holidays per tenant
leave         leave types, balances, requests, approvals by manager subtree
payroll       salary structures, monthly runs (DRAFT -> LOCKED), payslips (immutable), statutory rules
audit         append-only events with actor, before/after and hash chain
reports       headcount, attrition, leave utilisation, payroll cost per department`,
    },
  ],
  examples: [
    {
      title: 'Reporting chain with a recursive query',
      level: 'beginner',
      language: 'sql',
      filename: 'org-chart.sql',
      code: `-- SQLite 3.8.3+ or MySQL 8 / PostgreSQL: WITH RECURSIVE walks the manager hierarchy
CREATE TABLE employees (tenant_id INTEGER NOT NULL, id INTEGER NOT NULL, name TEXT NOT NULL, manager_id INTEGER, PRIMARY KEY (tenant_id, id));
INSERT INTO employees VALUES
  (1, 1, 'Meera (CTO)', NULL), (1, 2, 'Vikram (Eng Manager)', 1), (1, 3, 'Kiran', 2), (1, 4, 'Arjun', 2), (1, 5, 'Sara (QA Lead)', 1), (1, 6, 'Dev', 5),
  (2, 3, 'Other company employee', NULL);
-- Everyone in Vikram's subtree (tenant 1), with depth for indentation
WITH RECURSIVE team(id, name, depth) AS (
  SELECT id, name, 0 FROM employees WHERE tenant_id = 1 AND id = 2
  UNION ALL
  SELECT e.id, e.name, t.depth + 1 FROM employees e JOIN team t ON e.manager_id = t.id WHERE e.tenant_id = 1
)
SELECT substr('        ', 1, depth * 2) || name AS reporting_tree FROM team ORDER BY depth, id;
-- Kiran's chain of managers up to the top
WITH RECURSIVE chain(id, name, manager_id) AS (
  SELECT id, name, manager_id FROM employees WHERE tenant_id = 1 AND id = 3
  UNION ALL
  SELECT e.id, e.name, e.manager_id FROM employees e JOIN chain c ON e.id = c.manager_id WHERE e.tenant_id = 1
)
SELECT group_concat(name, ' -> ') AS approval_chain FROM chain;`,
      output: `reporting_tree
--------------------
Vikram (Eng Manager)
  Kiran
  Arjun

approval_chain
--------------------------------------------
Kiran -> Vikram (Eng Manager) -> Meera (CTO)`,
      steps: [
        'Run with sqlite3; in MySQL 8 replace group_concat(name, \' -> \') with GROUP_CONCAT(name SEPARATOR \' -> \').',
        'The recursive member joins employees to rows already found, walking down (subtree) or up (manager chain) one level per iteration.',
        'Every part of both queries filters by tenant_id, so employee 3 of tenant 2 never appears even though it shares an ID with Kiran.',
      ],
    },
    {
      title: 'Payroll with loss-of-pay days',
      level: 'intermediate',
      language: 'javascript',
      filename: 'payroll.js',
      code: `// Node 24, no dependencies: monthly payroll with loss-of-pay (LOP) days, in integer paise
function daysInMonth(year, month) { return new Date(Date.UTC(year, month, 0)).getUTCDate(); } // month is 1-12

function payslip(emp, year, month, attendance) {
  const days = daysInMonth(year, month);
  const lop = attendance.filter((d) => d.status === 'ABSENT' && !d.approvedLeave).length;
  const payableDays = days - lop;
  const gross = Math.round((emp.monthlyGrossPaise * payableDays) / days);
  const pf = Math.min(Math.round(gross * 0.12), 180000); // simplified: PF is 12% of basic + DA; here 12% of gross, capped at Rs 1,800 (Rs 15,000 wage ceiling)
  const professionalTax = gross > 1000000 ? 20000 : 0;  // illustrative slab; real slabs vary by state and month
  return { name: emp.name, days, lop, payableDays, gross, pf, professionalTax, net: gross - pf - professionalTax };
}

const rs = (p) => (p / 100).toFixed(2).padStart(9);
const feb = [
  { date: '2026-02-09', status: 'ABSENT', approvedLeave: true },
  { date: '2026-02-16', status: 'ABSENT', approvedLeave: false },
  { date: '2026-02-17', status: 'ABSENT', approvedLeave: false },
];
for (const emp of [{ name: 'Kiran', monthlyGrossPaise: 4200000 }, { name: 'Arjun', monthlyGrossPaise: 900000 }]) {
  const p = payslip(emp, 2026, 2, emp.name === 'Kiran' ? feb : []);
  console.log(\`\${p.name.padEnd(6)} days \${p.days} lop \${p.lop} gross \${rs(p.gross)} pf \${rs(p.pf)} pt \${rs(p.professionalTax)} net \${rs(p.net)}\`);
}`,
      output: `Kiran  days 28 lop 2 gross  39000.00 pf   1800.00 pt    200.00 net  37000.00
Arjun  days 28 lop 0 gross   9000.00 pf   1080.00 pt      0.00 net   7920.00`,
      runnable: true,
      steps: [
        'Save as payroll.js and run node payroll.js (Node 18 or later; written for Node 24).',
        'Gross is pro-rated by payable days in the actual month (28 in February 2026); approved leave is paid, so only Kiran\'s two unapproved absences are loss of pay.',
        'The statutory parts are deliberately simplified and labelled: a real platform loads PF and professional-tax rules per state and year from configuration and tests them against official worked examples.',
      ],
    },
    {
      title: 'Tamper-evident audit log',
      level: 'advanced',
      language: 'javascript',
      filename: 'audit-chain.js',
      code: `// Node 24, no dependencies: append-only audit log where each entry hashes the previous one,
// so editing or deleting an old entry is detectable
const crypto = require('node:crypto');

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

function append(log, entry) {
  const prevHash = log.length ? log[log.length - 1].hash : 'GENESIS';
  const body = { seq: log.length + 1, ...entry, prevHash };
  log.push({ ...body, hash: sha256(JSON.stringify(body)) });
}

function verify(log) {
  for (let i = 0; i < log.length; i++) {
    const { hash, ...body } = log[i];
    const expectedPrev = i === 0 ? 'GENESIS' : log[i - 1].hash;
    if (body.prevHash !== expectedPrev || sha256(JSON.stringify(body)) !== hash) return \`broken at seq \${body.seq}\`;
  }
  return 'intact';
}

const log = [];
append(log, { at: '2026-03-01T09:00:00Z', actor: 'hr-admin', action: 'SALARY_UPDATE', target: 'emp-17', detail: '42000 -> 45000' });
append(log, { at: '2026-03-01T09:05:00Z', actor: 'hr-admin', action: 'ROLE_GRANT', target: 'emp-22', detail: 'MANAGER' });
append(log, { at: '2026-03-02T11:30:00Z', actor: 'mgr-04', action: 'LEAVE_APPROVE', target: 'emp-31', detail: '2 days' });
console.log('entries:', log.length, 'head:', log.at(-1).hash.slice(0, 12));
console.log('verify:', verify(log));
log[0].detail = '42000 -> 95000'; // someone edits history directly in the database
console.log('after tamper:', verify(log));`,
      output: `entries: 3 head: cb9d256f7b18
verify: intact
after tamper: broken at seq 1`,
      runnable: true,
      steps: [
        'Save as audit-chain.js and run node audit-chain.js (Node 18 or later; written for Node 24).',
        'Each entry includes the previous entry\'s hash, so changing any old entry changes its hash and breaks every link after it, which verify reports.',
        'A chain only proves tampering if the latest hash is also kept somewhere the attacker cannot edit (a separate store or a daily signed export); the database user that writes audit rows should have no UPDATE or DELETE permission.',
      ],
    },
  ],
  lineByLine: [
    { code: 'WHERE tenant_id = :tenantFromToken', note: 'scopes every query to the caller\'s company' },
    { code: 'WITH RECURSIVE team AS (...)', note: 'walks a manager hierarchy of any depth in one query' },
    { code: 'REVOKE UPDATE, DELETE ON audit_log FROM app_user', note: 'makes the audit table append-only for the application' },
  ],
  realWorld: [
    'At TUC this is an advanced project that follows the Employee Management System from the intermediate module; it reuses the leave and approval logic and adds tenants, payroll and auditing.',
  ],
  mistakes: [
    { mistake: 'Taking tenant_id from a request parameter or body', fix: 'Read the tenant only from the verified token and ignore any client-supplied tenant.' },
    { mistake: 'Recalculating and overwriting old payslips when a salary changes', fix: 'Lock each payroll run and issue arrears in a later run, keeping past payslips immutable.' },
    { mistake: 'Letting a manager approve leave for any employee whose ID they know', fix: 'Check that the employee is inside the manager\'s reporting subtree before approving.' },
  ],
  bestPractices: [
    'Filter every query by the tenant from the token.',
    'Compute payroll in integer paise against worked examples.',
    'Append audit entries; never update or delete them.',
  ],
  interview: [
    { level: 'beginner', question: 'How does an employee management platform differ from a basic employee CRUD system?', answer: 'It adds multi-company tenancy, reporting hierarchies, attendance, leave approvals, payroll, audit logging and reports, each with rules and permissions rather than simple create, read, update and delete.' },
    { level: 'beginner', question: 'What is multi-tenancy and how do you isolate tenants in a shared database?', answer: 'Serving several companies from one deployment; each row carries tenant_id, every query filters by the tenant in the verified token, and unique keys include tenant_id.' },
    { level: 'intermediate', question: 'How do you store a reporting hierarchy and query a whole team?', answer: 'Store manager_id on each employee and use a recursive CTE to walk down the tree for a team or up it for an approval chain; cache closure tables if reads dominate.' },
    { level: 'intermediate', question: 'How is loss-of-pay calculated in a monthly payroll?', answer: 'Count unapproved absent days, subtract them from the calendar days of that month to get payable days, and pro-rate the monthly gross by payable days over total days.' },
    { level: 'advanced', question: 'How do you make an audit log tamper-evident?', answer: 'Append-only writes with no UPDATE or DELETE permission, each entry hashing the previous one, and the latest hash anchored in a separate store so edits break verification.' },
    { level: 'scenario', question: 'A customer reports seeing another company\'s employee in search results. What do you do first?', answer: 'Treat it as a security incident: disable the affected endpoint, find the query missing the tenant filter, fix it with a regression test using two tenants, assess exposure from logs and notify as required.' },
    { level: 'production', question: 'How should payroll runs behave when HR corrects a salary after the run is locked?', answer: 'Never edit a locked run; record the correction effective from its date and pay the difference as arrears in the next run, with the change visible in the audit log.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Tenant isolation', task: 'Add tenant_id to every table and enforce it through a repository guard or row-level security, then write tests with two tenants sharing employee codes.', expected: 'Every API test with tenant A\'s token returns zero rows belonging to tenant B.' },
    { level: 'intermediate', title: 'Leave approvals in the hierarchy', task: 'Implement leave requests and approvals where any manager in the employee\'s chain can approve, checked with a recursive query.', expected: 'A skip-level manager can approve, while a manager from another branch receives 404.' },
    { level: 'advanced', title: 'Payroll run', task: 'Build a monthly payroll run with draft, review and lock states, loss-of-pay from attendance and payslip generation.', expected: 'Payslips that match hand-calculated worked examples for three employees, and a locked run that rejects edits.' },
  ],
  quiz: [
    { question: 'In a multi-tenant HR platform, where should the tenant ID used in queries come from?', options: ['A query parameter', 'A hidden form field', 'The verified access token of the caller', 'The employee ID prefix'], answer: 2, explanation: 'Client-supplied values can be changed; the token is signed by the server, so the tenant in it is trustworthy.' },
    { question: 'Why use WITH RECURSIVE for a manager\'s team?', options: ['It is faster than any index', 'The hierarchy can be any depth, and a recursive CTE walks it level by level in one query', 'Joins cannot use manager_id', 'It sorts names alphabetically'], answer: 1, explanation: 'A fixed number of self-joins only reaches a fixed depth; a recursive CTE follows the tree until no more rows are found.' },
    { question: 'What does chaining hashes in an audit log achieve?', options: ['It encrypts the entries', 'It compresses the log', 'Editing or deleting an earlier entry breaks verification of every later entry', 'It makes inserts faster'], answer: 2, explanation: 'Each entry commits to its predecessor, so silent changes become detectable as long as the latest hash is anchored elsewhere.' },
  ],
  diagrams: ['fullstack-architecture', 'jwt-auth', 'java-hashmap'],
};
