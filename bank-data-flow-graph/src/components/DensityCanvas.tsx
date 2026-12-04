import { useEffect, useRef } from "react";
import { COLOR, HUB, MARK, WORLD_H, WORLD_W } from "../graph/constants";
import { edgePass, nodePass } from "../graph/filters";
import { distToSeg, drawArrowhead } from "../graph/geometry";
import { nodeFill } from "../graph/style";
import type {
  DrawCounts,
  Filters,
  GraphEdge,
  GraphNode,
  HoverPayload,
  IndexedDataset,
  ScreenPoint,
} from "../types";

export interface DensityHandle {
  screenOfNode: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  screenOfEdge: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  zoomTo: (x: number, y: number, k?: number) => void;
  fit: () => void;
  paint: () => DrawCounts;
}

interface Props {
  data: IndexedDataset;
  filters: Filters;
  selectedId: string | null;
  selectedEdgeId: string | null;
  onCounts: (c: DrawCounts) => void;
  onHover: (payload: HoverPayload | null, point: ScreenPoint | null) => void;
  onSelect: (nodeId: string | null, edge: GraphEdge | null) => void;
  onReady: (handle: DensityHandle) => void;
}

export default function DensityCanvas(props: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const handleRef = useRef<DensityHandle | null>(null);

  useEffect(() => {
    const canvasEl = canvasRef.current;
    if (!canvasEl) return;
    const maybeCtx = canvasEl.getContext("2d", { alpha: false });
    if (!maybeCtx) return;
    const canvas: HTMLCanvasElement = canvasEl;
    const ctx: CanvasRenderingContext2D = maybeCtx;

    const cam = { x: 0, y: 0, k: 1 };
    let dpr = 1;
    let hoverNode: string | null = null;
    let hoverEdge: string | null = null;
    let dragging = false;
    let lastPx = 0;
    let lastPy = 0;
    let moved = false;
    let lastCounts: DrawCounts = { kind: "density", nodes: 0, edges: 0, groups: 0, corridors: 0, hubs: 0 };
    let disposed = false;

    function cssSize() {
      const r = canvas.getBoundingClientRect();
      return { w: Math.max(1, r.width), h: Math.max(1, r.height) };
    }
    function fit() {
      const { w, h } = cssSize();
      const pad = 18;
      cam.k = Math.min((w - pad * 2) / WORLD_W, (h - pad * 2) / WORLD_H);
      cam.x = (w - WORLD_W * cam.k) / 2;
      cam.y = (h - WORLD_H * cam.k) / 2;
    }
    function toScreen(x: number, y: number) {
      return { x: x * cam.k + cam.x, y: y * cam.k + cam.y };
    }
    function nodeRadius(n: GraphNode) {
      return (1.55 + n.vol * 0.95) * Math.max(0.75, Math.min(1.6, cam.k));
    }
    function clientOf(sx: number, sy: number) {
      const r = canvas.getBoundingClientRect();
      return { x: sx, y: sy, cx: r.left + sx, cy: r.top + sy };
    }

    function paint(): DrawCounts {
      const p = propsRef.current;
      const data = p.data;
      const { w, h } = cssSize();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = COLOR.bg;
      ctx.fillRect(0, 0, w, h);
      const origin = toScreen(0, 0);
      const corner = toScreen(WORLD_W, WORLD_H);
      ctx.fillStyle = COLOR.stage;
      ctx.fillRect(origin.x, origin.y, corner.x - origin.x, corner.y - origin.y);

      const stage = toScreen(HUB.x, HUB.y);
      ctx.beginPath();
      ctx.strokeStyle = "rgba(200, 210, 220, 0.22)";
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 5]);
      ctx.ellipse(stage.x, stage.y, HUB.rx * cam.k, HUB.ry * cam.k, (HUB.rot * Math.PI) / 180, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "11px Noto Sans CJK SC, Noto Sans SC, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(210,218,226,0.7)";
      const cap = toScreen(HUB.x, HUB.y - HUB.ry - 14);
      ctx.fillText("中枢区域 · 300 个项目整组摆放（china 74 / onshore 226，示例标记）", cap.x, cap.y);
      ctx.textAlign = "left";
      ctx.fillStyle = "rgba(93,173,176,0.75)";
      ctx.fillText("上游 · 入境（外侧 → 中枢）", toScreen(18, 28).x, toScreen(18, 28).y);
      ctx.fillStyle = "rgba(154,152,200,0.8)";
      ctx.fillText("下游 · 出境（中枢 → 外侧）", toScreen(18, 658).x, toScreen(18, 658).y);
      ctx.fillStyle = "rgba(201,176,122,0.75)";
      ctx.fillText("双向翼", toScreen(18, 300).x, toScreen(18, 300).y);

      const selectedId = p.selectedId;
      const selectedEdgeId = p.selectedEdgeId;
      const focused = !!(selectedId || selectedEdgeId);
      const nodeVisible = (n: GraphNode) => nodePass(n, p.filters);
      const edgeVisible = (e: GraphEdge, u: GraphNode, d: GraphNode) =>
        !!(u && d && edgePass(e, data, p.filters) && nodePass(u, p.filters) && nodePass(d, p.filters));
      const isRelated = (e: GraphEdge) => {
        if (selectedEdgeId) return e.id === selectedEdgeId;
        if (selectedId) return e.u === selectedId || e.d === selectedId;
        return false;
      };

      let edgesDrawn = 0;
      const lw = Math.max(0.35, 0.55 * cam.k);
      ctx.lineCap = "butt";
      ctx.lineJoin = "bevel";

      const strokeDir = (dir: "in" | "out", color: string, alpha: number, onlyRelated: boolean, skipRelated: boolean) => {
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = lw;
        for (let i = 0; i < data.edges.length; i++) {
          const e = data.edges[i];
          if (e.dir !== dir) continue;
          const rel = isRelated(e);
          if (onlyRelated && !rel) continue;
          if (skipRelated && rel) continue;
          const u = data.nodeById[e.u];
          const d = data.nodeById[e.d];
          if (!u || !d || !edgeVisible(e, u, d)) continue;
          const a = toScreen(u.x, u.y);
          const b = toScreen(d.x, d.y);
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          edgesDrawn++;
        }
        ctx.stroke();
        ctx.globalAlpha = 1;
      };

      if (focused) {
        strokeDir("in", COLOR.in, 0.04, false, true);
        strokeDir("out", COLOR.out, 0.04, false, true);
        ctx.lineWidth = Math.max(1.2, 1.6 * cam.k);
        const related: GraphEdge[] = [];
        for (let i = 0; i < data.edges.length; i++) {
          const e = data.edges[i];
          if (!isRelated(e)) continue;
          const u = data.nodeById[e.u];
          const d = data.nodeById[e.d];
          if (!u || !d || !edgeVisible(e, u, d)) continue;
          related.push(e);
          const a = toScreen(u.x, u.y);
          const b = toScreen(d.x, d.y);
          const color = e.dir === "in" ? COLOR.in : COLOR.out;
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
          drawArrowhead(ctx, a.x, a.y, b.x, b.y, color, Math.max(0.8, cam.k));
          edgesDrawn++;
        }
        ctx.globalAlpha = 1;
        related.sort((a, b) => b.w - a.w);
        const labelN = Math.min(8, related.length);
        ctx.font = "10px Noto Sans CJK SC, Noto Sans SC, sans-serif";
        ctx.textAlign = "center";
        for (let i = 0; i < labelN; i++) {
          const e = related[i];
          const u = data.nodeById[e.u];
          const d = data.nodeById[e.d];
          const a = toScreen(u.x, u.y);
          const b = toScreen(d.x, d.y);
          const mx = a.x * 0.45 + b.x * 0.55;
          const my = a.y * 0.45 + b.y * 0.55;
          const label = `${e.meta.dataClass} · ${e.meta.freq} · 档${e.meta.volume}`;
          const tw = ctx.measureText(label).width;
          ctx.fillStyle = "rgba(12,17,23,0.82)";
          ctx.fillRect(mx - tw / 2 - 4, my - 11, tw + 8, 16);
          ctx.fillStyle = e.dir === "in" ? COLOR.inHi : COLOR.outHi;
          ctx.fillText(label, mx, my + 1);
        }
      } else {
        strokeDir("in", COLOR.in, 0.13, false, false);
        strokeDir("out", COLOR.out, 0.13, false, false);
      }

      let nodesDrawn = 0;
      const groups: Record<string, GraphNode[]> = {};
      for (let i = 0; i < data.nodes.length; i++) {
        const n = data.nodes[i];
        if (!nodeVisible(n)) continue;
        const col = nodeFill(n);
        (groups[col] || (groups[col] = [])).push(n);
      }
      Object.keys(groups).forEach((col) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        const arr = groups[col];
        for (let i = 0; i < arr.length; i++) {
          const n = arr[i];
          const pt = toScreen(n.x, n.y);
          const r = nodeRadius(n);
          ctx.moveTo(pt.x + r, pt.y);
          ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
          nodesDrawn++;
        }
        ctx.fill();
      });

      ctx.strokeStyle = MARK.china.stroke;
      ctx.lineWidth = Math.max(0.8, 1.1 * cam.k);
      ctx.beginPath();
      for (let i = 0; i < data.nodes.length; i++) {
        const n = data.nodes[i];
        if (n.side !== "hub" || n.mark !== "china" || !nodeVisible(n)) continue;
        const pt = toScreen(n.x, n.y);
        ctx.moveTo(pt.x + nodeRadius(n) + 1.2, pt.y);
        ctx.arc(pt.x, pt.y, nodeRadius(n) + 1.2, 0, Math.PI * 2);
      }
      ctx.stroke();

      const ring = (id: string | null, color: string, width: number) => {
        if (!id) return;
        const n = data.nodeById[id];
        if (!n || !nodeVisible(n)) return;
        const pt = toScreen(n.x, n.y);
        ctx.beginPath();
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.arc(pt.x, pt.y, nodeRadius(n) + 3.5, 0, Math.PI * 2);
        ctx.stroke();
      };
      ring(hoverNode, COLOR.hover, 1.6);
      ring(selectedId, COLOR.selected, 2.2);

      if (hoverEdge) {
        const e = data.edges.find((x) => x.id === hoverEdge);
        if (e) {
          const u = data.nodeById[e.u];
          const d = data.nodeById[e.d];
          if (u && d) {
            const a = toScreen(u.x, u.y);
            const b = toScreen(d.x, d.y);
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = Math.max(1.6, 2 * cam.k);
            ctx.globalAlpha = 0.85;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
            ctx.globalAlpha = 1;
            drawArrowhead(ctx, a.x, a.y, b.x, b.y, e.dir === "in" ? COLOR.in : COLOR.out, Math.max(0.9, cam.k));
          }
        }
      }

      lastCounts = { kind: "density", nodes: nodesDrawn, edges: edgesDrawn, groups: 0, corridors: 0, hubs: 0 };
      propsRef.current.onCounts(lastCounts);
      return lastCounts;
    }

    function hitNode(sx: number, sy: number): GraphNode | null {
      const data = propsRef.current.data;
      let best: GraphNode | null = null;
      let bestD = 10;
      for (let i = 0; i < data.nodes.length; i++) {
        const n = data.nodes[i];
        if (!nodePass(n, propsRef.current.filters)) continue;
        const pt = toScreen(n.x, n.y);
        const d = Math.hypot(pt.x - sx, pt.y - sy);
        if (d <= nodeRadius(n) + 4 && d < bestD) {
          best = n;
          bestD = d;
        }
      }
      return best;
    }
    function hitEdge(sx: number, sy: number): GraphEdge | null {
      const p = propsRef.current;
      const data = p.data;
      const focused = !!(p.selectedId || p.selectedEdgeId);
      let best: GraphEdge | null = null;
      let bestD = 5;
      for (let i = 0; i < data.edges.length; i++) {
        const e = data.edges[i];
        const u = data.nodeById[e.u];
        const d = data.nodeById[e.d];
        if (!u || !d || !edgePass(e, data, p.filters)) continue;
        const a = toScreen(u.x, u.y);
        const b = toScreen(d.x, d.y);
        const hit = distToSeg(sx, sy, a.x, a.y, b.x, b.y);
        const related = p.selectedEdgeId ? e.id === p.selectedEdgeId : p.selectedId ? e.u === p.selectedId || e.d === p.selectedId : false;
        const thresh = focused && related ? 8 : 4;
        if (hit.d <= thresh && hit.d < bestD) {
          best = e;
          bestD = hit.d;
        }
      }
      return best;
    }
    function localXY(ev: PointerEvent | WheelEvent): ScreenPoint {
      const r = canvas.getBoundingClientRect();
      return { x: ev.clientX - r.left, y: ev.clientY - r.top, cx: ev.clientX, cy: ev.clientY };
    }

    function screenOfNode(id: string) {
      const n = propsRef.current.data.nodeById[id];
      if (!n) return null;
      const p = toScreen(n.x, n.y);
      return clientOf(p.x, p.y);
    }
    function screenOfEdge(id: string) {
      const e = propsRef.current.data.edges.find((x) => x.id === id);
      if (!e) return null;
      const u = propsRef.current.data.nodeById[e.u];
      const d = propsRef.current.data.nodeById[e.d];
      if (!u || !d) return null;
      const a = toScreen(u.x, u.y);
      const b = toScreen(d.x, d.y);
      return clientOf((a.x + b.x) / 2, (a.y + b.y) / 2);
    }
    function zoomTo(x: number, y: number, k?: number) {
      const { w, h } = cssSize();
      cam.k = k ?? Math.max(cam.k, 3.2);
      cam.x = w / 2 - x * cam.k;
      cam.y = h / 2 - y * cam.k;
      paint();
    }

    const handle: DensityHandle = {
      screenOfNode,
      screenOfEdge,
      zoomTo,
      fit: () => {
        fit();
        paint();
      },
      paint,
    };
    handleRef.current = handle;
    propsRef.current.onReady(handle);

    const onPointerDown = (ev: PointerEvent) => {
      const p = localXY(ev);
      dragging = true;
      moved = false;
      lastPx = p.x;
      lastPy = p.y;
      canvas.setPointerCapture(ev.pointerId);
    };
    const onPointerMove = (ev: PointerEvent) => {
      const p = localXY(ev);
      if (dragging) {
        if (Math.hypot(p.x - lastPx, p.y - lastPy) > 2) moved = true;
        cam.x += p.x - lastPx;
        cam.y += p.y - lastPy;
        lastPx = p.x;
        lastPy = p.y;
        paint();
        return;
      }
      const n = hitNode(p.x, p.y);
      const e = n ? null : hitEdge(p.x, p.y);
      const nid = n ? n.id : null;
      const eid = e ? e.id : null;
      if (nid !== hoverNode || eid !== hoverEdge) {
        hoverNode = nid;
        hoverEdge = eid;
        canvas.style.cursor = nid || eid ? "pointer" : "grab";
        paint();
        if (n) propsRef.current.onHover({ kind: "node", node: n }, p);
        else if (e) propsRef.current.onHover({ kind: "edge", edge: e }, p);
        else propsRef.current.onHover(null, null);
      } else if (n || e) {
        propsRef.current.onHover(n ? { kind: "node", node: n } : { kind: "edge", edge: e! }, p);
      }
    };
    const onPointerUp = (ev: PointerEvent) => {
      const p = localXY(ev);
      dragging = false;
      if (moved) return;
      const n = hitNode(p.x, p.y);
      const e = n ? null : hitEdge(p.x, p.y);
      if (n) propsRef.current.onSelect(n.id, null);
      else if (e) propsRef.current.onSelect(null, e);
      else propsRef.current.onSelect(null, null);
    };
    const onPointerLeave = () => {
      dragging = false;
      if (hoverNode || hoverEdge) {
        hoverNode = null;
        hoverEdge = null;
        paint();
        propsRef.current.onHover(null, null);
      }
    };
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const p = localXY(ev);
      const wx = (p.x - cam.x) / cam.k;
      const wy = (p.y - cam.y) / cam.k;
      const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
      cam.k = Math.max(0.35, Math.min(8, cam.k * factor));
      cam.x = p.x - wx * cam.k;
      cam.y = p.y - wy * cam.k;
      paint();
    };

    const resize = () => {
      if (disposed) return;
      const { w, h } = cssSize();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      fit();
      paint();
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerup", onPointerUp);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    return () => {
      disposed = true;
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerUp);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("wheel", onWheel);
    };
    // Initialize once; subsequent selection/filter updates are applied below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    handleRef.current?.paint();
  }, [props.data, props.filters, props.selectedId, props.selectedEdgeId]);

  return (
    <canvas
      ref={canvasRef}
      data-testid="density-canvas"
      className="block h-full w-full cursor-grab"
      aria-label="全量密度关系图画布"
    />
  );
}
