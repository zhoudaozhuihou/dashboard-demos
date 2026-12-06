import { Paper } from '@mui/material';

const items = (counts) => [
  { label: '总节点', value: counts.nodes, color: '', key: 'nodes' },
  { label: 'China 锚点', value: counts.china, color: 'text-china', key: 'china' },
  { label: '境外节点', value: counts.abroad, color: '', key: 'abroad' },
  { label: '总边数', value: counts.edges, color: '', key: 'edges' },
  { label: '流入 China', value: counts.in, color: 'text-flowIn', key: 'in' },
  { label: '流出 China', value: counts.out, color: 'text-flowOut', key: 'out' },
  { label: '双向关系', value: counts.both, color: 'text-flowBoth', key: 'both' },
  { label: '强关联边', value: counts.key, color: 'text-key', key: 'key' },
  { label: '当前可见边', value: counts.visible, color: '', key: 'visible' },
  { label: '最大连接度', value: counts.maxDegree, color: '', key: 'maxDegree' }
];

export default function StatsBar({ counts }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2 pt-4">
      {items(counts).map((it) => (
        <Paper key={it.key} elevation={0} className="px-3 py-2 border border-slate-700/25 !rounded-xl">
          <div className={`font-mono text-lg leading-tight ${it.color}`}>{it.value.toLocaleString()}</div>
          <div className="text-[10px] text-slate-500">{it.label}</div>
        </Paper>
      ))}
    </div>
  );
}
