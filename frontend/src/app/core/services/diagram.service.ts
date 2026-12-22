import { Service } from '@angular/core';
import { Diagram } from '../models/curriculum.models';

/** Diagram definitions are stored separately from lessons and loaded as one lazy chunk. */
@Service()
export class DiagramService {
  private all?: Promise<Diagram[]>;

  loadAll(): Promise<Diagram[]> {
    this.all ??= import('../../content/diagrams').then((m) => m.DIAGRAMS);
    return this.all;
  }

  async load(id: string): Promise<Diagram | undefined> {
    return (await this.loadAll()).find((d) => d.id === id);
  }

  async loadMany(ids: readonly string[]): Promise<Diagram[]> {
    const all = await this.loadAll();
    return ids.map((id) => all.find((d) => d.id === id)).filter((d): d is Diagram => !!d);
  }
}
