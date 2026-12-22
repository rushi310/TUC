import { inject } from '@angular/core';
import { RenderMode, ServerRoute } from '@angular/ssr';
import { DOMAINS } from './content/domains';
import { LESSONS } from './content/lessons';
import { DiagramService } from './core/services/diagram.service';

/**
 * Every curriculum page is prerendered to static HTML at build time (fast first paint, SEO,
 * deployable to any static host). Learner progress is applied client-side after hydration.
 */
export const serverRoutes: ServerRoute[] = [
  { path: '', renderMode: RenderMode.Prerender },
  { path: 'paths', renderMode: RenderMode.Prerender },
  { path: 'diagrams', renderMode: RenderMode.Prerender },
  { path: 'library', renderMode: RenderMode.Prerender },
  { path: 'interview', renderMode: RenderMode.Prerender },
  // Account pages are prerendered as empty shells; everything personal loads in the browser.
  { path: 'login', renderMode: RenderMode.Prerender },
  { path: 'register', renderMode: RenderMode.Prerender },
  { path: 'account', renderMode: RenderMode.Prerender },
  {
    path: 'learn/:domainId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => DOMAINS.map((d) => ({ domainId: d.id })),
  },
  {
    path: 'learn/:domainId/:topicId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () =>
      Object.keys(LESSONS).map((key) => {
        const [domainId, topicId] = key.split('/');
        return { domainId, topicId };
      }),
  },
  {
    path: 'diagrams/:diagramId',
    renderMode: RenderMode.Prerender,
    getPrerenderParams: async () => {
      const diagrams = await inject(DiagramService).loadAll();
      return diagrams.map((d) => ({ diagramId: d.id }));
    },
  },
  { path: '**', renderMode: RenderMode.Server, status: 404 },
];
