import { Component, computed, effect, inject, input, resource } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { DIAGRAM_LESSONS } from '../../content/lesson-summaries';
import { CurriculumService } from '../../core/services/curriculum.service';
import { DiagramService } from '../../core/services/diagram.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';
import { DiagramPlayer } from '../../shared/diagram/diagram-player';

@Component({
  selector: 'app-diagram-page',
  imports: [RouterLink, Breadcrumbs, DiagramPlayer],
  template: `
    <div class="page">
      @if (diagram.value(); as dg) {
        <app-breadcrumbs
          [items]="[{ label: 'Dashboard', link: ['/'] }, { label: 'Diagrams', link: ['/diagrams'] }, { label: dg.title }]"
        />
        <h1 class="visually-hidden">{{ dg.title }}</h1>
        <app-diagram-player [diagram]="dg" [headingLevel]="2" />

        <section class="section" aria-labelledby="related-title">
          <h2 id="related-title">Learn the concept</h2>
          <ul class="links">
            <li>
              <a [routerLink]="['/learn', dg.domainId]">{{ domainTitle() }} — complete syllabus</a>
            </li>
            @for (l of relatedLessons(); track l.domainId + l.topicId) {
              <li>
                <a [routerLink]="['/learn', l.domainId, l.topicId]">Lesson: {{ l.title }}</a>
              </li>
            }
          </ul>
        </section>
      } @else if (diagram.isLoading()) {
        <p class="muted" role="status">Loading diagram…</p>
      } @else {
        <div class="empty-state">
          <h1>Diagram not found</h1>
          <p><a routerLink="/diagrams">Browse all diagrams</a></p>
        </div>
      }
    </div>
  `,
  styles: `
    .links {
      display: grid;
      gap: 6px;
      padding-left: 1.2em;
    }
  `,
})
export class DiagramPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly diagramService = inject(DiagramService);

  readonly diagramId = input.required<string>();

  protected readonly diagram = resource({
    params: () => this.diagramId(),
    loader: ({ params }) => this.diagramService.load(params),
  });

  /** Lessons whose visual-explanation section references this diagram. */
  protected readonly relatedLessons = computed(() => DIAGRAM_LESSONS[this.diagramId()] ?? []);

  protected readonly domainTitle = computed(() => {
    const id = this.diagram.value()?.domainId;
    return id ? (this.curriculum.domain(id)?.title ?? id) : '';
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const dg = this.diagram.value();
      if (dg) title.setTitle(`${dg.title} — Interactive Diagram · FullStack Mastery`);
    });
  }
}
