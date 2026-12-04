import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, CircularProgress, MenuItem, TextField, ToggleButton, ToggleButtonGroup } from "@mui/material";
import DensityCanvas from "./components/DensityCanvas";
import type { DensityHandle } from "./components/DensityCanvas";
import HoverTip from "./components/HoverTip";
import OverviewChart from "./components/OverviewChart";
import type { OverviewHandle } from "./components/OverviewChart";
import SidePanel from "./components/SidePanel";
import { GROUPS, TYPES } from "./graph/constants";
import { indexDataset } from "./graph/indexDataset";
import { shortestPath } from "./graph/neighbors";
import { formatDensityCounts, formatOptCounts } from "./graph/style";
import type {
  Corridor,
  DrawCounts,
  Filters,
  FlowDatasetFile,
  GraphEdge,
  GraphApi,
  HoverPayload,
  IndexedDataset,
  SceneKind,
  ScreenPoint,
  ViewMode,
} from "./types";
import { DEFAULT_FILTERS } from "./types";

declare global {
  interface Window {
    __graph?: GraphApi;
  }
}

export default function App() {
  const [data, setData] = useState<IndexedDataset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("overview");
  const [scene, setScene] = useState<SceneKind>("overview");
  const [focusGroup, setFocusGroup] = useState<string | null>(null);
  const [pathIds, setPathIds] = useState<string[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<GraphEdge | null>(null);
  const [hover, setHover] = useState<{ payload: HoverPayload | null; point: ScreenPoint | null }>({
    payload: null,
    point: null,
  });
  const [counts, setCounts] = useState<DrawCounts | null>(null);
  const [query, setQuery] = useState("");
  const [pathA, setPathA] = useState("");
  const [pathB, setPathB] = useState("");
  const [pathMsg, setPathMsg] = useState("");
  const stageRef = useRef<HTMLDivElement>(null);
  const densityRef = useRef<DensityHandle | null>(null);
  const overviewRef = useRef<OverviewHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("./data/flows.json")
      .then((r) => {
        if (!r.ok) throw new Error(`无法加载示例数据（${r.status}）`);
        return r.json() as Promise<FlowDatasetFile>;
      })
      .then((file) => {
        if (!cancelled) setData(indexDataset(file));
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message || "加载失败");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const hits = useMemo(() => {
    if (!data || !query.trim()) return [];
    const q = query.trim().toLowerCase();
    return data.nodes.filter((n) => n.id.toLowerCase().includes(q) || n.name.toLowerCase().includes(q)).slice(0, 12);
  }, [data, query]);

  const resolveId = useCallback(
    (raw: string) => {
      if (!data) return null;
      const s = raw.trim();
      if (!s) return null;
      if (data.nodeById[s]) return s;
      const low = s.toLowerCase();
      const found = data.nodes.find((n) => n.id.toLowerCase() === low || n.name.toLowerCase() === low);
      return found ? found.id : null;
    },
    [data],
  );

  const clearHover = () => setHover({ payload: null, point: null });

  const goOverview = () => {
    setScene("overview");
    setFocusGroup(null);
    setPathIds([]);
    setPathMsg("");
    setMode("overview");
  };

  const selectNode = (id: string | null) => {
    setSelectedId(id);
    setSelectedEdge(null);
    clearHover();
  };

  const selectEdge = (edge: GraphEdge | null) => {
    setSelectedEdge(edge);
    setSelectedId(null);
    clearHover();
  };

  const drillHub = () => {
    setMode("overview");
    setScene("hub");
    setFocusGroup(null);
    setPathIds([]);
    selectNode(null);
  };

  const drillGroup = (id: string) => {
    setMode("overview");
    setScene("group");
    setFocusGroup(id);
    setPathIds([]);
    selectNode(null);
  };

  const openNeighborhood = () => {
    if (!selectedId) return;
    setMode("overview");
    setScene("neighborhood");
    setFocusGroup(null);
  };

  const runPath = (ids: string[]) => {
    setMode("overview");
    setScene("path");
    setPathIds(ids);
    setFocusGroup(null);
    setSelectedId(null);
    setSelectedEdge(null);
    const names = ids.map((id) => data?.nodeById[id]?.name ?? id);
    setPathMsg(`已定位通路：${names.join(" → ")}`);
  };

  const onFindPath = () => {
    if (!data) return;
    const a = resolveId(pathA);
    const b = resolveId(pathB);
    if (!a || !b) {
      setPathMsg("请输入有效的起点和终点（项目 id 或全名）。");
      return;
    }
    const path = shortestPath(data, a, b);
    if (!path) {
      setPathMsg("这两点在示例数据中没有连通通路。");
      return;
    }
    setPathA(a);
    setPathB(b);
    runPath(path);
  };

  const onPresetPath = () => {
    if (!data) return;
    const ids = data.presetPath;
    setPathA(ids[0]);
    setPathB(ids[ids.length - 1]);
    runPath(ids);
  };

  const publishApi = useCallback(() => {
    if (!data) return;
    window.__graph = {
      ready: true,
      mode,
      scene,
      counts,
      presetPath: data.presetPath,
      screenOfNode: (id) => {
        if (mode === "density") return densityRef.current?.screenOfNode(id) ?? null;
        return overviewRef.current?.screenOfNode(id) ?? null;
      },
      screenOfEdge: (id) => {
        if (mode === "density") return densityRef.current?.screenOfEdge(id) ?? null;
        return overviewRef.current?.screenOfEdge(id) ?? null;
      },
      selectNode: (id) => selectNode(id),
      selectEdge: (id) => {
        const e = id ? data.edges.find((x) => x.id === id) ?? null : null;
        selectEdge(e);
      },
      zoomTo: (x, y, k) => densityRef.current?.zoomTo(x, y, k),
      fit: () => densityRef.current?.fit(),
    };
  }, [data, mode, scene, counts]);

  useEffect(() => {
    publishApi();
    return () => {
      if (window.__graph) window.__graph.ready = false;
    };
  }, [publishApi]);

  const countText = !counts
    ? "本视图实际绘制：计算中"
    : mode === "density"
      ? formatDensityCounts(counts.nodes, counts.edges)
      : formatOptCounts(counts, data?.counts.edges ?? 3200, data?.counts.nodes ?? 1200);

  const crumb: { label: string; go?: () => void }[] = (() => {
    if (mode === "density") return [{ label: "全量密度" }];
    const items: { label: string; go?: () => void }[] = [
      { label: "优化概览", go: scene === "overview" ? undefined : goOverview },
    ];
    if (scene === "hub") items.push({ label: "中枢整组" });
    if (scene === "group" && focusGroup) items.push({ label: GROUPS.find((g) => g.id === focusGroup)?.name ?? focusGroup });
    if (scene === "neighborhood") items.push({ label: "邻域" });
    if (scene === "path") items.push({ label: "两点通路" });
    return items;
  })();

  if (error) {
    return (
      <div className="app-shell p-6">
        <Alert severity="error">{error}</Alert>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="app-shell flex h-full items-center justify-center gap-3 text-[#8b9aab]">
        <CircularProgress size={22} />
        正在加载示例数据…
      </div>
    );
  }

  return (
    <div className="app-shell">
      <div className="disclaimer-bar" data-testid="disclaimer">
        {data.disclaimer}
      </div>

      <header className="top-bar">
        <div>
          <h1>银行数据往来关系图</h1>
          <p className="sub">示例数据 · 种子 {data.seed} · 中枢 300（china 74 / onshore 226）· 外侧 900 · 有向边 3,200</p>
        </div>
        <div className="mode-switch" data-testid="mode-bar">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={mode}
            onChange={(_, v: ViewMode | null) => {
              if (!v) return;
              setMode(v);
              clearHover();
            }}
          >
            <ToggleButton value="overview" data-testid="mode-overview">
              优化可读概览
            </ToggleButton>
            <ToggleButton value="density" data-testid="mode-density">
              全量密度（对照）
            </ToggleButton>
          </ToggleButtonGroup>
        </div>
        <div className="search-box">
          <TextField
            size="small"
            fullWidth
            placeholder="搜索项目名称或 id"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            slotProps={{ htmlInput: { "data-testid": "search-input" } }}
          />
          {hits.length > 0 ? (
            <ul className="search-results" data-testid="search-results">
              {hits.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      selectNode(n.id);
                      setQuery("");
                    }}
                  >
                    {n.name}
                    {n.mark ? ` · ${n.mark}` : n.group ? ` · ${n.group}` : ""}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </header>

      <FilterBar filters={filters} onChange={setFilters} />

      <div className="workspace">
        <div className="graph-wrap">
          <div className="graph-meta">
            <div className="crumbs">
              {crumb.map((c, i) => (
                <span key={c.label}>
                  {i > 0 ? <span className="crumb-sep"> / </span> : null}
                  {c.go ? (
                    <button type="button" className="crumb-link" data-testid="crumb-overview" onClick={c.go}>
                      {c.label}
                    </button>
                  ) : (
                    <span>{c.label}</span>
                  )}
                </span>
              ))}
            </div>
            <div
              className="draw-count"
              data-testid="draw-count"
              data-view={mode}
              data-nodes={counts?.nodes ?? ""}
              data-edges={counts?.edges ?? ""}
            >
              {countText}
            </div>
            <div className="graph-hint">
              {mode === "density"
                ? "拖拽平移 · 滚轮缩放 · 悬停看信息 · 点选节点后相关边突出并显示方向与 metadata。未选中时不为 3,200 条边逐条画箭头，方向用颜色区分。"
                : "点选中枢整组或外侧走廊下钻真实成员 · 悬停/点选看边的方向与 metadata · 面包屑返回。优化视图未把全部边同等铺开。"}
            </div>
          </div>
          <div className="graph-stage" data-testid="graph-stage" ref={stageRef}>
            {mode === "density" ? (
              <DensityCanvas
                data={data}
                filters={filters}
                selectedId={selectedId}
                selectedEdgeId={selectedEdge?.id ?? null}
                onCounts={setCounts}
                onHover={(payload, point) => setHover({ payload, point })}
                onSelect={(id, edge) => {
                  if (id) selectNode(id);
                  else selectEdge(edge);
                }}
                onReady={(h) => {
                  densityRef.current = h;
                  publishApi();
                }}
              />
            ) : (
              <OverviewChart
                data={data}
                filters={filters}
                scene={scene}
                focusGroup={focusGroup}
                pathIds={pathIds}
                selectedId={selectedId}
                selectedEdgeId={selectedEdge?.id ?? null}
                onCounts={setCounts}
                onHover={(payload, point) => setHover({ payload, point })}
                onSelectNode={(id) => selectNode(id)}
                onSelectEdge={(e) => selectEdge(e)}
                onHub={drillHub}
                onGroup={drillGroup}
                onCorridor={(c: Corridor) => drillGroup(c.group)}
                onBackground={() => {
                  if (selectedId || selectedEdge) {
                    selectNode(null);
                  }
                }}
                onReady={(h) => {
                  overviewRef.current = h;
                  publishApi();
                }}
              />
            )}
            <HoverTip data={data} payload={hover.payload} point={hover.point} stageRef={stageRef} />
          </div>
          <Legend />
        </div>
        <SidePanel
          data={data}
          mode={mode}
          scene={scene}
          focusGroup={focusGroup}
          selectedId={selectedId}
          selectedEdge={selectedEdge}
          pathA={pathA}
          pathB={pathB}
          pathMsg={pathMsg}
          onPathA={setPathA}
          onPathB={setPathB}
          onFindPath={onFindPath}
          onPresetPath={onPresetPath}
          onSelectNode={selectNode}
          onDrillHub={drillHub}
          onDrillGroup={drillGroup}
          onOpenNeighborhood={openNeighborhood}
        />
      </div>
    </div>
  );
}

function FilterBar({ filters, onChange }: { filters: Filters; onChange: (f: Filters) => void }) {
  const set = (patch: Partial<Filters>) => onChange({ ...filters, ...patch });
  return (
    <div className="filter-bar" data-testid="filter-bar">
      <TextField select size="small" label="标记" value={filters.mark} onChange={(e) => set({ mark: e.target.value as Filters["mark"] })}>
        <MenuItem value="all">全部标记</MenuItem>
        <MenuItem value="china">china</MenuItem>
        <MenuItem value="onshore">onshore</MenuItem>
      </TextField>
      <TextField select size="small" label="外侧组" value={filters.group} onChange={(e) => set({ group: e.target.value })}>
        <MenuItem value="all">全部外侧组</MenuItem>
        {GROUPS.map((g) => (
          <MenuItem key={g.id} value={g.id}>
            {g.name}
          </MenuItem>
        ))}
      </TextField>
      <TextField select size="small" label="流向" value={filters.flow} onChange={(e) => set({ flow: e.target.value as Filters["flow"] })}>
        <MenuItem value="all">全部流向</MenuItem>
        <MenuItem value="in">入境</MenuItem>
        <MenuItem value="out">出境</MenuItem>
        <MenuItem value="dual">双向</MenuItem>
      </TextField>
      <TextField select size="small" label="体量" value={filters.vol} onChange={(e) => set({ vol: e.target.value as Filters["vol"] })}>
        <MenuItem value="all">全部体量</MenuItem>
        <MenuItem value="high">高（档 3）</MenuItem>
        <MenuItem value="mid">中高（档 ≥ 2）</MenuItem>
      </TextField>
      <TextField select size="small" label="类型字段" value={filters.type} onChange={(e) => set({ type: e.target.value })}>
        <MenuItem value="all">全部类型</MenuItem>
        {TYPES.map((t) => (
          <MenuItem key={t.id} value={t.id}>
            {t.name}
          </MenuItem>
        ))}
      </TextField>
    </div>
  );
}

function Legend() {
  return (
    <div className="legend" data-testid="legend">
      <span className="leg">
        <i className="dot china" /> china 示例标记（填充 + 描边）
      </span>
      <span className="leg">
        <i className="dot onshore" /> onshore 示例标记
      </span>
      <span className="leg">
        <i className="line in" /> 入境（外侧 → 中枢）
      </span>
      <span className="leg">
        <i className="line out" /> 出境（中枢 → 外侧）
      </span>
      <span className="leg">
        <i className="dot up" /> 上游
      </span>
      <span className="leg">
        <i className="dot down" /> 下游
      </span>
      <span className="leg">
        <i className="dot dual" /> 双向（不拆点）
      </span>
    </div>
  );
}
