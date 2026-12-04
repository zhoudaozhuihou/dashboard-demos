import { COUNTERPART_TOP, EDGE_BUDGET, GR, NEIGHBORHOOD_TOP } from "./constants";
import { edgePass } from "./filters";
import { pathEdges } from "./neighbors";
import type { Filters, GraphEdge, GraphNode, IndexedDataset, SceneKind } from "../types";

export interface DrillScene {
  scene: SceneKind;
  title: string;
  primary: GraphNode[];
  secondary: GraphNode[];
  edges: GraphEdge[];
}

export function buildHubDrill(data: IndexedDataset, filter: Filters): DrillScene {
  const shownHub = data.nodes.filter((n) => n.side === "hub");
  const mid = new Set(shownHub.map((n) => n.id));
  const linked: GraphNode[] = [];
  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  for (const e of data.edges) {
    if (!(mid.has(e.u) || mid.has(e.d))) continue;
    if (!edgePass(e, data, filter)) continue;
    const other = mid.has(e.u) ? e.d : e.u;
    const on = data.nodeById[other];
    if (on && on.side === "foreign" && !seen.has(other)) {
      seen.add(other);
      linked.push(on);
    }
    edges.push(e);
  }
  linked.sort((a, b) => (data.degree[b.id] || 0) - (data.degree[a.id] || 0));
  const shownFr = linked.slice(0, COUNTERPART_TOP);
  const shownIds = new Set(shownHub.map((n) => n.id).concat(shownFr.map((n) => n.id)));
  const shownEdges = edges.filter((e) => shownIds.has(e.u) && shownIds.has(e.d)).slice(0, EDGE_BUDGET);
  const folded = linked.length - shownFr.length;
  const ch = shownHub.filter((n) => n.mark === "china").length;
  const on = shownHub.filter((n) => n.mark === "onshore").length;
  const title =
    `中枢区域 · 展开全部 ${shownHub.length} 个项目（china ${ch} / onshore ${on}）` +
    (folded > 0
      ? `，外侧对端显示前 ${shownFr.length} / ${linked.length}（其余折入 8 个外侧组，未另造样本）`
      : `，及全部 ${linked.length} 个外侧对端`);
  return { scene: "hub", title, primary: shownHub, secondary: shownFr, edges: shownEdges };
}

export function buildGroupDrill(data: IndexedDataset, filter: Filters, id: string): DrillScene {
  const members = data.nodes.filter((n) => n.side === "foreign" && n.group === id);
  const mid = new Set(members.map((n) => n.id));
  const linked: GraphNode[] = [];
  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  for (const e of data.edges) {
    if (!(mid.has(e.u) || mid.has(e.d))) continue;
    if (!edgePass(e, data, filter)) continue;
    const other = mid.has(e.u) ? e.d : e.u;
    const on = data.nodeById[other];
    if (on && on.side === "hub" && !seen.has(other)) {
      seen.add(other);
      linked.push(on);
    }
    edges.push(e);
  }
  linked.sort((a, b) => (data.degree[b.id] || 0) - (data.degree[a.id] || 0));
  const shownHub = linked.slice(0, COUNTERPART_TOP);
  const shownIds = new Set(members.map((n) => n.id).concat(shownHub.map((n) => n.id)));
  const shownEdges = edges.filter((e) => shownIds.has(e.u) && shownIds.has(e.d)).slice(0, EDGE_BUDGET);
  const folded = linked.length - shownHub.length;
  const g = GR[id];
  const title =
    `${g.name} · 展开全部 ${members.length} 个外侧项目（各点只出现一次）` +
    (folded > 0
      ? `，中枢对端显示前 ${shownHub.length} / ${linked.length}`
      : `，及全部 ${linked.length} 个中枢对端`);
  return { scene: "group", title, primary: members, secondary: shownHub, edges: shownEdges };
}

export function buildNeighborhood(data: IndexedDataset, filter: Filters, id: string): DrillScene {
  const n = data.nodeById[id];
  const seen: Record<string, { id: string; edges: GraphEdge[] }> = {};
  for (const e of data.edges) {
    if (!edgePass(e, data, filter)) continue;
    if (e.d === id) {
      if (!seen[e.u]) seen[e.u] = { id: e.u, edges: [] };
      seen[e.u].edges.push(e);
    }
    if (e.u === id) {
      if (!seen[e.d]) seen[e.d] = { id: e.d, edges: [] };
      seen[e.d].edges.push(e);
    }
  }
  const others = Object.values(seen).sort((a, b) => b.edges.length - a.edges.length);
  const shown = others.slice(0, NEIGHBORHOOD_TOP);
  const folded = others.length - shown.length;
  const nodes = shown.map((s) => data.nodeById[s.id]).filter(Boolean);
  const edges: GraphEdge[] = [];
  for (const s of shown) edges.push(...s.edges);
  const tag =
    n.side === "hub"
      ? `${n.mark} 标记`
      : `${GR[n.group || ""].name} · ${n.role === "dual" ? "双向（同一节点）" : n.role === "up" ? "上游" : "下游"}`;
  const title =
    `${n.name} 的邻域 · ${tag} · ${others.length} 个独特对端（双向只计一次）` +
    (folded > 0 ? `，显示前 ${NEIGHBORHOOD_TOP}，其余 ${folded} 折起` : "");
  return { scene: "neighborhood", title, primary: [n], secondary: nodes, edges };
}

export function buildPathScene(data: IndexedDataset, ids: string[]): DrillScene {
  const nodes = ids.map((id) => data.nodeById[id]).filter(Boolean);
  const edges = pathEdges(data, ids);
  const title = "通路 · " + nodes.map((n) => n.name + (n.mark ? `（${n.mark}）` : "")).join(" → ");
  return { scene: "path", title, primary: nodes, secondary: [], edges };
}

export function relatedCorridorsKey(
  data: IndexedDataset,
  selectedId: string | null,
  focusGroup: string | null,
  scene: SceneKind,
): ((group: string, dir: string) => boolean) {
  return (group, dir) => {
    if (selectedId) {
      const n = data.nodeById[selectedId];
      if (!n) return false;
      if (n.side === "foreign") return group === n.group;
      const rel: Record<string, boolean> = {};
      for (const e of data.edges) {
        if (e.u !== selectedId && e.d !== selectedId) continue;
        const u = data.nodeById[e.u];
        const d = data.nodeById[e.d];
        const fr = u.side === "foreign" ? u : d;
        rel[`${fr.group}|${e.dir}`] = true;
      }
      return !!rel[`${group}|${dir}`];
    }
    if (focusGroup && scene === "overview") return group === focusGroup;
    return true;
  };
}
