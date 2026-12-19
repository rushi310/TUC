import { Routes } from '@angular/router';

/** Every feature page is lazy loaded; curriculum content is split further per domain and per lesson. */
export const routes: Routes = [
  {
    path: '',
    title: 'Dashboard · FullStack Mastery',
    loadComponent: () => import('./features/dashboard/dashboard-page').then((m) => m.DashboardPage),
  },
  {
    path: 'paths',
    title: 'Learning Paths · FullStack Mastery',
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
    title: 'Interactive Diagrams · FullStack Mastery',
    loadComponent: () => import('./features/diagrams/diagrams-page').then((m) => m.DiagramsPage),
  },
  {
    path: 'diagrams/:diagramId',
    loadComponent: () => import('./features/diagrams/diagram-page').then((m) => m.DiagramPage),
  },
  {
    path: 'library',
    title: 'My Library · FullStack Mastery',
    loadComponent: () => import('./features/library/library-page').then((m) => m.LibraryPage),
  },
  {
    path: 'interview',
    title: 'Interview Question Bank · FullStack Mastery',
    loadComponent: () => import('./features/interview/interview-page').then((m) => m.InterviewPage),
  },
  {
    path: '**',
    title: 'Page not found · FullStack Mastery',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
