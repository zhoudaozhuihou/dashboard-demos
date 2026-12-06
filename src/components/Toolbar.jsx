import { useState } from 'react';
import { Box, Button, Chip, TextField } from '@mui/material';

export default function Toolbar({ focusNodeId, focusLabel, onExit, onReset }) {
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b border-slate-700/30 bg-slate-900/30">
      <span className="text-[11px] uppercase tracking-wider text-slate-500">当前状态</span>
      <Chip
        size="small"
        label={focusNodeId ? '聚焦态' : '全图模式'}
        color={focusNodeId ? 'primary' : 'default'}
        variant={focusNodeId ? 'filled' : 'outlined'}
      />
      {focusLabel && <span className="text-[11px] text-slate-400 truncate max-w-[260px]">{focusLabel}</span>}
      <Box className="flex-1" />
      <Button size="small" disabled={!focusNodeId} onClick={onExit}>退出聚焦 · 恢复全图</Button>
      <Button size="small" color="secondary" variant="outlined" onClick={onReset}>重置数据</Button>
    </div>
  );
}

export function QuickLocate({ onPickHub, onPickRandomChina, onPickRandomAbroad, onSearch }) {
  const [query, setQuery] = useState('');
  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-2.5 border-b border-slate-700/30">
      <span className="text-[11px] text-slate-500">快速定位（1000 点）：</span>
      <Button size="small" variant="outlined" onClick={onPickHub}>聚焦连接度最高 China 节点</Button>
      <Button size="small" variant="outlined" onClick={onPickRandomChina}>随机 China</Button>
      <Button size="small" variant="outlined" onClick={onPickRandomAbroad}>随机境外</Button>
      <TextField
        size="small"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && query.trim()) onSearch(query.trim()); }}
        placeholder="输入 ID，如 cn-007 / us-042"
        sx={{ width: 210, '& .MuiInputBase-input': { fontSize: 12 } }}
      />
      <Button size="small" onClick={() => query.trim() && onSearch(query.trim())}>按 ID 聚焦</Button>
    </div>
  );
}
