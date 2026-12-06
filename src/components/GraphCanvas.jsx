import { useEffect, useLayoutEffect, useRef } from 'react';
import { SIZE, COLORS } from '../data/graphData';

const { W, H, CX, CY, CHINA_R, HEX_R } = SIZE;

function batchEdges(c, list, alpha) {
  const buckets = new Map();
  list.forEach((e) => {
    const k = `${e.color}|${e.dash}|${e.width}`;
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k).push(e);
  });
  buckets.forEach((arr, k) => {
    const [color, dash, width] = k.split('|');
    c.beginPath();
    arr.forEach((e) => {
      const s = e._s, t = e._t;
      if (s && t) { c.moveTo(s.x, s.y); c.lineTo(t.x, t.y); }
    });
    c.globalAlpha = alpha;
    c.strokeStyle = color;
    c.lineWidth = parseFloat(width);
    c.setLineDash(dash === 'dashed' ? [7, 5] : dash === 'dotted' ? [2, 4] : []);
    c.stroke();
  });
  c.globalAlpha = 1;
  c.setLineDash([]);
}

function dot(c, n, r, focus) {
  c.beginPath();
  c.arc(n.x, n.y, r, 0, Math.PI * 2);
  c.fillStyle = n.color;
  c.fill();
  c.lineWidth = focus ? 3 : 1.6;
  c.strokeStyle = focus ? '#fff' : 'rgba(10,16,28,.9)';
  c.stroke();
}

function guideShapes(c, list) {
  c.save();
  c.setLineDash([5, 6]); c.lineWidth = 1.3;
  c.strokeStyle = 'rgba(52,211,153,.42)';
  c.beginPath(); c.arc(CX, CY, CHINA_R, 0, Math.PI * 2); c.stroke();
  c.setLineDash([]); c.lineWidth = 1;
  c.strokeStyle = 'rgba(124,156,255,.26)';
  c.fillStyle = 'rgba(124,156,255,.035)';
  (list || []).forEach((n) => {
    if (!n.hex) return;
    const hr = n.hr || HEX_R;
    c.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = Math.PI / 2 + k * Math.PI / 3;
      const x = n.x + Math.cos(a) * hr, y = n.y + Math.sin(a) * hr;
      k ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.closePath(); c.fill(); c.stroke();
  });
  c.restore();
}

function groupLabels(c, groups) {
  c.font = '600 11px ui-monospace,Consolas,monospace';
  c.textAlign = 'center';
  groups.forEach((g) => {
    const w = c.measureText(g.label).width + 14;
    c.fillStyle = 'rgba(10,16,28,.78)';
    c.fillRect(g.x - w / 2, g.y - 9, w, 18);
    c.fillStyle = g.color;
    c.fillText(g.label, g.x, g.y + 4);
  });
}

function arrow(c, s, t, at, color) {
  const dx = t.x - s.x, dy = t.y - s.y, L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L;
  const from = at === 'target' ? t : s, sign = at === 'target' ? -1 : 1;
  const tipX = from.x + ux * sign * 8, tipY = from.y + uy * sign * 8;
  const ang = Math.atan2(uy * sign, ux * sign), len = 8;
  c.beginPath(); c.moveTo(tipX, tipY);
  c.lineTo(tipX - Math.cos(ang - 0.45) * len, tipY - Math.sin(ang - 0.45) * len);
  c.lineTo(tipX - Math.cos(ang + 0.45) * len, tipY - Math.sin(ang + 0.45) * len);
  c.closePath(); c.fillStyle = color; c.fill();
}

function tooltip(c, n, degree) {
  const lines = [n.label, `${n.id}  ·  连接度 ${degree}`, n.kind === 'china' ? 'China 关键节点' : `境外节点 · ${n.groupLabel}`];
  c.textAlign = 'left';
  c.font = '600 12px "PingFang SC",sans-serif';
  const w = Math.min(320, Math.max(215, c.measureText(lines[0]).width + 22)), h = 58;
  const x = Math.min(n.x + 14, W - w - 10), y = Math.max(8, Math.min(n.y - h - 12, H - h - 8));
  c.fillStyle = 'rgba(12,20,36,.96)';
  c.strokeStyle = 'rgba(124,156,255,.55)';
  c.lineWidth = 1;
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, 8); else c.rect(x, y, w, h);
  c.fill(); c.stroke();
  c.fillStyle = '#E8EDF8'; c.fillText(lines[0], x + 10, y + 18);
  c.font = '11px ui-monospace,Consolas,monospace'; c.fillStyle = '#9AA9C4'; c.fillText(lines[1], x + 10, y + 35);
  c.font = '11px "PingFang SC",sans-serif'; c.fillStyle = n.color; c.fillText(lines[2], x + 10, y + 51);
}

function pointSegmentDistance(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const L2 = dx * dx + dy * dy;
  if (!L2) return Math.hypot(px - a.x, py - a.y);
  let t = ((px - a.x) * dx + (py - a.y) * dy) / L2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + t * dx), py - (a.y + t * dy));
}

export default function GraphCanvas({
  graph, visibleNodes, visibleEdges, focusNodeId, hoverNodeId, selectedEdgeId,
  edgesVersion, degrees, onNodeClick, onEdgeClick, onBlankClick, onHover
}) {
  const canvasRef = useRef(null);
  const baseRef = useRef(null);
  const baseDirtyRef = useRef(true);

  useEffect(() => { baseDirtyRef.current = true; }, [graph, edgesVersion]);

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr; canvas.height = H * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (!baseRef.current) {
      baseRef.current = document.createElement('canvas');
    }
    const base = baseRef.current;
    if (base.width !== W * dpr || base.height !== H * dpr) {
      base.width = W * dpr; base.height = H * dpr;
    }
    const bctx = base.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const nodeMap = graph.nodeMap;
    const decorate = (list) => list.map((e) => ({
      ...e, _s: nodeMap.get(e.source), _t: nodeMap.get(e.target)
    }));

    const drawBase = () => {
      bctx.clearRect(0, 0, W, H);
      batchEdges(bctx, decorate(graph.edges), 0.085);
      guideShapes(bctx, graph.nodes);
      graph.nodes.forEach((n) => dot(bctx, n, n.r, false));
      groupLabels(bctx, graph.groups);
      baseDirtyRef.current = false;
    };

    ctx.clearRect(0, 0, W, H);
    if (!focusNodeId) {
      if (baseDirtyRef.current) drawBase();
      ctx.drawImage(base, 0, 0, W, H);
      if (hoverNodeId) {
        const n = nodeMap.get(hoverNodeId);
        if (n) {
          ctx.beginPath();
          ctx.arc(n.x, n.y, Math.min(10, n.nn / 2 - 0.8), 0, Math.PI * 2);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
          tooltip(ctx, n, degrees.get(n.id) || 0);
        }
      }
      return;
    }

    const selected = selectedEdgeId ? visibleEdges.find((e) => e.id === selectedEdgeId) : null;
    const decorated = decorate(visibleEdges.filter((e) => e !== selected));
    batchEdges(ctx, decorated, 0.5);
    guideShapes(ctx, visibleNodes);
    visibleNodes.forEach((n) => {
      const isFocus = n.id === focusNodeId;
      const rr = Math.min(isFocus ? 10 : Math.max(5, Math.min(9, n.r * 1.25)), n.nn / 2 - 0.8);
      dot(ctx, n, rr, isFocus);
    });
    decorated.forEach((e) => {
      arrow(ctx, e._s, e._t, 'target', e.color);
      if (e.flow === 'both') arrow(ctx, e._s, e._t, 'source', e.color);
    });

    if (selected) {
      const s = nodeMap.get(selected.source), t = nodeMap.get(selected.target);
      if (s && t) {
        ctx.save(); ctx.shadowColor = selected.color; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(t.x, t.y);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(3, selected.width + 1.4);
        ctx.setLineDash(selected.dash === 'dashed' ? [7, 5] : selected.dash === 'dotted' ? [2, 4] : []);
        ctx.stroke(); ctx.restore();
        ctx.save(); ctx.strokeStyle = selected.color; ctx.lineWidth = Math.max(2, selected.width);
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(t.x, t.y); ctx.stroke(); ctx.restore();
        arrow(ctx, s, t, 'target', '#fff');
        if (selected.flow === 'both') arrow(ctx, s, t, 'source', '#fff');
        const lx = (s.x + t.x) / 2, ly = (s.y + t.y) / 2 - 9;
        ctx.font = '700 12px "PingFang SC",sans-serif'; ctx.textAlign = 'center';
        const tw = ctx.measureText(selected.label).width + 12;
        ctx.fillStyle = 'rgba(10,16,28,.92)'; ctx.fillRect(lx - tw / 2, ly - 13, tw, 19);
        ctx.fillStyle = '#fff'; ctx.fillText(selected.label, lx, ly + 2);
      }
    }

    const fh = nodeMap.get(focusNodeId);
    if (fh) {
      ctx.font = '12px "PingFang SC",sans-serif'; ctx.textAlign = 'left';
      ctx.fillStyle = 'rgba(10,16,28,.88)'; ctx.fillRect(12, 12, 430, 26);
      ctx.fillStyle = '#E8EDF8';
      ctx.fillText(`聚焦 ${fh.label}  ·  一跳邻居 ${visibleNodes.length - 1}  ·  可见边 ${visibleEdges.length} / ${graph.edges.length}`, 22, 29);
    }
  }, [graph, visibleNodes, visibleEdges, focusNodeId, hoverNodeId, selectedEdgeId, edgesVersion, degrees]);

  const toCanvas = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * W / rect.width,
      y: (e.clientY - rect.top) * H / rect.height
    };
  };

  const hitNodeAt = (x, y) => {
    for (let i = visibleNodes.length - 1; i >= 0; i--) {
      const n = visibleNodes[i];
      if (Math.hypot(n.x - x, n.y - y) <= Math.max(n.r, 4) + 3) return n.id;
    }
    return null;
  };

  const hitEdgeAt = (x, y) => {
    for (let i = visibleEdges.length - 1; i >= 0; i--) {
      const e = visibleEdges[i];
      const s = graph.nodeMap.get(e.source), t = graph.nodeMap.get(e.target);
      if (s && t && pointSegmentDistance(x, y, s, t) < 7) return e.id;
    }
    return null;
  };

  const handleClick = (e) => {
    const { x, y } = toCanvas(e);
    const nodeId = hitNodeAt(x, y);
    if (nodeId) { onNodeClick(nodeId); return; }
    if (focusNodeId) {
      const edgeId = hitEdgeAt(x, y);
      if (edgeId) { onEdgeClick(edgeId); return; }
    }
    onBlankClick();
  };

  const handleMove = (e) => {
    const { x, y } = toCanvas(e);
    const id = hitNodeAt(x, y);
    if (id !== hoverNodeId) onHover(id);
  };

  return (
    <canvas
      ref={canvasRef}
      onClick={handleClick}
      onMouseMove={handleMove}
      onMouseLeave={() => onHover(null)}
      className="cursor-crosshair"
    />
  );
}
