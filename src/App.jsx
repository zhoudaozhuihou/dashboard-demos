import { useMemo, useReducer } from 'react';
import { Box, Chip, Paper, Typography } from '@mui/material';
import { buildGraph, COLORS } from './data/graphData';
import GraphCanvas from './components/GraphCanvas';
import StatsBar from './components/StatsBar';
import Toolbar, { QuickLocate } from './components/Toolbar';
import EdgeEditor from './components/EdgeEditor';
import StateInspector from './components/StateInspector';

const graph = buildGraph();
const now = () => new Date().toLocaleTimeString('zh-CN', { hour12: false });

function initialState() {
  return {
    edges: graph.edges.slice(),
    focusNodeId: null,
    selectedEdgeId: null,
    hoverNodeId: null,
    log: [],
    version: 0
  };
}

function withLog(state, action, detail) {
  return [{ action, detail, t: now() }, ...state.log].slice(0, 8);
}

function reducer(state, action) {
  switch (action.type) {
    case 'FOCUS_NODE':
      return {
        ...state,
        focusNodeId: action.id,
        selectedEdgeId: null,
        log: withLog(state, 'FOCUS_NODE', action.id)
      };
    case 'HOVER_NODE':
      if (state.hoverNodeId === action.id) return state;
      return { ...state, hoverNodeId: action.id };
    case 'SELECT_EDGE':
      return { ...state, selectedEdgeId: action.id, log: withLog(state, 'SELECT_EDGE', action.id) };
    case 'CLEAR_SELECTION':
      return state.selectedEdgeId ? { ...state, selectedEdgeId: null } : state;
    case 'UPDATE_EDGE':
      return {
        ...state,
        edges: state.edges.map((e) => (e.id === action.id ? { ...e, [action.field]: action.value } : e)),
        version: state.version + 1,
        log: withLog(state, 'UPDATE_EDGE', `${action.id}.${action.field}`)
      };
    case 'DELETE_EDGE':
      return {
        ...state,
        edges: state.edges.filter((e) => e.id !== action.id),
        selectedEdgeId: null,
        version: state.version + 1,
        log: withLog(state, 'DELETE_EDGE', action.id)
      };
    case 'EXIT_FOCUS':
      return { ...state, focusNodeId: null, selectedEdgeId: null, log: withLog(state, 'EXIT_FOCUS', '恢复全图') };
    case 'RESET':
      return initialState();
    default:
      return state;
  }
}

function buildAdjacency(edges, nodes) {
  const m = new Map(nodes.map((n) => [n.id, []]));
  edges.forEach((e) => {
    m.get(e.source)?.push(e.id);
    m.get(e.target)?.push(e.id);
  });
  return m;
}

export default function App() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);

  const adjacency = useMemo(() => buildAdjacency(state.edges, graph.nodes), [state.edges]);
  const edgeMap = useMemo(() => new Map(state.edges.map((e) => [e.id, e])), [state.edges]);

  // 可见集合是派生数据，不存进 state：删边后聚焦视图自动同步
  const visible = useMemo(() => {
    if (!state.focusNodeId) return { nodes: graph.nodes, edges: state.edges };
    const ids = adjacency.get(state.focusNodeId) || [];
    return {
      nodes: graph.nodes.filter((n) => n.id === state.focusNodeId || ids.includes(n.id)),
      edges: ids.map((id) => edgeMap.get(id)).filter(Boolean)
    };
  }, [adjacency, edgeMap, state.focusNodeId, state.edges]);

  const degrees = useMemo(() => {
    const m = new Map();
    adjacency.forEach((arr, id) => m.set(id, arr.length));
    return m;
  }, [adjacency]);

  const counts = useMemo(() => ({
    nodes: graph.nodes.length,
    china: graph.china.length,
    abroad: graph.abroad.length,
    edges: state.edges.length,
    in: state.edges.filter((e) => e.flow === 'in').length,
    out: state.edges.filter((e) => e.flow === 'out').length,
    both: state.edges.filter((e) => e.flow === 'both').length,
    key: state.edges.filter((e) => e.key).length,
    visible: visible.edges.length,
    maxDegree: Math.max(...degrees.values())
  }), [state.edges, visible.edges.length, degrees]);

  const selectedEdge = state.selectedEdgeId ? edgeMap.get(state.selectedEdgeId) : null;
  const focusNode = state.focusNodeId ? graph.nodeMap.get(state.focusNodeId) : null;

  const hub = useMemo(() => {
    let best = graph.china[0];
    graph.china.forEach((n) => { if (degrees.get(n.id) > degrees.get(best.id)) best = n; });
    return best;
  }, [degrees]);

  const randomNode = (list) => list[Math.floor(Math.random() * list.length)].id;

  return (
    <div className="max-w-[1400px] mx-auto px-5 pb-16">
      <header className="py-8 border-b border-slate-700/30">
        <Chip size="small" variant="outlined" label="REACT + MUI + TAILWIND · CANVAS · 1000 / 10000" className="!mb-3" />
        <Typography variant="h4" className="!font-extrabold !mb-2">节点关系图：下钻聚焦与边编辑</Typography>
        <Typography variant="body2" className="!text-slate-400">
          中心虚线圆内 100 个 China 节点按连接度分环落位，四周蜂巢格位内是 900 个境外节点。
          点击节点只绘制一跳子图；聚焦态点边可改标签、颜色、线型、粗细或删除；退出聚焦恢复全图。
        </Typography>
      </header>

      <StatsBar counts={counts} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-4 py-5">
        <Paper elevation={0} className="overflow-hidden !rounded-2xl border border-slate-700/25">
          <Toolbar
            focusNodeId={state.focusNodeId}
            focusLabel={focusNode ? `${focusNode.label} · ${focusNode.id}` : null}
            onExit={() => dispatch({ type: 'EXIT_FOCUS' })}
            onReset={() => dispatch({ type: 'RESET' })}
          />
          <QuickLocate
            onPickHub={() => dispatch({ type: 'FOCUS_NODE', id: hub.id })}
            onPickRandomChina={() => dispatch({ type: 'FOCUS_NODE', id: randomNode(graph.china) })}
            onPickRandomAbroad={() => dispatch({ type: 'FOCUS_NODE', id: randomNode(graph.abroad) })}
            onSearch={(id) => {
              const key = id.toLowerCase();
              const n = graph.nodeMap.get(key) || graph.nodes.find((x) => x.id.toLowerCase() === key);
              if (n) dispatch({ type: 'FOCUS_NODE', id: n.id });
            }}
          />
          <GraphCanvas
            graph={graph}
            visibleNodes={visible.nodes}
            visibleEdges={visible.edges}
            focusNodeId={state.focusNodeId}
            hoverNodeId={state.hoverNodeId}
            selectedEdgeId={state.selectedEdgeId}
            edgesVersion={state.version}
            degrees={degrees}
            onNodeClick={(id) => dispatch({ type: 'FOCUS_NODE', id })}
            onEdgeClick={(id) => dispatch({ type: 'SELECT_EDGE', id })}
            onBlankClick={() => dispatch({ type: 'CLEAR_SELECTION' })}
            onHover={(id) => dispatch({ type: 'HOVER_NODE', id })}
          />
          <div className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-3 border-t border-slate-700/30 text-[11px] text-slate-400">
            <span><i className="inline-block w-2.5 h-2.5 rounded-full mr-1" style={{ background: COLORS.china }} />China 统一绿色</span>
            <span>境外按 9 区域着色</span>
            <span>圆点大小 = 连接数</span>
            <span style={{ color: COLORS.in }}>流入 China</span>
            <span style={{ color: COLORS.out }}>流出 China</span>
            <span style={{ color: COLORS.both }}>双向</span>
            <span style={{ color: COLORS.key }}>强关联</span>
            <span className="text-slate-600">六边形 = 境外格位 · 虚线圆 = China 核心域</span>
          </div>
        </Paper>

        <div className="space-y-4">
          <EdgeEditor
            edge={selectedEdge}
            disabled={!selectedEdge}
            onChange={(field, value) => dispatch({ type: 'UPDATE_EDGE', id: selectedEdge.id, field, value })}
            onDelete={() => dispatch({ type: 'DELETE_EDGE', id: selectedEdge.id })}
          />
          <StateInspector state={state} visibleNodes={visible.nodes} visibleEdges={visible.edges} degrees={degrees} />
        </div>
      </div>

      <Box className="pt-4">
        <Typography variant="h6" className="!mb-3">React 实现映射（与单文件 demo 对照）</Typography>
        <div className="grid md:grid-cols-3 gap-3 text-[12px]">
          <Paper elevation={0} className="p-4 !rounded-xl border border-slate-700/25">
            <div className="text-flowOut font-semibold mb-2">组件拆分</div>
            <div className="font-mono leading-relaxed text-slate-400">
              App (useReducer)<br />
              ├ StatsBar<br />
              ├ Toolbar / QuickLocate<br />
              ├ GraphCanvas<br />
              └ EdgeEditor / StateInspector
            </div>
          </Paper>
          <Paper elevation={0} className="p-4 !rounded-xl border border-slate-700/25">
            <div className="text-flowBoth font-semibold mb-2">状态设计</div>
            state 只存 edges / focusNodeId / selectedEdgeId / hoverNodeId / log / version；
            adjacency、edgeMap、visibleNodes / visibleEdges、degrees 全部用 useMemo 派生，删边后聚焦视图自动同步。
          </Paper>
          <Paper elevation={0} className="p-4 !rounded-xl border border-slate-700/25">
            <div className="text-key font-semibold mb-2">事件与样式</div>
            原生 onclick → dispatch(FOCUS_NODE / SELECT_EDGE / UPDATE_EDGE / DELETE_EDGE / EXIT_FOCUS)；
            .is-hidden → 派生可见集合；颜色 token 在 tailwind.config.js 与 theme.js 两处同源。
          </Paper>
        </div>
      </Box>
    </div>
  );
}
