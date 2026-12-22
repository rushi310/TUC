import { Lesson } from '../../../core/models/curriculum.models';

export const LESSON: Lesson = {
  domainId: 'projects',
  topicId: 'employee-management-system',
  title: 'Employee Management System',
  level: 'intermediate',
  minutes: 600,
  summary: 'Build an employee management system with departments, employees, roles and leave requests: requirements, a relational schema with constraints, a layered Spring Boot or Node API, role-based access for admin, manager and employee, search and pagination, an approval workflow, an Angular front end, tests and deployment.',

  definition: [
    'An employee management system (EMS) stores employees and their departments, managers, roles and leave requests, and lets HR administrators, managers and employees each perform the actions their role allows.',
  ],
  why: [
    'It is a realistic business application with relations, workflows and permissions, which is why it is one of the most common machine tests and interview projects for full-stack freshers.',
  ],
  internals: [
    'Requirements: admins manage departments and employees; employees view their profile and apply for leave; managers approve or reject leave for their direct reports only; search employees by name, department and status with pagination; a leave balance that cannot go negative; an audit of who approved what.',
    'Database schema: departments (id, name unique), employees (id, code unique, name, email unique, department_id, manager_id self-reference, role, status, joined_on), leave_requests (id, employee_id, from_date, to_date, days, status, decided_by, decided_at, reason) with a check that to_date is on or after from_date.',
    'API specification: GET/POST /api/v1/employees, GET/PUT /api/v1/employees/{id}, GET /api/v1/employees?search=&departmentId=&page=, POST /api/v1/leave-requests, GET /api/v1/leave-requests?status=PENDING (manager inbox), POST /api/v1/leave-requests/{id}/approve and /reject.',
    'Architecture: controller, service and repository layers; DTOs for input and output; a service method that checks the manager relationship before deciding; a transaction around approval that updates the request and the balance; global exception handling with one error shape.',
    'Testing and deployment: unit-test the approval rules, integration-test the repository queries and authorisation (a manager cannot approve another team\'s request), and deploy the API and database with environment-based configuration and migrations.',
  ],
  syntax: [
    {
      title: 'Relational schema',
      level: 'intermediate',
      language: 'sql',
      code: `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE employees (
  id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  department_id INTEGER NOT NULL REFERENCES departments(id),
  manager_id INTEGER REFERENCES employees(id),
  role TEXT NOT NULL CHECK (role IN ('ADMIN','MANAGER','EMPLOYEE')),
  leave_balance INTEGER NOT NULL DEFAULT 18 CHECK (leave_balance >= 0));
CREATE TABLE leave_requests (
  id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employees(id),
  from_date TEXT NOT NULL, to_date TEXT NOT NULL, days INTEGER NOT NULL CHECK (days > 0),
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  decided_by INTEGER REFERENCES employees(id), CHECK (to_date >= from_date));`,
    },
  ],
  examples: [
    {
      title: 'Schema with a manager inbox query',
      level: 'beginner',
      language: 'sql',
      filename: 'ems.sql',
      code: `CREATE TABLE departments (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, department_id INTEGER NOT NULL REFERENCES departments(id),
  manager_id INTEGER REFERENCES employees(id), leave_balance INTEGER NOT NULL DEFAULT 18 CHECK (leave_balance >= 0));
CREATE TABLE leave_requests (id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL REFERENCES employees(id),
  days INTEGER NOT NULL CHECK (days > 0), status TEXT NOT NULL DEFAULT 'PENDING');
INSERT INTO departments VALUES (1, 'Engineering'), (2, 'Training');
INSERT INTO employees VALUES (1, 'Meera', 1, NULL, 18), (2, 'Kiran', 1, 1, 18), (3, 'Arjun', 1, 1, 4), (4, 'Sana', 2, NULL, 18), (5, 'Dev', 2, 4, 18);
INSERT INTO leave_requests (employee_id, days) VALUES (2, 3), (3, 2), (5, 1);
-- Meera's inbox: pending requests from her direct reports only
SELECT r.id, e.name, r.days, e.leave_balance
FROM leave_requests r JOIN employees e ON e.id = r.employee_id
WHERE e.manager_id = 1 AND r.status = 'PENDING'
ORDER BY r.id;
-- headcount per department, including managers
SELECT d.name, COUNT(e.id) AS headcount
FROM departments d LEFT JOIN employees e ON e.department_id = d.id
GROUP BY d.name ORDER BY d.name;`,
      output: `id  name   days  leave_balance
--  -----  ----  -------------
1   Kiran  3     18
2   Arjun  2     4

name         headcount
-----------  ---------
Engineering  3
Training     2`,
      steps: [
        'The output was produced by running this script in SQLite 3.53; the same SQL runs on PostgreSQL and MySQL with INTEGER PRIMARY KEY replaced by an identity or AUTO_INCREMENT column.',
        'The self-referencing manager_id models the reporting line. Filtering by e.manager_id = 1 is the authorisation rule in SQL form: Meera sees Kiran and Arjun but not Dev, who reports to Sana.',
        'The LEFT JOIN keeps departments with no employees; COUNT(e.id) counts only matched rows.',
      ],
    },
    {
      title: 'Approval in one transaction',
      level: 'intermediate',
      language: 'sql',
      filename: 'approve.sql',
      code: `CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, manager_id INTEGER, leave_balance INTEGER NOT NULL CHECK (leave_balance >= 0));
CREATE TABLE leave_requests (id INTEGER PRIMARY KEY, employee_id INTEGER NOT NULL, days INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'PENDING', decided_by INTEGER);
INSERT INTO employees VALUES (1, 'Meera', NULL, 18), (2, 'Kiran', 1, 18), (3, 'Arjun', 1, 4);
INSERT INTO leave_requests (id, employee_id, days) VALUES (10, 2, 3), (11, 3, 6);
-- approve request 10: both statements succeed together
BEGIN;
UPDATE leave_requests SET status = 'APPROVED', decided_by = 1 WHERE id = 10 AND status = 'PENDING';
UPDATE employees SET leave_balance = leave_balance - 3 WHERE id = 2;
COMMIT;
-- approve request 11: Arjun has only 4 days, so the CHECK constraint fails and the service rolls back
BEGIN;
UPDATE leave_requests SET status = 'APPROVED', decided_by = 1 WHERE id = 11 AND status = 'PENDING';
UPDATE employees SET leave_balance = leave_balance - 6 WHERE id = 3;
ROLLBACK;
SELECT r.id, r.status, e.name, e.leave_balance FROM leave_requests r JOIN employees e ON e.id = r.employee_id ORDER BY r.id;`,
      output: `Error: CHECK constraint failed: leave_balance >= 0

id  status    name   leave_balance
--  --------  -----  -------------
10  APPROVED  Kiran  15
11  PENDING   Arjun  4`,
      steps: [
        'The output was produced by running this script in SQLite 3.53; the failing UPDATE prints a CHECK constraint error, and the application layer responds by issuing ROLLBACK, as a Spring @Transactional method or a database driver transaction would.',
        'Request 10 is approved and Kiran\'s balance drops to 15 in one atomic unit. Request 11 stays PENDING and Arjun keeps 4 days, because the rollback undoes the status change made before the failure.',
        'The condition status = \'PENDING\' in the UPDATE makes approval idempotent: a second approval of the same request changes no rows, which the service reports as 409.',
      ],
    },
    {
      title: 'Service rule: managers decide only for their reports',
      level: 'advanced',
      language: 'java',
      filename: 'LeaveService.java',
      code: `// Spring Boot 3.5, Java 21: service layer for leave decisions
@Service
public class LeaveService {
    private final LeaveRequestRepository requests;
    private final EmployeeRepository employees;

    public LeaveService(LeaveRequestRepository requests, EmployeeRepository employees) {
        this.requests = requests;
        this.employees = employees;
    }

    @Transactional
    public LeaveResponse approve(long requestId, long managerId) {
        LeaveRequest request = requests.findById(requestId)
                .orElseThrow(() -> new NotFoundException("Leave request " + requestId + " not found"));
        Employee employee = request.getEmployee();
        if (employee.getManager() == null || employee.getManager().getId() != managerId) {
            throw new ForbiddenException("You can only decide leave for your direct reports");
        }
        if (request.getStatus() != LeaveStatus.PENDING) {
            throw new ConflictException("Leave request is already " + request.getStatus());
        }
        if (employee.getLeaveBalance() < request.getDays()) {
            throw new BusinessRuleException("Insufficient leave balance");
        }
        employee.setLeaveBalance(employee.getLeaveBalance() - request.getDays());
        request.approve(managerId, Instant.now());
        return LeaveResponse.from(request);           // dirty checking flushes both changes at commit
    }
}
// Controller: managerId comes from the authenticated principal, never from the request body
// @PostMapping("/{id}/approve") LeaveResponse approve(@PathVariable long id, @AuthenticationPrincipal StaffUser user)
//     { return leaveService.approve(id, user.employeeId()); }`,
      output: `Behaviour (illustrative): Meera approving Kiran's request returns 200 with status APPROVED;
Sana approving it returns 403; approving it twice returns 409; approving more days than the balance returns 422.`,
      steps: [
        'Illustrative; the exception classes map to HTTP statuses in a @RestControllerAdvice, and the entities use JPA relationships for employee and manager.',
        'Checking the role MANAGER is not enough: a manager must also be the employee\'s manager. Taking managerId from the authenticated principal prevents a caller from approving as someone else by editing the request.',
        '@Transactional makes the balance update and status change commit together; if any check throws, nothing is written.',
      ],
    },
  ],
  lineByLine: [
    { code: 'manager_id INTEGER REFERENCES employees(id)', note: 'A self-reference models the reporting line.' },
    { code: 'WHERE id = 10 AND status = \'PENDING\'', note: 'A second approval changes nothing.' },
    { code: '@AuthenticationPrincipal StaffUser user', note: 'The acting manager comes from the token, not the body.' },
  ],
  realWorld: [
    'TUC uses the EMS as the main intermediate machine test: learners implement employees and leave approval in a fixed time, and reviewers check the schema constraints, the manager authorisation rule and the transaction around approval.',
  ],
  mistakes: [
    { mistake: 'Checking only the role for approvals.', fix: 'Also verify the manager relationship.' },
    { mistake: 'Updating status and balance in separate transactions.', fix: 'One transaction for both.' },
    { mistake: 'Taking the approver id from the request body.', fix: 'Use the authenticated user.' },
  ],
  bestPractices: [
    'Model relationships and constraints in the database.',
    'Authorise by relationship, not only by role.',
    'Wrap multi-step updates in one transaction.',
  ],
  interview: [
    { level: 'beginner', question: 'How would you design the database for an employee management system?', answer: 'Create departments, employees with a department foreign key and a self-referencing manager key, and leave requests referencing employees, with unique, not-null and check constraints enforcing the business rules.' },
    { level: 'beginner', question: 'How do you model the manager relationship?', answer: 'Add a nullable manager_id column on employees that references the employees table itself, which forms a tree of reporting lines that can be queried with joins or recursive queries.' },
    { level: 'intermediate', question: 'How do you implement role-based and relationship-based authorisation?', answer: 'Use roles for coarse rules such as only admins create employees, then check ownership in the service, such as a manager deciding only for employees whose manager_id matches the authenticated user.' },
    { level: 'intermediate', question: 'Why should leave approval run in a transaction?', answer: 'Approval changes the request status and the employee balance; a transaction ensures both commit or neither does, so a failure never leaves an approved request without a deducted balance.' },
    { level: 'advanced', question: 'How do you implement employee search with pagination?', answer: 'Accept optional filters and page parameters, build the query with only the supplied conditions, use indexes on searched columns, return the page with the total count and sort by a stable key.' },
    { level: 'scenario', question: 'Two HR admins approve the same leave request at the same moment. How do you prevent a double deduction?', answer: 'Make the update conditional on status PENDING or use optimistic locking with a version column, so only one transaction changes the row and the other gets zero rows or a conflict.' },
    { level: 'production', question: 'What would you show in an EMS demo to an interviewer?', answer: 'The schema and its constraints, a manager approving and being refused for another team, the transaction keeping balances correct, the error format, tests for those rules and the deployed application.' },
  ],
  assignments: [
    { level: 'beginner', title: 'Schema', task: 'Create the schema with all constraints and sample data.', expected: 'Constraint violations are rejected.' },
    { level: 'intermediate', title: 'Workflow', task: 'Implement leave apply, approve and reject with authorisation.', expected: 'Tests cover the forbidden case.' },
    { level: 'advanced', title: 'Front end', task: 'Build the employee list and manager inbox screens.', expected: 'Paged search and actions work.' },
  ],
  quiz: [
    { question: 'Which column models the reporting line?', options: ['department_id', 'manager_id referencing employees', 'role'], answer: 1, explanation: 'A self-reference forms the hierarchy.' },
    { question: 'How should an approval handle a second click?', options: ['Deduct again', 'Change nothing because the status is no longer PENDING', 'Delete the request'], answer: 1, explanation: 'Conditional updates make it idempotent.' },
    { question: 'Where should the approver id come from?', options: ['The request body', 'The authenticated principal', 'A query parameter'], answer: 1, explanation: 'Clients cannot impersonate another manager.' },
  ],
  diagrams: [],
};
