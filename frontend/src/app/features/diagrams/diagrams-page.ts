import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurriculumService } from '../../core/services/curriculum.service';
import { DiagramService } from '../../core/services/diagram.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';

@Component({
  selector: 'app-diagrams-page',
  imports: [RouterLink, Breadcrumbs],
  template: `
    <div class="page">
      <app-breadcrumbs [items]="[{ label: 'Dashboard', link: ['/'] }, { label: 'Interactive diagrams' }]" />
      <header class="page-header">
        <p class="eyebrow">Visual learning</p>
        <h1>Interactive diagrams</h1>
        <p>
          Step-by-step animations of how things actually run. Each one plays, pauses, steps forward and back, highlights the
          active components and explains every step. Every node has a tooltip — hover it or focus it with Tab.
        </p>
      </header>

      @for (g of groups(); track g.domainId) {
        <section class="section" [attr.aria-labelledby]="'dg-' + g.domainId">
          <div class="section-head">
            <h2 [id]="'dg-' + g.domainId">{{ g.title }}</h2>
            <a [routerLink]="['/learn', g.domainId]" fragment="diagrams">Domain diagrams section</a>
          </div>
          <ul class="grid">
            @for (dg of g.items; track dg.id) {
              <li>
                <a class="card card-link item" [routerLink]="['/diagrams', dg.id]">
                  <span class="subtle small">{{ dg.steps.length }} steps · {{ dg.nodes.length }} components</span>
                  <h3>{{ dg.title }}</h3>
                  <p class="muted small">{{ dg.summary }}</p>
                </a>
              </li>
            }
          </ul>
        </section>
      }
    </div>
  `,
  styles: `
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    .item {
      height: 100%;
    }
    .item h3 {
      margin: 6px 0;
    }
    .item p {
      margin: 0;
    }
  `,
})
export class DiagramsPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly diagramService = inject(DiagramService);
  private readonly diagrams = resource({ loader: () => this.diagramService.loadAll() });

  protected readonly groups = computed(() => {
    const list = this.diagrams.value() ?? [];
    return this.curriculum.domains
      .map((d) => ({ domainId: d.id, title: d.title, items: list.filter((x) => x.domainId === d.id) }))
      .filter((g) => g.items.length > 0);
  });
}
