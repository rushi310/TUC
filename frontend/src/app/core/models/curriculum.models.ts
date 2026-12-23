/**
 * Curriculum content model.
 *
 * Hierarchy: Domain → Module → Topic → Lesson (explanation, code, interview, exercises, quiz, diagram refs).
 * Learning paths reference domains by id, so shared foundations are never duplicated.
 * Diagrams live in their own registry and are referenced from lessons by id.
 */

export type Level = 'beginner' | 'intermediate' | 'advanced';

export type DomainGroup =
  | 'Frontend'
  | 'Java & Spring'
  | 'Node.js Backend'
  | 'Backend & APIs'
  | 'Data'
  | 'Career';

/** Lightweight, always-loaded description of a domain (sidebar, dashboard, search). */
export interface DomainMeta {
  id: string;
  title: string;
  shortTitle: string;
  group: DomainGroup;
  /** Two or three letter monogram shown in the domain badge. */
  mark: string;
  /** Accent hue (0–360) used for the domain badge. */
  hue: number;
  summary: string;
  /** Optional reference syllabus the domain was built from. */
  reference?: { label: string; url: string };
}

/** Full syllabus for one domain, loaded lazily. */
export interface DomainSyllabus {
  id: string;
  intro: string;
  audience: string;
  prerequisites: string[];
  outcomes: string[];
  modules: Module[];
}

export interface Module {
  id: string;
  number: number;
  title: string;
  level: Level;
  /** Estimated learning time in hours. */
  hours: number;
  prerequisites: string[];
  outcomes: string[];
  /** Traceability back to a reference syllabus, e.g. "TUC Java · Month 3, Week 2". */
  sources?: string[];
  topics: Topic[];
}

export interface Topic {
  id: string;
  title: string;
  subtopics: string[];
  level?: Level;
}

/** A syllabus topic enriched with navigation context. */
export interface TopicRef {
  domainId: string;
  moduleId: string;
  moduleNumber: number;
  moduleTitle: string;
  topic: Topic;
  level: Level;
  hasLesson: boolean;
}

export type CodeLanguage =
  | 'html'
  | 'css'
  | 'scss'
  | 'javascript'
  | 'typescript'
  | 'java'
  | 'json'
  | 'jsonc'
  | 'bash'
  | 'sql'
  | 'text'
  | 'yaml'
  | 'xml';

export interface CodeExample {
  title: string;
  level: Level;
  language: CodeLanguage;
  filename?: string;
  code: string;
  output?: string;
  /** Executed by `npm run check:examples`, which fails if stdout differs from `output`. */
  runnable?: boolean;
  /** Exit code a runnable Node example ends with on purpose, such as a test runner reporting a failure. Default 0. */
  exitCode?: number;
  /** Step-by-step execution explanation. */
  steps?: string[];
}

export interface LineNote {
  code: string;
  note: string;
}

export interface Mistake {
  mistake: string;
  fix: string;
}

export interface InterviewQuestion {
  level: Level | 'scenario' | 'production';
  question: string;
  answer: string;
}

export interface Assignment {
  title: string;
  task: string;
  expected: string;
  level: Level;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  answer: number;
  explanation: string;
}

/**
 * A full lesson. Follows the platform's fixed 12-part template.
 * Paragraph strings support `inline code` with backticks.
 */
export interface Lesson {
  domainId: string;
  topicId: string;
  title: string;
  level: Level;
  minutes: number;
  summary: string;
  definition: string[];
  why: string[];
  internals: string[];
  syntax: CodeExample[];
  examples: CodeExample[];
  lineByLine: LineNote[];
  realWorld: string[];
  mistakes: Mistake[];
  bestPractices: string[];
  interview: InterviewQuestion[];
  assignments: Assignment[];
  quiz: QuizQuestion[];
  diagrams: string[];
  related?: string[];
}

/** Generated listing data for a lesson, so list pages never download full lessons. */
export interface LessonSummary {
  topicId: string;
  title: string;
  level: Level;
  minutes: number;
  /** Number of interview questions in the lesson. */
  questions: number;
  summary: string;
}

export type LessonLoader = () => Promise<Lesson>;

export interface LearningPath {
  id: string;
  title: string;
  tagline: string;
  description: string;
  steps: { domainId: string; note: string }[];
}

/* ---------------------------------------------------------------- Diagrams */

export type DiagramNodeKind = 'box' | 'store' | 'actor' | 'queue' | 'group' | 'note';

export interface DiagramNode {
  id: string;
  label: string;
  sub?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: DiagramNodeKind;
  tooltip: string;
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  /** Bend amount in px, positive bends to the left of the direction of travel. */
  bend?: number;
}

export interface DiagramStep {
  title: string;
  text: string;
  nodes: string[];
  edges?: string[];
}

export interface Diagram {
  id: string;
  title: string;
  domainId: string;
  summary: string;
  width: number;
  height: number;
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  steps: DiagramStep[];
}
