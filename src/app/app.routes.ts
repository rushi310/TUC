import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

/** Every feature page is lazy loaded; curriculum content is split further per domain and per lesson. */
export const routes: Routes = [
  {
    path: '',
    title: 'Dashboard · TUC',
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'paths',
    title: 'Learning Paths · TUC',
    loadComponent: () => import('./features/paths/paths-page').then((m) => m.PathsPage),
  },
  {
    path: 'learn/:domainId',
    loadComponent: () => import('./features/domain/domain-page').then((m) => m.DomainPage),
  },
  {
    path: 'learn/:domainId/:topicId',
    loadComponent: () => import('./features/lesson/lesson-page').then((m) => m.LessonPage),
  },
  {
    path: 'diagrams',
    title: 'Interactive Diagrams · TUC',
    loadComponent: () => import('./features/diagrams/diagrams-page').then((m) => m.DiagramsPage),
  },
  {
    path: 'diagrams/:diagramId',
    loadComponent: () => import('./features/diagrams/diagram-page').then((m) => m.DiagramPage),
  },
  {
    path: 'library',
    title: 'My Library · TUC',
    loadComponent: () => import('./features/library/library-page').then((m) => m.LibraryPage),
  },
  {
    path: 'interview',
    title: 'Interview Question Bank · TUC',
    loadComponent: () => import('./features/interview/interview-page').then((m) => m.InterviewPage),
  },
  {
    path: 'login',
    title: 'Sign in · TUC',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login-page').then((m) => m.LoginPage),
  },
  {
    path: 'register',
    title: 'Create an account · TUC',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register-page').then((m) => m.RegisterPage),
  },
  {
    path: 'account',
    title: 'Your account · TUC',
    canActivate: [authGuard],
    loadComponent: () => import('./features/account/account-page').then((m) => m.AccountPage),
  },
  {
    path: '**',
    title: 'Page not found · TUC',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
