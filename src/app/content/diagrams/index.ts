import { Diagram } from '../../core/models/curriculum.models';
import {
  EXPRESS_MIDDLEWARE,
  FULLSTACK_ARCHITECTURE,
  JAVA_HASHMAP,
  JVM_ARCHITECTURE,
  JWT_AUTH,
  NODE_EVENT_LOOP,
  REST_LIFECYCLE,
} from './backend.diagrams';
import { ANGULAR_DI, ANGULAR_SIGNALS, CSS_BOX_MODEL, HTML_DOM_TREE, JS_EVENT_LOOP } from './frontend.diagrams';

/** All diagrams, in curriculum order. Loaded lazily as one chunk by DiagramService. */
export const DIAGRAMS: Diagram[] = [
  HTML_DOM_TREE,
  CSS_BOX_MODEL,
  JS_EVENT_LOOP,
  ANGULAR_SIGNALS,
  ANGULAR_DI,
  JVM_ARCHITECTURE,
  JAVA_HASHMAP,
  NODE_EVENT_LOOP,
  EXPRESS_MIDDLEWARE,
  REST_LIFECYCLE,
  JWT_AUTH,
  FULLSTACK_ARCHITECTURE,
];
