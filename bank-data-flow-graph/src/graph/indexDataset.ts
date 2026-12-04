import type { FlowDatasetFile, GraphNode, IndexedDataset } from "../types";

function topBy(arr: GraphNode[], n: number): GraphNode[] {
  return arr.slice().sort((a, b) => b.vol - a.vol).slice(0, n);
}

export function indexDataset(file: FlowDatasetFile): IndexedDataset {
  const nodeById: Record<string, GraphNode> = {};
  for (const n of file.nodes) nodeById[n.id] = n;
  const degree: Record<string, number> = {};
  for (const e of file.edges) {
    degree[e.u] = (degree[e.u] || 0) + 1;
    degree[e.d] = (degree[e.d] || 0) + 1;
  }
  const hub = file.nodes.filter((n) => n.side === "hub");
  const peekHubs = topBy(hub.filter((n) => n.mark === "china"), 3).concat(
    topBy(hub.filter((n) => n.mark === "onshore"), 3),
  );
  return { ...file, nodeById, degree, peekHubs };
}
