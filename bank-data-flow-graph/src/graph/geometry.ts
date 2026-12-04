export function distToSeg(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): { d: number; t: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  const x = x1 + dx * t;
  const y = y1 + dy * t;
  return { d: Math.hypot(px - x, py - y), t };
}

export function drawArrowhead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: string,
  scale: number,
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const t = 0.74;
  const ax = x1 + dx * t;
  const ay = y1 + dy * t;
  const ux = dx / len;
  const uy = dy / len;
  const s = (scale || 1) * 7;
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.moveTo(ax + ux * s, ay + uy * s);
  ctx.lineTo(ax - uy * s * 0.62 - ux * s * 0.15, ay + ux * s * 0.62 - uy * s * 0.15);
  ctx.lineTo(ax + uy * s * 0.62 - ux * s * 0.15, ay - ux * s * 0.62 - uy * s * 0.15);
  ctx.closePath();
  ctx.fill();
}

export function corridorControl(
  a: { x: number; y: number },
  b: { x: number; y: number },
  bow: number,
): { x: number; y: number } {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(-dy, dx) || 1;
  return { x: mx + (-dy / len) * bow, y: my + (dx / len) * bow };
}

/** ECharts lines curveness approximating the SVG quadratic bow. */
export function bowToCurveness(bow: number, from: { x: number; y: number }, to: { x: number; y: number }): number {
  const dist = Math.hypot(to.x - from.x, to.y - from.y) || 1;
  const sign = bow < 0 ? -1 : 1;
  return sign * Math.min(0.55, Math.abs(bow) / dist);
}
