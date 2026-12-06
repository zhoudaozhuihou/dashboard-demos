import {
  Box, Button, FormControl, InputLabel, MenuItem, Paper, Select,
  Slider, TextField, ToggleButton, ToggleButtonGroup, Typography
} from '@mui/material';

const COLORS = ['#F5B841', '#38BDF8', '#A78BFA', '#F472B6', '#34D399'];

export default function EdgeEditor({ edge, disabled, onChange, onDelete }) {
  return (
    <Paper elevation={0} className="p-4 border border-slate-700/25 !rounded-xl">
      <Typography variant="subtitle2" className="!mb-3">
        边编辑器 {disabled && <span className="text-slate-500 normal-case tracking-normal">（需先聚焦并选中边）</span>}
      </Typography>
      {!edge ? (
        <div className="text-[12px] text-slate-500 py-6 text-center">
          请点击一个节点进入聚焦状态，再点击一条边进行编辑。
        </div>
      ) : (
        <Box className="space-y-4">
          <div className="font-mono text-[11px] text-slate-500">{edge.id} · {edge.flow}</div>
          <TextField
            label="标签"
            size="small"
            fullWidth
            value={edge.label}
            onChange={(e) => onChange('label', e.target.value)}
            disabled={disabled}
          />
          <FormControl size="small" fullWidth>
            <InputLabel>颜色</InputLabel>
            <Select value={edge.color} label="颜色" onChange={(e) => onChange('color', e.target.value)} disabled={disabled}>
              {COLORS.map((c) => <MenuItem key={c} value={c}><span className="inline-block w-3 h-3 rounded-full mr-2" style={{ background: c }} />{c}</MenuItem>)}
            </Select>
          </FormControl>
          <div>
            <div className="text-[11px] text-slate-500 mb-1">线型</div>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={edge.dash}
              onChange={(_, v) => v && onChange('dash', v)}
              disabled={disabled}
            >
              <ToggleButton value="solid">实线</ToggleButton>
              <ToggleButton value="dashed">虚线</ToggleButton>
              <ToggleButton value="dotted">点线</ToggleButton>
            </ToggleButtonGroup>
          </div>
          <div>
            <div className="text-[11px] text-slate-500">粗细：{edge.width}</div>
            <Slider
              size="small"
              min={0.8}
              max={5}
              step={0.2}
              value={edge.width}
              onChange={(_, v) => onChange('width', v)}
              disabled={disabled}
            />
          </div>
          <Button fullWidth color="error" variant="outlined" size="small" onClick={onDelete} disabled={disabled}>
            删除这条边
          </Button>
        </Box>
      )}
    </Paper>
  );
}
