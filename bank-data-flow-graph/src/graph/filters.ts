import { GR } from "./constants";
import type { Filters, GraphEdge, GraphNode, IndexedDataset } from "../types";

export function nodePass(n: GraphNode, filter: Filters): boolean {
  if (n.side === "hub") {
    if (filter.mark === "china" && n.mark !== "china") return false;
    if (filter.mark === "onshore" && n.mark !== "onshore") return false;
  }
  if (n.side === "foreign") {
    if (filter.group !== "all" && n.group !== filter.group) return false;
    if (filter.flow === "in" && n.role === "down") return false;
    if (filter.flow === "out" && n.role === "up") return false;
    if (filter.flow === "dual" && n.role !== "dual") return false;
  }
  if (filter.vol === "high" && n.vol < 3) return false;
  if (filter.vol === "mid" && n.vol < 2) return false;
  if (filter.type !== "all" && n.type !== filter.type) return false;
  return true;
}

export function edgePass(e: GraphEdge, data: IndexedDataset, filter: Filters): boolean {
  if (filter.flow === "in" && e.dir !== "in") return false;
  if (filter.flow === "out" && e.dir !== "out") return false;
  const u = data.nodeById[e.u];
  const d = data.nodeById[e.d];
  if (!u || !d) return false;
  const fr = u.side === "foreign" ? u : d;
  const h = u.side === "hub" ? u : d;
  if (filter.group !== "all" && fr.group !== filter.group) return false;
  if (filter.mark === "china" && h.mark !== "china") return false;
  if (filter.mark === "onshore" && h.mark !== "onshore") return false;
  if (filter.vol === "high" && Math.max(u.vol, d.vol) < 3) return false;
  if (filter.vol === "mid" && Math.max(u.vol, d.vol) < 2) return false;
  if (filter.type !== "all" && h.type !== filter.type && fr.type !== filter.type) return false;
  return true;
}

export function groupPass(id: string, filter: Filters): boolean {
  if (filter.group !== "all" && id !== filter.group) return false;
  const g = GR[id];
  if (!g) return false;
  if (filter.flow === "in" && g.pol === "down") return false;
  if (filter.flow === "out" && g.pol === "up") return false;
  if (filter.flow === "dual" && g.pol !== "dual") return false;
  return true;
}
