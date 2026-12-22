import { Component, computed, effect, input, linkedSignal, signal } from '@angular/core';
import { Diagram, DiagramNode } from '../../core/models/curriculum.models';
import { layoutEdges } from './diagram-geometry';

let nextId = 0;
const STEP_MS = 3600;

/**
 * Generic, data-driven animated diagram player.
 * Any `Diagram` definition renders here: nodes, directional edges and labelled steps that highlight
 * the active parts of the system. Supports play/pause, previous/next, replay, step jumping,
 * keyboard control (← → and Space/K) and per-node tooltips.
 */
@Component({
  selector: 'app-diagram-player',
  templateUrl: './diagram-player.html',
  styleUrl: './diagram-player.scss',
})
export class DiagramPlayer {
  readonly diagram = input.required<Diagram>();
  /** Compact mode hides the full step list (used in previews). */
  readonly compact = input(false);
  /** Heading level of the player title, so it fits the outline of the host page. */
  readonly headingLevel = input<2 | 3>(3);

  protected readonly uid = `dg${++nextId}`;
  protected readonly step = linkedSignal({ source: this.diagram, computation: () => 0 });
  protected readonly playing = linkedSignal({ source: this.diagram, computation: () => false });
  protected readonly focusedNode = signal<string | null>(null);

  protected readonly edges = computed(() => layoutEdges(this.diagram()));
  protected readonly current = computed(() => this.diagram().steps[this.step()]);
  protected readonly activeNodes = computed(() => new Set(this.current()?.nodes ?? []));
  protected readonly activeEdges = computed(() => new Set(this.current()?.edges ?? []));
  protected readonly isLast = computed(() => this.step() >= this.diagram().steps.length - 1);
  protected readonly tooltipNode = computed<DiagramNode | undefined>(() => {
    const id = this.focusedNode();
    return id ? this.diagram().nodes.find((n) => n.id === id) : undefined;
  });
  protected readonly progress = computed(() => ((this.step() + 1) / this.diagram().steps.length) * 100);

  constructor() {
    // Auto-advance while playing; the cleanup cancels the pending timer on pause, step change or destroy.
    effect((onCleanup) => {
      if (!this.playing()) {
        return;
      }
      const atEnd = this.isLast();
      const timer = setTimeout(() => {
        if (atEnd) {
          this.playing.set(false);
        } else {
          this.step.update((s) => s + 1);
        }
      }, STEP_MS);
      onCleanup(() => clearTimeout(timer));
    });
  }

  protected next(): void {
    if (!this.isLast()) {
      this.step.update((s) => s + 1);
    }
  }

  protected prev(): void {
    if (this.step() > 0) {
      this.step.update((s) => s - 1);
    }
  }

  protected go(index: number): void {
    this.playing.set(false);
    this.step.set(index);
  }

  protected togglePlay(): void {
    if (!this.playing() && this.isLast()) {
      this.step.set(0);
    }
    this.playing.update((p) => !p);
  }

  protected replay(): void {
    this.step.set(0);
    this.playing.set(true);
  }

  protected onKey(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target?.closest('input, textarea')) {
      return;
    }
    switch (event.key) {
      case 'ArrowRight':
        event.preventDefault();
        this.playing.set(false);
        this.next();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.playing.set(false);
        this.prev();
        break;
      case 'k':
      case 'K':
        event.preventDefault();
        this.togglePlay();
        break;
      case ' ':
        if (target?.classList.contains('stage')) {
          event.preventDefault();
          this.togglePlay();
        }
        break;
    }
  }

  protected tooltipLeft(n: DiagramNode): number {
    return ((n.x + n.w / 2) / this.diagram().width) * 100;
  }

  protected tooltipTop(n: DiagramNode): number {
    return ((n.y + n.h) / this.diagram().height) * 100;
  }
}
