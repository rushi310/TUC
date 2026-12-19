import { Component, computed, inject, resource } from '@angular/core';
import { RouterLink } from '@angular/router';
import { DOMAIN_GROUPS } from '../../content/domains';
import { CurriculumService } from '../../core/services/curriculum.service';
import { DiagramService } from '../../core/services/diagram.service';
import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-dashboard-page',
  imports: [RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly curriculum = inject(CurriculumService);
  protected readonly progress = inject(ProgressService);
  private readonly diagramService = inject(DiagramService);

  private readonly syllabi = resource({ loader: () => this.curriculum.loadAllSyllabi() });
  protected readonly diagrams = resource({ loader: () => this.diagramService.loadAll() });

  protected readonly totalLessons = this.curriculum.lessonCount();
  protected readonly completedCount = computed(() => this.progress.completed().size);
  protected readonly overallPercent = computed(() =>
    this.totalLessons ? Math.round((this.completedCount() / this.totalLessons) * 100) : 0,
  );

  protected readonly stats = computed(() => {
    const all = this.syllabi.value() ?? [];
    const modules = all.reduce((n, s) => n + s.modules.length, 0);
    const topics = all.reduce((n, s) => n + s.modules.reduce((m, mod) => m + mod.topics.length, 0), 0);
    const hours = all.reduce((n, s) => n + s.modules.reduce((m, mod) => m + mod.hours, 0), 0);
    return { modules, topics, hours };
  });

  protected readonly groups = computed(() => {
    this.progress.completed();
    const syllabi = new Map((this.syllabi.value() ?? []).map((s) => [s.id, s]));
    return DOMAIN_GROUPS.map((name) => ({
      name,
      domains: this.curriculum.domains
        .filter((d) => d.group === name)
        .map((d) => {
          const s = syllabi.get(d.id);
          const lessons = this.curriculum.lessonCount(d.id);
          return {
            ...d,
            modules: s?.modules.length ?? 0,
            topics: s?.modules.reduce((n, m) => n + m.topics.length, 0) ?? 0,
            lessons,
            done: this.progress.completedIn(d.id),
          };
        }),
    }));
  });

  protected readonly resume = computed(() => {
    const last = this.progress.lastVisited();
    return last && this.curriculum.hasLesson(last.domainId, last.topicId) ? last : undefined;
  });

  protected readonly recent = computed(() =>
    this.progress
      .recent()
      .filter((r) => this.curriculum.hasLesson(r.domainId, r.topicId))
      .slice(0, 6),
  );

  protected domainTitle(id: string): string {
    return this.curriculum.domain(id)?.title ?? id;
  }
}
