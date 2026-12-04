import { useEffect, useMemo, useRef } from "react";
import * as echarts from "echarts";
import type { ECharts } from "echarts";
import { COLOR, GR, GROUPS, HUB, MARK, WORLD_H, WORLD_W } from "../graph/constants";
import { buildGroupDrill, buildHubDrill, buildNeighborhood, buildPathScene, relatedCorridorsKey } from "../graph/drill";
import { edgePass, groupPass, nodePass } from "../graph/filters";
import { bowToCurveness } from "../graph/geometry";
import { nodeFill, nodeStroke } from "../graph/style";
import type {
  Corridor,
  DrawCounts,
  Filters,
  GraphEdge,
  GraphNode,
  HoverPayload,
  IndexedDataset,
  SceneKind,
  ScreenPoint,
} from "../types";

export interface OverviewHandle {
  screenOfNode: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  screenOfEdge: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  getChart: () => ECharts | null;
}

interface Props {
  data: IndexedDataset;
  filters: Filters;
  scene: SceneKind;
  focusGroup: string | null;
  pathIds: string[];
  selectedId: string | null;
  selectedEdgeId: string | null;
  onCounts: (c: DrawCounts) => void;
  onHover: (payload: HoverPayload | null, point: ScreenPoint | null) => void;
  onSelectNode: (id: string) => void;
  onSelectEdge: (edge: GraphEdge) => void;
  onHub: () => void;
  onGroup: (id: string) => void;
  onCorridor: (c: Corridor) => void;
  onBackground: () => void;
  onReady: (handle: OverviewHandle) => void;
}

interface HitPayload {
  kind: "node" | "edge" | "corridor" | "group" | "hubGroup";
  id?: string;
  edgeId?: string;
  groupId?: string;
  dir?: string;
}

function worldGrid(width: number, height: number) {
  const pad = 8;
  const k = Math.min((width - pad * 2) / WORLD_W, (height - pad * 2) / WORLD_H);
  const w = WORLD_W * k;
  const h = WORLD_H * k;
  return { left: (width - w) / 2, top: (height - h) / 2, width: w, height: h, k };
}

function pointFromEvent(el: HTMLElement, ev: { clientX: number; clientY: number }): ScreenPoint {
  const r = el.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top, cx: ev.clientX, cy: ev.clientY };
}

export default function OverviewChart(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ECharts | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const countsRef = useRef<DrawCounts | null>(null);

  const title = useMemo(() => {
    if (props.scene === "overview") return "";
    if (props.scene === "hub") return buildHubDrill(props.data, props.filters).title;
    if (props.scene === "group" && props.focusGroup) return buildGroupDrill(props.data, props.filters, props.focusGroup).title;
    if (props.scene === "neighborhood" && props.selectedId) return buildNeighborhood(props.data, props.filters, props.selectedId).title;
    if (props.scene === "path") return buildPathScene(props.data, props.pathIds).title;
    return "";
  }, [props.data, props.filters, props.scene, props.focusGroup, props.selectedId, props.pathIds]);

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;
    const chart = echarts.init(el, undefined, { renderer: "canvas", useDirtyRect: true });
    chartRef.current = chart;

    const handle: OverviewHandle = {
      getChart: () => chartRef.current,
      screenOfNode: (id) => {
        const n = propsRef.current.data.nodeById[id];
        if (!n || !chartRef.current) return null;
        const pix = chartRef.current.convertToPixel({ gridIndex: 0 }, [n.x, n.y]);
        if (!pix) return null;
        const r = el.getBoundingClientRect();
        return { x: pix[0], y: pix[1], cx: r.left + pix[0], cy: r.top + pix[1] };
      },
      screenOfEdge: (id) => {
        const e = propsRef.current.data.edges.find((x) => x.id === id);
        if (!e || !chartRef.current) return null;
        const u = propsRef.current.data.nodeById[e.u];
        const d = propsRef.current.data.nodeById[e.d];
        if (!u || !d) return null;
        const a = chartRef.current.convertToPixel({ gridIndex: 0 }, [u.x, u.y]);
        const b = chartRef.current.convertToPixel({ gridIndex: 0 }, [d.x, d.y]);
        if (!a || !b) return null;
        const x = (a[0] + b[0]) / 2;
        const y = (a[1] + b[1]) / 2;
        const r = el.getBoundingClientRect();
        return { x, y, cx: r.left + x, cy: r.top + y };
      },
    };
    props.onReady(handle);

    const onClick = (params: unknown) => {
      const hit = (params as { data?: { hit?: HitPayload } }).data?.hit;
      const p = propsRef.current;
      if (!hit) return;
      if (hit.kind === "node" && hit.id) p.onSelectNode(hit.id);
      else if (hit.kind === "edge" && hit.edgeId) {
        const e = p.data.edges.find((x) => x.id === hit.edgeId);
        if (e) p.onSelectEdge(e);
      } else if (hit.kind === "corridor" && hit.groupId && hit.dir) {
        const c = p.data.corridors.find((x) => x.group === hit.groupId && x.dir === hit.dir);
        if (c) p.onCorridor(c);
      } else if (hit.kind === "group" && hit.groupId) p.onGroup(hit.groupId);
      else if (hit.kind === "hubGroup") p.onHub();
    };
    const onMouseOver = (params: unknown) => {
      const evObj = params as { data?: { hit?: HitPayload }; event?: { event?: MouseEvent } };
      const hit = evObj.data?.hit;
      const ev = evObj.event?.event;
      const p = propsRef.current;
      if (!hit || !ev) return;
      const pt = pointFromEvent(el, ev);
      if (hit.kind === "node" && hit.id) {
        const n = p.data.nodeById[hit.id];
        if (n) p.onHover({ kind: "node", node: n }, pt);
      } else if (hit.kind === "edge" && hit.edgeId) {
        const e = p.data.edges.find((x) => x.id === hit.edgeId);
        if (e) p.onHover({ kind: "edge", edge: e }, pt);
      } else if (hit.kind === "corridor" && hit.groupId && hit.dir) {
        const c = p.data.corridors.find((x) => x.group === hit.groupId && x.dir === hit.dir);
        if (c) p.onHover({ kind: "corridor", corridor: c }, pt);
      } else if (hit.kind === "group" && hit.groupId) {
        p.onHover({ kind: "group", groupId: hit.groupId }, pt);
      } else if (hit.kind === "hubGroup") {
        p.onHover({ kind: "hubGroup" }, pt);
      }
    };
    const onMouseOut = () => propsRef.current.onHover(null, null);
    const onZrClick = (ev: { target?: unknown }) => {
      if (!ev.target) propsRef.current.onBackground();
    };
    const onZrMove = (ev: { event?: MouseEvent; target?: unknown }) => {
      if (!ev.target && ev.event) {
        // keep tip only when over a series
      }
    };

    chart.on("click", onClick);
    chart.on("mouseover", onMouseOver);
    chart.on("mouseout", onMouseOut);
    chart.getZr().on("click", onZrClick);
    chart.getZr().on("mousemove", onZrMove);

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);

    return () => {
      ro.disconnect();
      chart.off("click", onClick);
      chart.off("mouseover", onMouseOver);
      chart.off("mouseout", onMouseOut);
      chart.dispose();
      chartRef.current = null;
    };
    // chart instance is created once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const chart = chartRef.current;
    const el = hostRef.current;
    if (!chart || !el) return;
    const option = buildOption(props, el.clientWidth, el.clientHeight);
    countsRef.current = option.counts;
    chart.setOption(option.option, { notMerge: true });
    props.onCounts(option.counts);
  }, [props, title]);

  return <div ref={hostRef} data-testid="overview-chart" className="h-full w-full" role="img" aria-label="优化可读概览" />;
}

function buildOption(props: Props, width: number, height: number): { option: echarts.EChartsOption; counts: DrawCounts } {
  const grid = worldGrid(Math.max(1, width), Math.max(1, height));
  if (props.scene === "overview") return buildOverviewOption(props, grid);
  return buildDrillOption(props, grid);
}

function axes(grid: ReturnType<typeof worldGrid>) {
  return {
    grid: { left: grid.left, top: grid.top, width: grid.width, height: grid.height },
    xAxis: { type: "value" as const, min: 0, max: WORLD_W, show: false },
    yAxis: { type: "value" as const, min: 0, max: WORLD_H, inverse: true, show: false },
  };
}

function annotationElements(grid: ReturnType<typeof worldGrid>, title: string) {
  const toPx = (x: number, y: number) => [
    grid.left + (x / WORLD_W) * grid.width,
    grid.top + (y / WORLD_H) * grid.height,
  ];
  const k = grid.k;
  const hubC = toPx(HUB.x, HUB.y);
  const cap = toPx(HUB.x, HUB.y - HUB.ry - 16);
  const up = toPx(18, 28);
  const down = toPx(18, 668);
  const dual = toPx(18, 300);
  const els: echarts.GraphicComponentOption[] = [
    {
      type: "rect",
      silent: true,
      shape: { x: grid.left, y: grid.top, width: grid.width, height: grid.height },
      style: { fill: COLOR.bg },
      z: 0,
    },
    {
      type: "ellipse",
      silent: true,
      x: hubC[0],
      y: hubC[1],
      rotation: -(HUB.rot * Math.PI) / 180,
      shape: { cx: 0, cy: 0, rx: HUB.rx * k, ry: HUB.ry * k },
      style: { fill: "none", stroke: "rgba(200,210,220,0.28)", lineDash: [5, 5], lineWidth: 1.2 },
      z: 1,
    },
    {
      type: "text",
      silent: true,
      x: cap[0],
      y: cap[1],
      style: {
        text: "中枢区域 · 300 个项目作为一整组（china 74 / onshore 226，示例标记）",
        fill: "rgba(210,218,226,0.8)",
        font: "11px Noto Sans CJK SC, Noto Sans SC, sans-serif",
        align: "center",
        verticalAlign: "middle",
      },
      z: 8,
    },
    {
      type: "text",
      silent: true,
      x: up[0],
      y: up[1],
      style: { text: "上游 · 入境（外侧 → 中枢）", fill: "rgba(93,173,176,0.8)", font: "11px Noto Sans CJK SC, sans-serif", align: "left" },
      z: 8,
    },
    {
      type: "text",
      silent: true,
      x: down[0],
      y: down[1],
      style: { text: "下游 · 出境（中枢 → 外侧）", fill: "rgba(154,152,200,0.85)", font: "11px Noto Sans CJK SC, sans-serif", align: "left" },
      z: 8,
    },
    {
      type: "text",
      silent: true,
      x: dual[0],
      y: dual[1],
      style: { text: "双向翼", fill: "rgba(201,176,122,0.8)", font: "11px Noto Sans CJK SC, sans-serif", align: "left" },
      z: 8,
    },
  ];
  if (title) {
    const t = toPx(508, 36);
    els.push({
      type: "text",
      silent: true,
      x: t[0],
      y: t[1],
      style: {
        text: title,
        fill: COLOR.inHi,
        font: "bold 12px Noto Sans CJK SC, sans-serif",
        align: "center",
        verticalAlign: "middle",
      },
      z: 9,
    });
  }
  return els;
}

function buildOverviewOption(props: Props, grid: ReturnType<typeof worldGrid>) {
  const { data, filters, selectedId, selectedEdgeId, scene, focusGroup } = props;
  const focused = !!(selectedId || selectedEdgeId);
  const relCorr = relatedCorridorsKey(data, selectedId, focusGroup, scene);
  const corridorBudget = data.corridors.slice().sort((a, b) => b.count - a.count);

  let corrDrawn = 0;
  const lineData: Array<Record<string, unknown>> = [];
  const corridorLabels: Array<Record<string, unknown>> = [];
  for (const c of corridorBudget) {
    if (filters.flow === "in" && c.dir !== "in") continue;
    if (filters.flow === "out" && c.dir !== "out") continue;
    if (!groupPass(c.group, filters)) continue;
    const rel = !focused || relCorr(c.group, c.dir);
    const muted = focused && !rel;
    const from = c.dir === "in" ? { x: GR[c.group].x, y: GR[c.group].y } : { x: HUB.x, y: HUB.y };
    const to = c.dir === "in" ? { x: HUB.x, y: HUB.y } : { x: GR[c.group].x, y: GR[c.group].y };
    const bow = (c.dir === "in" ? -1 : 1) * (16 + c.w * 5);
    lineData.push({
      coords: [
        [from.x, from.y],
        [to.x, to.y],
      ],
      lineStyle: {
        color: c.dir === "in" ? COLOR.in : COLOR.out,
        width: focused && rel ? 2 + c.w : 1 + c.w,
        opacity: muted ? 0.08 : focused && rel ? 0.95 : 0.55,
        curveness: bowToCurveness(bow, from, to),
      },
      hit: { kind: "corridor", groupId: c.group, dir: c.dir },
    });
    if (!muted && focused && rel) {
      corridorLabels.push({
        value: [(from.x + to.x) / 2, (from.y + to.y) / 2],
        label: { show: true, formatter: `${c.meta.dirLabel} · ${c.count} 条`, color: c.dir === "in" ? COLOR.inHi : COLOR.outHi, fontSize: 9, offset: [0, -4] },
      });
    }
    corrDrawn++;
  }

  let nodeDrawn = 0;
  const hubData: Array<Record<string, unknown>> = [];
  for (const n of data.nodes) {
    if (n.side !== "hub") continue;
    const muted = !nodePass(n, filters);
    const r = (2.1 + n.vol * 0.55) * grid.k;
    hubData.push({
      value: [n.x, n.y],
      name: n.id,
      symbolSize: Math.max(3, r * 2),
      itemStyle: {
        color: n.mark === "china" ? MARK.china.fill : MARK.onshore.fill,
        borderColor: selectedId === n.id ? COLOR.selected : n.mark === "china" ? MARK.china.stroke : "transparent",
        borderWidth: selectedId === n.id ? 2 : n.mark === "china" ? 1 : 0,
        opacity: muted ? 0.12 : 1,
      },
      hit: { kind: "node", id: n.id },
    });
    nodeDrawn++;
  }

  let groupDrawn = 0;
  const groupData: Array<Record<string, unknown>> = [];
  for (const g of GROUPS) {
    const muted = !groupPass(g.id, filters);
    groupData.push({
      value: [g.x, g.y, g.rx, g.ry, g.rot],
      name: g.id,
      muted,
      fill: g.pol === "up" ? "#1f4f52" : g.pol === "down" ? "#3a3a63" : "#3a3420",
      stroke: g.pol === "up" ? COLOR.up : g.pol === "down" ? COLOR.down : COLOR.dual,
      label: g.name + " " + g.n,
      hit: { kind: "group", groupId: g.id },
    });
    groupDrawn++;
  }

  let peekDrawn = 0;
  const peekData: Array<Record<string, unknown>> = [];
  for (const n of data.peekHubs) {
    if (!nodePass(n, filters)) continue;
    peekData.push({
      value: [n.x, n.y],
      label: {
        show: true,
        formatter: `${n.id} · ${n.mark}`,
        color: n.mark === "china" ? MARK.china.text : MARK.onshore.text,
        fontSize: 9,
        position: "right",
        offset: [4, -6],
      },
    });
    peekDrawn++;
  }

  const relatedLineData: Array<Record<string, unknown>> = [];
  if (selectedId || selectedEdgeId) {
    for (const e of data.edges) {
      const related = selectedEdgeId ? e.id === selectedEdgeId : e.u === selectedId || e.d === selectedId;
      if (!related || !edgePass(e, data, filters)) continue;
      const u = data.nodeById[e.u];
      const d = data.nodeById[e.d];
      if (!u || !d) continue;
      relatedLineData.push({
        coords: [
          [u.x, u.y],
          [d.x, d.y],
        ],
        lineStyle: { color: e.dir === "in" ? COLOR.in : COLOR.out, width: 1.6, opacity: 0.95, curveness: 0 },
        hit: { kind: "edge", edgeId: e.id },
        label: {
          show: true,
          formatter: `${e.meta.dataClass} · ${e.meta.freq} · 档${e.meta.volume}`,
          color: e.dir === "in" ? COLOR.inHi : COLOR.outHi,
          fontSize: 9,
        },
      });
    }
  }

  const counts: DrawCounts = {
    kind: "overview",
    nodes: nodeDrawn,
    edges: corrDrawn,
    groups: groupDrawn,
    corridors: corrDrawn,
    hubs: peekDrawn,
  };

  const option: echarts.EChartsOption = {
    backgroundColor: COLOR.bg,
    animation: false,
    tooltip: { show: false },
    ...axes(grid),
    graphic: annotationElements(grid, ""),
    series: [
      {
        type: "custom",
        name: "hub-hit",
        coordinateSystem: "cartesian2d",
        z: 2,
        silent: false,
        renderItem: (_params, api) => {
          const x = api.value(0) as number;
          const y = api.value(1) as number;
          const p = api.coord([x, y]);
          return {
            type: "ellipse",
            x: p[0],
            y: p[1],
            rotation: -(HUB.rot * Math.PI) / 180,
            shape: { cx: 0, cy: 0, rx: HUB.rx * grid.k, ry: HUB.ry * grid.k },
            style: { fill: "rgba(90,110,130,0.08)", stroke: "rgba(200,210,220,0.35)", lineWidth: 1.4 },
          };
        },
        data: [{ value: [HUB.x, HUB.y], hit: { kind: "hubGroup" } }],
      },
      {
        type: "lines",
        coordinateSystem: "cartesian2d",
        z: 3,
        polyline: false,
        silent: false,
        symbol: ["none", "arrow"],
        symbolSize: 8,
        data: lineData,
        lineStyle: { cap: "butt" },
        emphasis: { lineStyle: { width: 4, opacity: 1 } },
      },
      {
        type: "scatter",
        coordinateSystem: "cartesian2d",
        z: 4,
        data: hubData,
        symbol: "circle",
        silent: false,
      },
      {
        type: "custom",
        name: "groups",
        coordinateSystem: "cartesian2d",
        z: 5,
        silent: false,
        renderItem: (params, api) => {
          const x = api.value(0) as number;
          const y = api.value(1) as number;
          const rx = api.value(2) as number;
          const ry = api.value(3) as number;
          const rot = api.value(4) as number;
          const p = api.coord([x, y]);
          const item = groupData[params.dataIndex];
          const muted = Boolean(item.muted);
          const towardX = HUB.x - x;
          const towardY = HUB.y - y;
          const len = Math.hypot(towardX, towardY) || 1;
          const lx = towardX / len * 8 * grid.k;
          const ly = towardY / len * 4 * grid.k;
          return {
            type: "group",
            x: p[0],
            y: p[1],
            children: [
              {
                type: "ellipse",
                rotation: -(rot * Math.PI) / 180,
                shape: { cx: 0, cy: 0, rx: rx * grid.k, ry: ry * grid.k },
                style: {
                  fill: item.fill as string,
                  fillOpacity: muted ? 0.14 : 0.72,
                  stroke: item.stroke as string,
                  lineWidth: 1.4,
                  opacity: muted ? 0.14 : 1,
                },
              },
              {
                type: "text",
                silent: true,
                x: lx,
                y: ly,
                style: {
                  text: item.label as string,
                  fill: COLOR.text,
                  font: "bold 11px Noto Sans CJK SC, sans-serif",
                  align: "center",
                  verticalAlign: "middle",
                  opacity: muted ? 0.14 : 1,
                },
              },
            ],
          };
        },
        data: groupData,
      },
      {
        type: "scatter",
        coordinateSystem: "cartesian2d",
        z: 6,
        symbolSize: 1,
        data: peekData,
        silent: true,
        itemStyle: { color: "transparent" },
        label: { show: true },
      },
      {
        type: "scatter",
        coordinateSystem: "cartesian2d",
        z: 6,
        symbolSize: 1,
        data: corridorLabels,
        silent: true,
        itemStyle: { color: "transparent" },
      },
      {
        type: "lines",
        coordinateSystem: "cartesian2d",
        z: 7,
        silent: false,
        symbol: ["none", "arrow"],
        symbolSize: 10,
        data: relatedLineData,
        label: { show: true, position: "middle" },
      },
      {
        type: "scatter",
        name: "hub-caption",
        coordinateSystem: "cartesian2d",
        z: 8,
        silent: true,
        symbolSize: 0,
        data: [{ value: [HUB.x, HUB.y + HUB.ry + 18] }],
        label: {
          show: true,
          formatter: "中枢整组 300 · 点击展开真实成员",
          color: "#c9d4de",
          fontSize: 11,
          position: "bottom",
        },
      },
    ],
  };

  return { option, counts };
}

function buildDrillOption(props: Props, grid: ReturnType<typeof worldGrid>) {
  const { data, filters, scene, focusGroup, pathIds, selectedId, selectedEdgeId } = props;
  let built;
  if (scene === "hub") built = buildHubDrill(data, filters);
  else if (scene === "group" && focusGroup) built = buildGroupDrill(data, filters, focusGroup);
  else if (scene === "neighborhood" && selectedId) built = buildNeighborhood(data, filters, selectedId);
  else built = buildPathScene(data, pathIds);

  const focused = !!(selectedId || selectedEdgeId);
  const labelPrimary = built.primary.length <= 12;
  const labelSecondary = built.secondary.length <= 12;

  let edgesDrawn = 0;
  const lineData: Array<Record<string, unknown>> = [];
  for (const e of built.edges) {
    const rel = !focused || (selectedEdgeId ? e.id === selectedEdgeId : e.u === selectedId || e.d === selectedId);
    const u = data.nodeById[e.u];
    const d = data.nodeById[e.d];
    if (!u || !d) continue;
    lineData.push({
      coords: [
        [u.x, u.y],
        [d.x, d.y],
      ],
      lineStyle: {
        color: e.dir === "in" ? COLOR.in : COLOR.out,
        width: rel && focused ? 1.8 : 0.7 + e.w * 0.35,
        opacity: focused ? (rel ? 0.95 : 0.06) : 0.5,
        curveness: 0,
      },
      symbol: rel || !focused ? ["none", "arrow"] : ["none", "none"],
      hit: { kind: "edge", edgeId: e.id },
      label:
        focused && rel
          ? {
              show: true,
              formatter: `${e.meta.dataClass} · ${e.meta.freq} · 档${e.meta.volume}`,
              color: e.dir === "in" ? COLOR.inHi : COLOR.outHi,
              fontSize: 9,
            }
          : { show: false },
    });
    edgesDrawn++;
  }

  let nodesDrawn = 0;
  const nodeData: Array<Record<string, unknown>> = [];
  const paint = (n: GraphNode, primaryFlag: boolean) => {
    const r = ((primaryFlag ? 3.2 : 2.6) + n.vol * 0.7) * grid.k;
    let stroke = nodeStroke(n);
    if (selectedId === n.id) stroke = { color: COLOR.selected, width: 2 };
    const showLabel = selectedId === n.id || (primaryFlag && labelPrimary) || (!primaryFlag && labelSecondary);
    const tag = n.side === "hub" ? `${n.id} · ${n.mark}` : n.name.replace("项目 ", "");
    nodeData.push({
      value: [n.x, n.y],
      name: n.id,
      symbolSize: Math.max(4, r * 2),
      itemStyle: {
        color: nodeFill(n),
        borderColor: stroke.color,
        borderWidth: stroke.width,
      },
      label: showLabel
        ? { show: true, formatter: tag, color: COLOR.text, fontSize: 9, position: "right", offset: [4, -6] }
        : { show: false },
      hit: { kind: "node", id: n.id },
    });
    nodesDrawn++;
  };
  built.secondary.forEach((n) => paint(n, false));
  built.primary.forEach((n) => paint(n, true));

  const counts: DrawCounts = {
    kind: built.scene,
    nodes: nodesDrawn,
    edges: edgesDrawn,
    groups: 0,
    corridors: 0,
    hubs: 0,
  };

  const option: echarts.EChartsOption = {
    backgroundColor: COLOR.bg,
    animation: false,
    tooltip: { show: false },
    ...axes(grid),
    graphic: annotationElements(grid, built.title),
    series: [
      {
        type: "lines",
        coordinateSystem: "cartesian2d",
        z: 3,
        silent: false,
        symbol: ["none", "arrow"],
        symbolSize: 8,
        data: lineData,
        label: { show: true, position: "middle" },
      },
      {
        type: "scatter",
        coordinateSystem: "cartesian2d",
        z: 4,
        data: nodeData,
        symbol: "circle",
      },
    ],
  };
  return { option, counts };
}
