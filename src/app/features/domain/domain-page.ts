import { Component, computed, effect, inject, input, linkedSignal, resource } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Level } from '../../core/models/curriculum.models';
import { CurriculumService } from '../../core/services/curriculum.service';
import { DiagramService } from '../../core/services/diagram.service';
import { ProgressService } from '../../core/services/progress.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';
import { DiagramPlayer } from '../../shared/diagram/diagram-player';

type LevelFilter = 'all' | Level;

/**
 * Domain page. Presentation order is fixed by the curriculum design:
 * 1) complete syllabus → 2) detailed lessons → 3) interview preparation → 4) visual diagrams.
 */
@Component({
  selector: 'app-domain-page',
  imports: [RouterLink, Breadcrumbs, DiagramPlayer],
  templateUrl: './domain-page.html',
  styleUrl: './domain-page.scss',
})
export class DomainPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly diagramService = inject(DiagramService);
  protected readonly progress = inject(ProgressService);

  /** Bound from the :domainId route parameter. */
  readonly domainId = input.required<string>();

  protected readonly domain = computed(() => this.curriculum.domain(this.domainId()));
  protected readonly syllabus = resource({
    params: () => this.domainId(),
    loader: ({ params }) => this.curriculum.loadSyllabus(params),
  });
  protected readonly lessons = resource({
    params: () => this.domainId(),
    loader: async ({ params }) => {
      const [syllabus, summaries] = await Promise.all([
        this.curriculum.loadSyllabus(params),
        this.curriculum.loadSummaries(params),
      ]);
      const byTopic = new Map(summaries.map((s) => [s.topicId, s]));
      return this.curriculum.topicRefs(syllabus).flatMap((ref) => {
        const lesson = byTopic.get(ref.topic.id);
        return lesson ? [{ ref, lesson }] : [];
      });
    },
  });
  protected readonly diagrams = resource({
    params: () => this.domainId(),
    loader: async ({ params }) => (await this.diagramService.loadAll()).filter((d) => d.domainId === params),
  });

  protected readonly levelFilter = linkedSignal<string, LevelFilter>({ source: this.domainId, computation: () => 'all' });
  /** Expanded module ids. All expanded by default so the whole syllabus is visible up front. */
  protected readonly expanded = linkedSignal<string[] | undefined, Set<string>>({
    source: () => this.syllabus.value()?.modules.map((m) => m.id),
    computation: (ids) => new Set(ids ?? []),
  });

  protected readonly modules = computed(() => {
    const s = this.syllabus.value();
    if (!s) return [];
    const filter = this.levelFilter();
    return s.modules
      .map((module) => ({
        module,
        topics: module.topics
          .map((topic) => ({
            topic,
            level: topic.level ?? module.level,
            hasLesson: this.curriculum.hasLesson(s.id, topic.id),
            key: `${s.id}/${topic.id}`,
          }))
          .filter((t) => filter === 'all' || t.level === filter),
      }))
      .filter((m) => m.topics.length > 0);
  });

  protected readonly totals = computed(() => {
    const s = this.syllabus.value();
    if (!s) return { modules: 0, topics: 0, hours: 0 };
    return {
      modules: s.modules.length,
      topics: s.modules.reduce((n, m) => n + m.topics.length, 0),
      hours: s.modules.reduce((n, m) => n + m.hours, 0),
    };
  });

  protected readonly lessonCount = computed(() => this.curriculum.lessonCount(this.domainId()));
  protected readonly doneCount = computed(() => {
    this.progress.completed();
    return this.progress.completedIn(this.domainId());
  });
  protected readonly interviewCount = computed(() =>
    (this.lessons.value() ?? []).reduce((n, l) => n + l.lesson.questions, 0),
  );

  protected readonly levels: { value: LevelFilter; label: string }[] = [
    { value: 'all', label: 'All levels' },
    { value: 'beginner', label: 'Beginner' },
    { value: 'intermediate', label: 'Intermediate' },
    { value: 'advanced', label: 'Advanced' },
  ];

  constructor() {
    const title = inject(Title);
    effect(() => {
      const d = this.domain();
      title.setTitle(d ? `${d.title} — Complete Syllabus · FullStack Mastery` : 'Domain not found · FullStack Mastery');
    });
  }

  protected toggle(id: string): void {
    this.expanded.update((set) => {
      const next = new Set(set);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  protected setAll(open: boolean): void {
    this.expanded.set(new Set(open ? (this.syllabus.value()?.modules.map((m) => m.id) ?? []) : []));
  }

  protected moduleDone(topics: { key: string; hasLesson: boolean }[]): number {
    return topics.filter((t) => t.hasLesson && this.progress.isCompleted(t.key)).length;
  }

  protected moduleLessons(topics: { hasLesson: boolean }[]): number {
    return topics.filter((t) => t.hasLesson).length;
  }
}
