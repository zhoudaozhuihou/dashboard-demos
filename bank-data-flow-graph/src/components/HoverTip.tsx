import type { ReactNode, RefObject } from "react";
import { GR, TYPE } from "../graph/constants";
import { neighborUnique } from "../graph/neighbors";
import { roleLabel } from "../graph/style";
import type { HoverPayload, IndexedDataset, ScreenPoint } from "../types";

interface Props {
  data: IndexedDataset;
  payload: HoverPayload | null;
  point: ScreenPoint | null;
  stageRef: RefObject<HTMLElement | null>;
}

function Tag({ cls, children }: { cls: string; children: ReactNode }) {
  return <span className={`tag ${cls}`}>{children}</span>;
}

export default function HoverTip({ data, payload, point, stageRef }: Props) {
  if (!payload || !point || !stageRef.current) return null;
  const r = stageRef.current.getBoundingClientRect();
  let left = point.cx - r.left + 16;
  let top = point.cy - r.top + 16;
  // rough clamp before measure; CSS max-width is 280
  if (left + 280 > r.width) left = point.cx - r.left - 250;
  if (top + 160 > r.height) top = point.cy - r.top - 140;
  if (left < 8) left = 8;
  if (top < 8) top = 8;

  return (
    <div className="graph-tooltip" style={{ left, top }} role="tooltip" data-testid="graph-tooltip">
      <TipBody data={data} payload={payload} />
    </div>
  );
}

function TipBody({ data, payload }: { data: IndexedDataset; payload: HoverPayload }) {
  if (payload.kind === "node" && payload.node) {
    const n = payload.node;
    const nb = neighborUnique(data, n.id);
    const inn = nb.filter((x) => x.inn).length;
    const out = nb.filter((x) => x.out).length;
    return (
      <>
        <div className="tip-name">{n.name}</div>
        {n.side === "hub" ? (
          <div className="tip-row">
            <Tag cls={n.mark === "china" ? "tag-china" : "tag-onshore"}>{n.mark}</Tag>
            <span> 示例标记 · 位于中枢整组</span>
          </div>
        ) : (
          <>
            <div className="tip-row">
              <Tag cls={n.role === "up" ? "tag-up" : n.role === "down" ? "tag-down" : "tag-dual"}>
                {roleLabel(n)}
              </Tag>
            </div>
            <div className="tip-row">
              <em>外侧组</em> {n.group ? GR[n.group].name : ""}
            </div>
          </>
        )}
        <div className="tip-row">
          <em>类型字段</em> {TYPE[n.type]?.name ?? n.type} · <em>流量档</em> {n.vol}
        </div>
        <div className="tip-row">
          <em>对端概要</em> 独特对端 {nb.length}（入境 {inn}，出境 {out}）
        </div>
      </>
    );
  }
  if (payload.kind === "edge" && payload.edge) {
    const m = payload.edge.meta;
    return (
      <>
        <div className="tip-name">{m.dataClass}</div>
        <div className="tip-row">
          <Tag cls={payload.edge.dir === "in" ? "tag-china" : "tag-onshore"}>{m.dirLabel}</Tag>
        </div>
        <div className="tip-row">
          <em>示例频次</em> {m.freq} · <em>体量档</em> {m.volume}
        </div>
        <div className="tip-row">
          <em>起点</em> {m.fromName}
        </div>
        <div className="tip-row">
          <em>终点</em> {m.toName}
        </div>
        <div className="tip-row">
          <em>边 id</em> {payload.edge.id}（示例数据，非真实业务记录）
        </div>
      </>
    );
  }
  if (payload.kind === "corridor" && payload.corridor) {
    const c = payload.corridor;
    return (
      <>
        <div className="tip-name">{GR[c.group].name} 聚合走廊</div>
        <div className="tip-row">
          <Tag cls={c.dir === "in" ? "tag-china" : "tag-onshore"}>{c.meta.dirLabel}</Tag>
        </div>
        <div className="tip-row">
          <em>合计</em> {c.count} 条真实边 · 体量档示意 {c.w}
        </div>
        <div className="tip-row">
          <em>从</em> {c.meta.fromName} <em>到</em> {c.meta.toName}
        </div>
      </>
    );
  }
  if (payload.kind === "group" && payload.groupId) {
    const g = GR[payload.groupId];
    return (
      <>
        <div className="tip-name">{g.name}</div>
        <div className="tip-row">
          <em>外侧组</em> {g.n} 个项目（各点只出现一次）
        </div>
        <div className="tip-row">
          <em>极性</em> {g.pol === "up" ? "以入境为主" : g.pol === "down" ? "以出境为主" : "以双向为主（不拆点）"}
        </div>
      </>
    );
  }
  return (
    <>
      <div className="tip-name">中枢整组</div>
      <div className="tip-row">300 个项目作为一整组（china 74 / onshore 226，示例标记）。点击展开真实成员。</div>
    </>
  );
}
