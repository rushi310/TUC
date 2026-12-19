import { Component, computed, effect, inject, input, linkedSignal, resource, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { CodeExample, InterviewQuestion, Level } from '../../core/models/curriculum.models';
import { CurriculumService } from '../../core/services/curriculum.service';
import { DiagramService } from '../../core/services/diagram.service';
import { ProgressService } from '../../core/services/progress.service';
import { Breadcrumbs } from '../../shared/breadcrumbs/breadcrumbs';
import { CodeBlock } from '../../shared/code/code-block';
import { DiagramPlayer } from '../../shared/diagram/diagram-player';
import { Quiz } from '../../shared/quiz/quiz';
import { RichText } from '../../shared/text/rich-text';

type InterviewFilter = 'all' | InterviewQuestion['level'];

/** The fixed lesson template: the same 12 numbered sections for every topic, followed by a quiz and notes. */
const SECTIONS = [
  { id: 'definition', label: 'Definition' },
  { id: 'why', label: 'Why do we need it?' },
  { id: 'internals', label: 'How it works internally' },
  { id: 'syntax', label: 'Syntax' },
  { id: 'examples', label: 'Examples' },
  { id: 'line-by-line', label: 'Line-by-line explanation' },
  { id: 'real-world', label: 'Real-world example' },
  { id: 'mistakes', label: 'Common mistakes' },
  { id: 'best-practices', label: 'Best practices' },
  { id: 'interview', label: 'Interview preparation' },
  { id: 'assignments', label: 'Practical assignments' },
  { id: 'visual', label: 'Visual explanation' },
] as const;

@Component({
  selector: 'app-lesson-page',
  imports: [RouterLink, Breadcrumbs, CodeBlock, DiagramPlayer, Quiz, RichText],
  templateUrl: './lesson-page.html',
  styleUrl: './lesson-page.scss',
  host: {
    '(document:keydown)': 'onKey($event)',
  },
})
export class LessonPage {
  private readonly curriculum = inject(CurriculumService);
  private readonly diagramService = inject(DiagramService);
  private readonly router = inject(Router);
  protected readonly progress = inject(ProgressService);

  readonly domainId = input.required<string>();
  readonly topicId = input.required<string>();

  protected readonly sections = SECTIONS;
  protected readonly domain = computed(() => this.curriculum.domain(this.domainId()));
  protected readonly key = computed(() => `${this.domainId()}/${this.topicId()}`);

  protected readonly data = resource({
    params: () => ({ domainId: this.domainId(), topicId: this.topicId() }),
    loader: async ({ params }) => {
      const [lesson, syllabus] = await Promise.all([
        this.curriculum.loadLesson(params.domainId, params.topicId),
        this.curriculum.loadSyllabus(params.domainId),
      ]);
      const diagrams = await this.diagramService.loadMany(lesson.diagrams);
      const refs = this.curriculum.topicRefs(syllabus);
      return { lesson, syllabus, diagrams, refs };
    },
  });

  protected readonly lesson = computed(() => this.data.value()?.lesson);

  /** Syllabus context for this topic: module, related topics, neighbouring lessons. */
  protected readonly context = computed(() => {
    const d = this.data.value();
    if (!d) return undefined;
    const index = d.refs.findIndex((r) => r.topic.id === this.topicId());
    const ref = d.refs[index];
    const module = d.syllabus.modules.find((m) => m.id === ref?.moduleId);
    const lessonRefs = d.refs.filter((r) => r.hasLesson);
    const li = lessonRefs.findIndex((r) => r.topic.id === this.topicId());
    const nextTopic = index >= 0 ? d.refs[index + 1] : undefined;
    return {
      ref,
      module,
      related: d.refs.filter((r) => r.moduleId === ref?.moduleId && r.topic.id !== this.topicId()),
      prevLesson: li > 0 ? lessonRefs[li - 1] : undefined,
      nextLesson: li >= 0 && li < lessonRefs.length - 1 ? lessonRefs[li + 1] : undefined,
      nextTopic,
    };
  });

  protected readonly moduleProgress = computed(() => {
    const c = this.context();
    const d = this.data.value();
    if (!c?.module || !d) return { done: 0, lessons: 0, topics: 0 };
    const inModule = d.refs.filter((r) => r.moduleId === c.module!.id);
    const lessons = inModule.filter((r) => r.hasLesson);
    const done = lessons.filter((r) => this.progress.isCompleted(`${this.domainId()}/${r.topic.id}`)).length;
    return { done, lessons: lessons.length, topics: inModule.length };
  });

  protected readonly examplesByLevel = computed(() => {
    const examples = this.lesson()?.examples ?? [];
    const order: Level[] = ['beginner', 'intermediate', 'advanced'];
    return order
      .map((level) => ({ level, items: examples.filter((e) => e.level === level) }))
      .filter((g) => g.items.length > 0);
  });

  protected readonly interviewFilter = linkedSignal<string, InterviewFilter>({ source: this.key, computation: () => 'all' });
  protected readonly interviewLevels = computed(() => {
    const present = new Set((this.lesson()?.interview ?? []).map((q) => q.level));
    return (['beginner', 'intermediate', 'advanced', 'scenario', 'production'] as const).filter((l) => present.has(l));
  });
  protected readonly interview = computed(() => {
    const f = this.interviewFilter();
    return (this.lesson()?.interview ?? []).filter((q) => f === 'all' || q.level === f);
  });

  protected readonly isComplete = computed(() => this.progress.completed().has(this.key()));
  protected readonly isBookmarked = computed(() => this.progress.bookmarkSet().has(this.key()));
  protected readonly note = computed(() => this.progress.notes()[this.key()] ?? '');

  constructor() {
    const title = inject(Title);
    effect(() => {
      const l = this.lesson();
      const d = this.domain();
      if (l && d) {
        title.setTitle(`${l.title} — ${d.title} · FullStack Mastery`);
      }
    });

    // Record the visit (for "Recently viewed" and "Resume learning") once progress has loaded.
    effect(() => {
      const l = this.lesson();
      if (l && this.progress.ready()) {
        const entry = { domainId: this.domainId(), topicId: this.topicId(), title: l.title };
        untracked(() => this.progress.recordVisit(entry));
      }
    });
  }

  protected toggleComplete(): void {
    this.progress.toggleCompleted(this.key());
  }

  protected toggleBookmark(): void {
    this.progress.toggleBookmark(this.key());
  }

  protected onNote(event: Event): void {
    this.progress.setNote(this.key(), (event.target as HTMLTextAreaElement).value);
  }

  protected exampleId(e: CodeExample, i: number): string {
    return `${e.level}-${i}`;
  }

  protected onKey(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, dialog, [contenteditable="true"]')) return;
    const c = this.context();
    switch (event.key) {
      case 'n':
        if (c?.nextLesson) void this.router.navigate(['/learn', this.domainId(), c.nextLesson.topic.id]);
        break;
      case 'p':
        if (c?.prevLesson) void this.router.navigate(['/learn', this.domainId(), c.prevLesson.topic.id]);
        break;
      case 'm':
        this.toggleComplete();
        break;
      case 'b':
        this.toggleBookmark();
        break;
    }
  }
}
