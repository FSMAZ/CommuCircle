/**
 * In-memory road graph for the Malir Cantt / Askari dataset (~3.8k edges).
 * Small enough to hold in RAM, so routing needs no pgRouting extension.
 * Edges are treated as two-way: the source data has no one-way or access
 * rules, so results are estimates, not turn-by-turn directions.
 */

export type GraphEdge = {
  id: string;
  source: number;
  target: number;
  lengthM: number;
  name: string;
  /** Name is a gali locator, not an official street name. */
  approximate?: boolean;
  roadClass: string;
};

export type RouteEdgeResult = {
  seq: number;
  road_segment_id: string;
  name: string;
  approximate: boolean;
  road_class: string;
  length_m: number;
};

type Adj = { to: number; edge: GraphEdge };

/** Binary min-heap keyed by distance. */
class MinHeap {
  private items: Array<[number, number]> = [];

  get size() {
    return this.items.length;
  }

  push(node: number, dist: number) {
    const a = this.items;
    a.push([dist, node]);
    let i = a.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (a[p]![0] <= a[i]![0]) break;
      [a[p], a[i]] = [a[i]!, a[p]!];
      i = p;
    }
  }

  pop(): [number, number] | undefined {
    const a = this.items;
    if (a.length === 0) return undefined;
    const top = a[0]!;
    const last = a.pop()!;
    if (a.length > 0) {
      a[0] = last;
      let i = 0;
      for (;;) {
        const l = i * 2 + 1;
        const r = l + 1;
        let m = i;
        if (l < a.length && a[l]![0] < a[m]![0]) m = l;
        if (r < a.length && a[r]![0] < a[m]![0]) m = r;
        if (m === i) break;
        [a[m], a[i]] = [a[i]!, a[m]!];
        i = m;
      }
    }
    return top;
  }
}

export class RoadGraph {
  private readonly adj = new Map<number, Adj[]>();
  readonly edgeCount: number;

  constructor(edges: GraphEdge[]) {
    for (const edge of edges) {
      if (!(edge.lengthM >= 0)) continue;
      this.link(edge.source, edge.target, edge);
      this.link(edge.target, edge.source, edge);
    }
    this.edgeCount = edges.length;
  }

  private link(from: number, to: number, edge: GraphEdge) {
    const list = this.adj.get(from);
    if (list) list.push({ to, edge });
    else this.adj.set(from, [{ to, edge }]);
  }

  hasNode(node: number) {
    return this.adj.has(node);
  }

  /** Shortest path by length. Returns null when the nodes are not connected. */
  shortestPath(from: number, to: number): { lengthM: number; edges: GraphEdge[] } | null {
    if (!this.adj.has(from) || !this.adj.has(to)) return null;
    if (from === to) return { lengthM: 0, edges: [] };

    const dist = new Map<number, number>([[from, 0]]);
    const prev = new Map<number, { node: number; edge: GraphEdge }>();
    const heap = new MinHeap();
    heap.push(from, 0);

    while (heap.size > 0) {
      const [d, node] = heap.pop()!;
      if (d > (dist.get(node) ?? Infinity)) continue;
      if (node === to) break;
      for (const { to: next, edge } of this.adj.get(node) ?? []) {
        const nd = d + edge.lengthM;
        if (nd < (dist.get(next) ?? Infinity)) {
          dist.set(next, nd);
          prev.set(next, { node, edge });
          heap.push(next, nd);
        }
      }
    }

    const total = dist.get(to);
    if (total === undefined) return null;
    const path: GraphEdge[] = [];
    let cur = to;
    while (cur !== from) {
      const step = prev.get(cur);
      if (!step) return null;
      path.push(step.edge);
      cur = step.node;
    }
    path.reverse();
    return { lengthM: total, edges: path };
  }
}

export function toRouteEdges(edges: GraphEdge[], displayName: (e: GraphEdge) => string): RouteEdgeResult[] {
  return edges.map((e, i) => ({
    seq: i + 1,
    road_segment_id: e.id,
    name: displayName(e),
    approximate: Boolean(e.approximate),
    road_class: e.roadClass,
    length_m: Math.round(e.lengthM * 10) / 10,
  }));
}
