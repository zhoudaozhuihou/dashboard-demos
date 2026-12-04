import type { GraphEdge, IndexedDataset, NeighborItem } from "../types";

export function neighborUnique(data: IndexedDataset, id: string): NeighborItem[] {
  const map: Record<string, NeighborItem> = {};
  for (const e of data.edges) {
    if (e.d === id) {
      const node = data.nodeById[e.u];
      if (!node) continue;
      if (!map[e.u]) map[e.u] = { node, inn: false, out: false, edges: [] };
      map[e.u].inn = true;
      map[e.u].edges.push(e);
    }
    if (e.u === id) {
      const node = data.nodeById[e.d];
      if (!node) continue;
      if (!map[e.d]) map[e.d] = { node, inn: false, out: false, edges: [] };
      map[e.d].out = true;
      map[e.d].edges.push(e);
    }
  }
  return Object.values(map);
}

export function shortestPath(data: IndexedDataset, a: string, b: string): string[] | null {
  if (!a || !b || a === b) return null;
  const adj: Record<string, string[]> = {};
  for (const e of data.edges) {
    (adj[e.u] || (adj[e.u] = [])).push(e.d);
    (adj[e.d] || (adj[e.d] = [])).push(e.u);
  }
  const q = [a];
  const prev: Record<string, string> = {};
  const seen: Record<string, boolean> = { [a]: true };
  while (q.length) {
    const cur = q.shift() as string;
    if (cur === b) break;
    const nxt = adj[cur] || [];
    for (const id of nxt) {
      if (seen[id]) continue;
      seen[id] = true;
      prev[id] = cur;
      q.push(id);
    }
  }
  if (!seen[b]) return null;
  const path = [b];
  while (path[0] !== a) path.unshift(prev[path[0]]);
  return path;
}

export function pathEdges(data: IndexedDataset, ids: string[]): GraphEdge[] {
  const edges: GraphEdge[] = [];
  for (let i = 0; i < ids.length - 1; i++) {
    const a = ids[i];
    const b = ids[i + 1];
    for (const e of data.edges) {
      if ((e.u === a && e.d === b) || (e.u === b && e.d === a)) edges.push(e);
    }
  }
  return edges;
}
