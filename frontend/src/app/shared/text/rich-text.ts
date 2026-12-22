import { Component, computed, input } from '@angular/core';

interface Segment {
  code: boolean;
  text: string;
}

/**
 * Renders a content string where `backtick` spans become inline code.
 * Text is always bound as text — never as HTML — so curriculum content cannot inject markup.
 */
@Component({
  selector: 'app-rich-text',
  template: `@for (seg of segments(); track $index) {@if (seg.code) {<code>{{ seg.text }}</code>} @else {{{ seg.text }}}}`,
})
export class RichText {
  readonly value = input.required<string>();

  protected readonly segments = computed<Segment[]>(() =>
    this.value()
      .split(/`([^`]+)`/g)
      .map((text, i) => ({ code: i % 2 === 1, text }))
      .filter((s) => s.text.length > 0),
  );
}
