import { Paper, Typography } from '@mui/material';

function KV({ k, v }) {
  return (
    <div className="flex justify-between gap-3 text-[11px] py-1 border-b border-slate-700/20">
      <span className="text-slate-500 font-mono">{k}</span>
      <span className="text-slate-200 font-mono truncate max-w-[180px]">{v}</span>
    </div>
  );
}

export default function StateInspector({ state, visibleNodes, visibleEdges, degrees }) {
  const snapshot = {
    focusNodeId: state.focusNodeId,
    selectedEdgeId: state.selectedEdgeId,
    hoverNodeId: state.hoverNodeId,
    edges: state.edges.length,
    visibleNodes: visibleNodes.length,
    visibleEdges: visibleEdges.length,
    neighbors: Math.max(0, visibleNodes.length - 1)
  };
  const preview = (arr) => arr.slice(0, 10).map((x) => x.id).join(', ') + (arr.length > 10 ? ' …' : '');

  return (
    <div className="space-y-4">
      <Paper elevation={0} className="p-4 border border-slate-700/25 !rounded-xl">
        <Typography variant="subtitle2" className="!mb-2">聚焦信息</Typography>
        <KV k="focusNodeId" v={String(state.focusNodeId)} />
        <KV k="selectedEdgeId" v={String(state.selectedEdgeId)} />
        <KV k="可见节点" v={visibleNodes.length.toLocaleString()} />
        <KV k="可见边" v={visibleEdges.length.toLocaleString()} />
        <KV k="一跳邻居" v={Math.max(0, visibleNodes.length - 1).toLocaleString()} />
        <KV k="总边数" v={state.edges.length.toLocaleString()} />
      </Paper>

      <Paper elevation={0} className="p-4 border border-slate-700/25 !rounded-xl">
        <Typography variant="subtitle2" className="!mb-2">状态快照（派生集合只列前 10 项）</Typography>
        <pre className="!m-0 !bg-slate-950/70 !border !border-slate-700/30 !rounded-lg !p-3 !text-[10.5px] !leading-relaxed !text-slate-300 !overflow-auto !max-h-48">
{JSON.stringify(snapshot, null, 2)}
{'\n'}visibleNodes: [{preview(visibleNodes)}]
{'\n'}visibleEdges: [{preview(visibleEdges)}]
        </pre>
      </Paper>

      <Paper elevation={0} className="p-4 border border-slate-700/25 !rounded-xl">
        <Typography variant="subtitle2" className="!mb-2">变更日志</Typography>
        <div className="text-[11px]">
          {state.log.length === 0 && <div className="text-slate-600">暂无操作</div>}
          {state.log.map((l, i) => (
            <div key={i} className="py-1 border-b border-slate-700/20">
              <span className="text-flowOut font-mono">{l.t}</span>
              <span className="text-slate-300 mx-2">{l.action}</span>
              <span className="text-slate-500">{l.detail}</span>
            </div>
          ))}
        </div>
      </Paper>
    </div>
  );
}
