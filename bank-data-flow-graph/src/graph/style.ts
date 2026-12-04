import { COLOR, MARK } from "./constants";
import type { GraphNode } from "../types";

export function nodeFill(n: GraphNode): string {
  if (n.side === "hub") return n.mark === "china" ? MARK.china.fill : MARK.onshore.fill;
  if (n.role === "up") return COLOR.up;
  if (n.role === "down") return COLOR.down;
  return COLOR.dual;
}

export function nodeStroke(n: GraphNode): { color: string; width: number } {
  if (n.side === "hub") {
    return n.mark === "china"
      ? { color: MARK.china.stroke, width: 1.2 }
      : { color: "rgba(158,182,201,0.8)", width: 0.7 };
  }
  if (n.role === "dual") return { color: "#e0b43a", width: 1.2 };
  return { color: "rgba(255,255,255,0.2)", width: 0.6 };
}

export function roleLabel(n: GraphNode): string {
  if (n.side === "hub") return `中枢整组 · 标记 ${n.mark}（示例标记）`;
  if (n.role === "up") return "上游（入境）";
  if (n.role === "down") return "下游（出境）";
  return "双向（同一节点，不拆点）";
}

export function formatDensityCounts(nodes: number, edges: number): string {
  return `本视图实际绘制：${nodes} 个节点，${edges} 条边`;
}

export function formatOptCounts(
  c: { kind: string; nodes: number; groups: number; corridors: number; hubs: number; edges: number },
  totalEdges: number,
  totalNodes: number,
): string {
  if (c.kind === "overview") {
    return `本视图实际绘制：中枢 ${c.nodes} 个项目节点，${c.groups} 个外侧组，${c.corridors} 条聚合走廊，${c.hubs} 个露头标签（未把 ${totalEdges} 条边同等铺开）`;
  }
  return `本视图实际绘制：${c.nodes} 个项目节点，${c.edges} 条边（成员来自同一份 ${totalNodes} 节点示例数据）`;
}
