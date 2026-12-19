import { Diagram, DiagramEdge, DiagramNode } from '../../core/models/curriculum.models';

export interface EdgePath {
  edge: DiagramEdge;
  d: string;
  labelX: number;
  labelY: number;
}

interface Point {
  x: number;
  y: number;
}

const GAP = 6;

function center(n: DiagramNode): Point {
  return { x: n.x + n.w / 2, y: n.y + n.h / 2 };
}

/** Point on the border of `n` along the ray from its centre towards `toward`. */
function borderPoint(n: DiagramNode, toward: Point): Point {
  const c = center(n);
  const dx = toward.x - c.x;
  const dy = toward.y - c.y;
  if (dx === 0 && dy === 0) {
    return c;
  }
  const tx = dx === 0 ? Infinity : (n.w / 2 + GAP) / Math.abs(dx);
  const ty = dy === 0 ? Infinity : (n.h / 2 + GAP) / Math.abs(dy);
  const t = Math.min(tx, ty);
  return { x: c.x + dx * t, y: c.y + dy * t };
}

/** Computes SVG paths for every edge, clipped to node borders; `bend` produces a quadratic curve. */
export function layoutEdges(diagram: Diagram): EdgePath[] {
  const nodes = new Map(diagram.nodes.map((n) => [n.id, n]));
  const paths: EdgePath[] = [];
  for (const edge of diagram.edges) {
    const from = nodes.get(edge.from);
    const to = nodes.get(edge.to);
    if (!from || !to) {
      continue;
    }
    const c1 = center(from);
    const c2 = center(to);
    const bend = edge.bend ?? 0;
    if (!bend) {
      const s = borderPoint(from, c2);
      const e = borderPoint(to, c1);
      paths.push({ edge, d: `M${r(s.x)},${r(s.y)} L${r(e.x)},${r(e.y)}`, labelX: (s.x + e.x) / 2, labelY: (s.y + e.y) / 2 - 8 });
      continue;
    }
    const mx = (c1.x + c2.x) / 2;
    const my = (c1.y + c2.y) / 2;
    const len = Math.hypot(c2.x - c1.x, c2.y - c1.y) || 1;
    // Normal to the left of the direction of travel.
    const nx = (c2.y - c1.y) / len;
    const ny = -(c2.x - c1.x) / len;
    const ctrl = { x: mx + nx * bend * 2, y: my + ny * bend * 2 };
    const s = borderPoint(from, ctrl);
    const e = borderPoint(to, ctrl);
    const lx = 0.25 * s.x + 0.5 * ctrl.x + 0.25 * e.x;
    const ly = 0.25 * s.y + 0.5 * ctrl.y + 0.25 * e.y;
    paths.push({ edge, d: `M${r(s.x)},${r(s.y)} Q${r(ctrl.x)},${r(ctrl.y)} ${r(e.x)},${r(e.y)}`, labelX: lx, labelY: ly - 6 });
  }
  return paths;
}

function r(v: number): number {
  return Math.round(v * 10) / 10;
}
