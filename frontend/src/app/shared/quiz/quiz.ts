import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { QuizQuestion } from '../../core/models/curriculum.models';
import { ProgressService } from '../../core/services/progress.service';
import { RichText } from '../text/rich-text';

@Component({
  selector: 'app-quiz',
  imports: [RichText],
  template: `
    <form (submit)="$event.preventDefault(); submit()" novalidate>
      @for (q of questions(); track $index; let qi = $index) {
        <fieldset class="question" [attr.aria-describedby]="submitted() ? 'q-' + id() + '-' + qi + '-fb' : null">
          <legend><span class="num">{{ qi + 1 }}.</span> <app-rich-text [value]="q.question" /></legend>
          <div class="options">
            @for (opt of q.options; track $index; let oi = $index) {
              <label
                class="option"
                [class.correct]="submitted() && oi === q.answer"
                [class.wrong]="submitted() && answers()[qi] === oi && oi !== q.answer"
              >
                <input
                  type="radio"
                  [name]="'q-' + id() + '-' + qi"
                  [value]="oi"
                  [checked]="answers()[qi] === oi"
                  [disabled]="submitted()"
                  (change)="choose(qi, oi)"
                />
                <span><app-rich-text [value]="opt" /></span>
              </label>
            }
          </div>
          @if (submitted()) {
            <p class="feedback" [id]="'q-' + id() + '-' + qi + '-fb'" [class.ok]="answers()[qi] === q.answer">
              <strong>{{ answers()[qi] === q.answer ? 'Correct.' : 'Not quite.' }}</strong> <app-rich-text [value]="q.explanation" />
            </p>
          }
        </fieldset>
      }
      <div class="actions">
        @if (!submitted()) {
          <button type="submit" class="btn btn-primary" [disabled]="answeredCount() < questions().length">
            Check answers
          </button>
          <span class="subtle small">{{ answeredCount() }} / {{ questions().length }} answered</span>
        } @else {
          <p class="score" role="status">You scored {{ score() }} / {{ questions().length }}.</p>
          <button type="button" class="btn" (click)="reset()">Try again</button>
        }
      </div>
      @if (!submitted() && previous(); as prev) {
        <p class="subtle small">Previous best attempt: {{ prev.score }} / {{ prev.total }}</p>
      }
    </form>
  `,
  styleUrl: './quiz.scss',
})
export class Quiz {
  private readonly progress = inject(ProgressService);

  readonly questions = input.required<QuizQuestion[]>();
  /** Progress key, e.g. "javascript/closures". */
  readonly id = input.required<string>();

  /** Both reset automatically when the quiz id changes (navigating between lessons). */
  protected readonly answers = linkedSignal<string, (number | undefined)[]>({ source: this.id, computation: () => [] });
  protected readonly submitted = linkedSignal({ source: this.id, computation: () => false });
  protected readonly answeredCount = computed(() => this.answers().filter((a) => a !== undefined).length);
  protected readonly score = computed(() =>
    this.questions().reduce((n, q, i) => n + (this.answers()[i] === q.answer ? 1 : 0), 0),
  );
  protected readonly previous = computed(() => this.progress.quizzes()[this.id()]);

  protected choose(question: number, option: number): void {
    this.answers.update((list) => {
      const next = [...list];
      next[question] = option;
      return next;
    });
  }

  protected submit(): void {
    if (this.answeredCount() < this.questions().length) {
      return;
    }
    this.submitted.set(true);
    const best = this.previous();
    if (!best || this.score() >= best.score) {
      this.progress.saveQuiz(this.id(), { score: this.score(), total: this.questions().length });
    }
  }

  protected reset(): void {
    this.answers.set([]);
    this.submitted.set(false);
  }
}
