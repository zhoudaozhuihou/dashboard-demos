import { Button, TextField } from "@mui/material";
import { GR, GROUPS, TYPE } from "../graph/constants";
import { neighborUnique } from "../graph/neighbors";
import type { GraphEdge, IndexedDataset, SceneKind, ViewMode } from "../types";

interface Props {
  data: IndexedDataset;
  mode: ViewMode;
  scene: SceneKind;
  focusGroup: string | null;
  selectedId: string | null;
  selectedEdge: GraphEdge | null;
  pathA: string;
  pathB: string;
  pathMsg: string;
  onPathA: (v: string) => void;
  onPathB: (v: string) => void;
  onFindPath: () => void;
  onPresetPath: () => void;
  onSelectNode: (id: string) => void;
  onDrillHub: () => void;
  onDrillGroup: (id: string) => void;
  onOpenNeighborhood: () => void;
}

export default function SidePanel(p: Props) {
  const sel = p.selectedId ? p.data.nodeById[p.selectedId] : null;
  const selEdge = p.selectedEdge;

  return (
    <aside className="side-panel" data-testid="side-panel">
      <div className="panel-title">规模（示例数据）</div>
      <div className="stat-grid" data-testid="stat-grid">
        <Stat k="中枢项目（假设）" v={String(p.data.counts.hub)} />
        <Stat k="标记 china" v={String(p.data.counts.china)} />
        <Stat k="标记 onshore" v={String(p.data.counts.onshore)} />
        <Stat k="外侧项目 / 组" v={`${p.data.counts.foreign} / ${p.data.counts.groups}`} />
        <Stat k="有向跨境边" v={String(p.data.counts.edges)} />
        <Stat k="入境 / 出境" v={`${p.data.counts.inbound} / ${p.data.counts.outbound}`} />
        <Stat k="双向外侧项目" v={String(p.data.counts.dualForeign)} />
      </div>

      <div className="panel-title">两点通路</div>
      <p className="note">在同一份数据上查找最短通路。预置示例：北美上游 → china 中枢 → 东亚下游。</p>
      <div className="flex flex-col gap-2 mb-2">
        <TextField size="small" label="起点 id 或名称" value={p.pathA} onChange={(e) => p.onPathA(e.target.value)} slotProps={{ htmlInput: { "data-testid": "path-a" } }} />
        <TextField size="small" label="终点 id 或名称" value={p.pathB} onChange={(e) => p.onPathB(e.target.value)} slotProps={{ htmlInput: { "data-testid": "path-b" } }} />
        <div className="flex gap-2">
          <Button size="small" variant="outlined" onClick={p.onFindPath} data-testid="find-path">
            查找通路
          </Button>
          <Button size="small" variant="contained" onClick={p.onPresetPath} data-testid="preset-path">
            预置示例通路
          </Button>
        </div>
        {p.pathMsg ? <p className="note">{p.pathMsg}</p> : null}
      </div>

      {selEdge && !sel ? (
        <div data-testid="edge-detail">
          <div className="panel-title">边 metadata（示例）</div>
          <p className="note">
            {selEdge.meta.dataClass} · {selEdge.meta.dirLabel}
          </p>
          <ul className="meta-list">
            <li>数据类型： {selEdge.meta.dataClass}</li>
            <li>频次： {selEdge.meta.freq}</li>
            <li>体量档： {selEdge.meta.volume}</li>
            <li>起点： {selEdge.meta.fromName}</li>
            <li>终点： {selEdge.meta.toName}</li>
            <li>边 id： {selEdge.id}</li>
            <li>方向： {selEdge.meta.dirLabel}</li>
          </ul>
          <div className="panel-title">端点项目</div>
          <ul className="item-list">
            {[selEdge.meta.fromId, selEdge.meta.toId].map((id) => {
              const n = p.data.nodeById[id];
              if (!n) return null;
              return (
                <li key={id}>
                  <button type="button" onClick={() => p.onSelectNode(n.id)}>
                    {n.name}
                    {n.mark ? ` · ${n.mark}` : ""}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      {sel ? (
        <div data-testid="node-detail">
          <div className="panel-title">{sel.name}</div>
          <p className="note">
            {sel.side === "hub" ? `中枢整组 · 标记 ${sel.mark}（示例标记）` : `${GR[sel.group || ""].name} · ${sel.role === "up" ? "上游（入境）" : sel.role === "down" ? "下游（出境）" : "双向（同一节点）"}`}
            {" · "}流量档 {sel.vol} · {TYPE[sel.type]?.name} · 独特对端 {neighborUnique(p.data, sel.id).length}
            。相关边已在图上突出，并带方向与示例 metadata。此项目来自全量 1,200 节点示例集。
          </p>
          {p.mode === "overview" ? (
            <Button size="small" variant="text" onClick={p.onOpenNeighborhood} data-testid="open-neighborhood">
              下钻该点邻域
            </Button>
          ) : null}
          <div className="panel-title">对端与相关边（双向只出现一次）</div>
          <NeighborList data={p.data} id={sel.id} onSelectNode={p.onSelectNode} />
        </div>
      ) : null}

      {!sel && !selEdge ? <DefaultList {...p} /> : null}
    </aside>
  );
}

function NeighborList({
  data,
  id,
  onSelectNode,
}: {
  data: IndexedDataset;
  id: string;
  onSelectNode: (id: string) => void;
}) {
  const nb = neighborUnique(data, id);
  return (
    <ul className="item-list" data-testid="neighbor-list">
      {nb.slice(0, 16).map((item) => {
        const tag = item.inn && item.out ? "入境+出境（同一节点）" : item.inn ? "入境" : "出境";
        const meta = item.edges[0] ? `${item.edges[0].meta.dataClass} · ${item.edges[0].meta.freq}` : "";
        return (
          <li key={item.node.id}>
            <button type="button" onClick={() => onSelectNode(item.node.id)}>
              {item.node.name} · {tag}
              {meta ? ` · ${meta}` : ""}
            </button>
          </li>
        );
      })}
      {nb.length > 16 ? <li>其余 {nb.length - 16} 个对端在邻域中按预算折起。</li> : null}
    </ul>
  );
}

function DefaultList(p: Props) {
  if (p.mode === "overview" && p.scene === "hub") {
    return (
      <>
        <div className="panel-title">中枢整组真实成员（china / onshore）</div>
        <ul className="item-list">
          {p.data.nodes
            .filter((n) => n.side === "hub")
            .map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => p.onSelectNode(n.id)}>
                  {n.name} · {n.mark}
                </button>
              </li>
            ))}
        </ul>
      </>
    );
  }
  if (p.mode === "overview" && p.scene === "group" && p.focusGroup) {
    return (
      <>
        <div className="panel-title">{GR[p.focusGroup].name} 的外侧项目（全部成员，各点一次）</div>
        <ul className="item-list">
          {p.data.nodes
            .filter((n) => n.side === "foreign" && n.group === p.focusGroup)
            .map((n) => (
              <li key={n.id}>
                <button type="button" onClick={() => p.onSelectNode(n.id)}>
                  {n.name} · {n.role === "up" ? "上游" : n.role === "down" ? "下游" : "双向"}
                </button>
              </li>
            ))}
        </ul>
      </>
    );
  }
  return (
    <>
      <div className="panel-title">中枢整组 / 外侧走廊</div>
      <ul className="item-list">
        <li>
          <button type="button" data-testid="list-drill-hub" onClick={p.onDrillHub}>
            中枢整组 · 300（china 74 / onshore 226）
          </button>
        </li>
        {GROUPS.map((g) => (
          <li key={g.id}>
            <button type="button" data-testid={`list-drill-group-${g.id}`} onClick={() => p.onDrillGroup(g.id)}>
              {g.name} · {g.n} 个项目
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="stat">
      <strong>{v}</strong>
      <span>{k}</span>
    </div>
  );
}
