import { Level, Module, Topic } from '../../core/models/curriculum.models';

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/\+\+/g, 'pp')
    .replace(/#/g, 'sharp')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Create a topic. Subtopics are given as a single `|`-separated string to keep syllabus files readable.
 * The topic id is the slug of its title (or an explicit id) and must be unique within a domain.
 */
export function t(title: string, subtopics = '', options: { id?: string; level?: Level } = {}): Topic {
  return {
    id: options.id ?? slugify(title),
    title,
    subtopics: subtopics ? subtopics.split('|').map((s) => s.trim()) : [],
    level: options.level,
  };
}

interface ModuleOptions {
  level: Level;
  hours: number;
  pre?: string[];
  out: string[];
  src?: string[];
}

export function m(number: number, title: string, options: ModuleOptions, topics: Topic[]): Module {
  return {
    id: `m${number}-${slugify(title)}`,
    number,
    title,
    level: options.level,
    hours: options.hours,
    prerequisites: options.pre ?? [],
    outcomes: options.out,
    sources: options.src,
    topics,
  };
}
