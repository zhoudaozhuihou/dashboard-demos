export type FlowDir = "in" | "out";
export type NodeSide = "hub" | "foreign";
export type NodeRole = "hub" | "up" | "down" | "dual";
export type MarkId = "china" | "onshore";
export type SceneKind = "overview" | "hub" | "group" | "neighborhood" | "path";
export type ViewMode = "overview" | "density";

export interface GraphNode {
  id: string;
  name: string;
  side: NodeSide;
  mark: MarkId | null;
  group: string | null;
  type: string;
  role: NodeRole;
  vol: number;
  x: number;
  y: number;
}

export interface EdgeMeta {
  dataClass: string;
  volume: number;
  freq: string;
  dir: FlowDir;
  dirLabel: string;
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
}

export interface GraphEdge {
  id: string;
  u: string;
  d: string;
  w: number;
  dir: FlowDir;
  meta: EdgeMeta;
}

export interface CorridorMeta {
  dataClass: string;
  volume: number;
  freq: string;
  dir: FlowDir;
  dirLabel: string;
  fromName: string;
  toName: string;
}

export interface Corridor {
  group: string;
  dir: FlowDir;
  w: number;
  count: number;
  vol: number;
  meta: CorridorMeta;
}

export interface DatasetCounts {
  nodes: number;
  hub: number;
  china: number;
  onshore: number;
  foreign: number;
  groups: number;
  edges: number;
  inbound: number;
  outbound: number;
  dualForeign: number;
  pairs?: number;
}

export interface FlowDatasetFile {
  disclaimer: string;
  seed: number;
  counts: DatasetCounts;
  presetPath: string[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  corridors: Corridor[];
}

export interface IndexedDataset extends FlowDatasetFile {
  nodeById: Record<string, GraphNode>;
  degree: Record<string, number>;
  peekHubs: GraphNode[];
}

export interface Filters {
  mark: "all" | MarkId;
  group: "all" | string;
  flow: "all" | "in" | "out" | "dual";
  vol: "all" | "high" | "mid";
  type: "all" | string;
}

export const DEFAULT_FILTERS: Filters = {
  mark: "all",
  group: "all",
  flow: "all",
  vol: "all",
  type: "all",
};

export interface DrawCounts {
  kind: "density" | "overview" | "hub" | "group" | "neighborhood" | "path";
  nodes: number;
  edges: number;
  groups: number;
  corridors: number;
  hubs: number;
}

export interface NeighborItem {
  node: GraphNode;
  inn: boolean;
  out: boolean;
  edges: GraphEdge[];
}

export interface HoverPayload {
  kind: "node" | "edge" | "corridor" | "group" | "hubGroup";
  node?: GraphNode;
  edge?: GraphEdge;
  corridor?: Corridor;
  groupId?: string;
}

export interface ScreenPoint {
  x: number;
  y: number;
  cx: number;
  cy: number;
}

export interface GraphApi {
  ready: boolean;
  mode: ViewMode;
  scene: SceneKind;
  counts: DrawCounts | null;
  presetPath: string[];
  screenOfNode: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  screenOfEdge: (id: string) => { x: number; y: number; cx: number; cy: number } | null;
  selectNode: (id: string | null) => void;
  selectEdge: (id: string | null) => void;
  zoomTo: (x: number, y: number, k?: number) => void;
  fit: () => void;
}
