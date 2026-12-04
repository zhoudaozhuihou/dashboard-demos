export const WORLD_W = 1000;
export const WORLD_H = 680;

export const HUB = { x: 500, y: 340, rx: 198, ry: 148, rot: -8 };

export const TYPES = [
  { id: "clear", name: "清算与结算", short: "清算", color: "#C9A227" },
  { id: "pay", name: "跨境支付与报文", short: "报文", color: "#6B93C0" },
  { id: "trade", name: "贸易与融资", short: "贸易", color: "#4E79A7" },
  { id: "reg", name: "监管报送", short: "报送", color: "#8C6D31" },
  { id: "aml", name: "反洗钱与合规", short: "反洗钱", color: "#9B6B9E" },
  { id: "cust", name: "客户与资金", short: "资金", color: "#2E8B84" },
  { id: "risk", name: "风险与营运", short: "风险", color: "#7A8B9C" },
] as const;

export const TYPE: Record<string, (typeof TYPES)[number]> = Object.fromEntries(
  TYPES.map((t) => [t.id, t]),
);

export const GROUPS = [
  { id: "NA", name: "北美走廊", n: 150, pol: "up" as const, x: 500, y: 56, rx: 112, ry: 38, rot: -2, roles: { up: 110, dual: 25, down: 15 } },
  { id: "WE", name: "西欧走廊", n: 120, pol: "up" as const, x: 248, y: 100, rx: 90, ry: 36, rot: 10, roles: { up: 88, dual: 20, down: 12 } },
  { id: "OC", name: "大洋洲走廊", n: 90, pol: "up" as const, x: 758, y: 100, rx: 80, ry: 34, rot: -10, roles: { up: 68, dual: 12, down: 10 } },
  { id: "CE", name: "中欧走廊", n: 120, pol: "dual" as const, x: 92, y: 332, rx: 70, ry: 54, rot: -14, roles: { up: 30, dual: 60, down: 30 } },
  { id: "SEA", name: "东南亚走廊", n: 110, pol: "dual" as const, x: 908, y: 332, rx: 68, ry: 52, rot: 14, roles: { up: 28, dual: 54, down: 28 } },
  { id: "EA", name: "东亚走廊", n: 160, pol: "down" as const, x: 500, y: 624, rx: 118, ry: 36, rot: 2, roles: { up: 20, dual: 20, down: 120 } },
  { id: "ME", name: "海湾走廊", n: 80, pol: "down" as const, x: 228, y: 588, rx: 72, ry: 32, rot: 8, roles: { up: 10, dual: 8, down: 62 } },
  { id: "OT", name: "其他跨境走廊", n: 70, pol: "down" as const, x: 778, y: 588, rx: 70, ry: 32, rot: -8, roles: { up: 8, dual: 8, down: 54 } },
] as const;

export type GroupDef = (typeof GROUPS)[number];

export const GR: Record<string, GroupDef> = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

export const MARK = {
  china: { id: "china", label: "china", note: "示例标记", fill: "#e0b43a", stroke: "#f3d67a", text: "#f7e3a1" },
  onshore: { id: "onshore", label: "onshore", note: "示例标记", fill: "#5b7c9a", stroke: "#9eb6c9", text: "#c5d6e4" },
} as const;

export const COLOR = {
  bg: "#0c1117",
  stage: "#101821",
  in: "#e0b43a",
  out: "#5ec4ee",
  inHi: "#f0d78a",
  outHi: "#c8eaf6",
  up: "#5dadb0",
  down: "#9a98c8",
  dual: "#c9b07a",
  selected: "#f0c14b",
  hover: "#8de0ff",
  text: "#e8eef4",
  muted: "#8b9aab",
};

export const EDGE_BUDGET = 220;
export const COUNTERPART_TOP = 48;
export const NEIGHBORHOOD_TOP = 24;
