/**
 * 与设计稿 HTML 同一套示例数据生成逻辑（种子 20261204）。
 * 请勿改写随机过程，否则规模与预置通路会对不上。
 */
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DATA_SEED = 20261204;
const TYPES = [
  { id: "clear", name: "清算与结算", short: "清算", color: "#C9A227" },
  { id: "pay", name: "跨境支付与报文", short: "报文", color: "#6B93C0" },
  { id: "trade", name: "贸易与融资", short: "贸易", color: "#4E79A7" },
  { id: "reg", name: "监管报送", short: "报送", color: "#8C6D31" },
  { id: "aml", name: "反洗钱与合规", short: "反洗钱", color: "#9B6B9E" },
  { id: "cust", name: "客户与资金", short: "资金", color: "#2E8B84" },
  { id: "risk", name: "风险与营运", short: "风险", color: "#7A8B9C" }
];
const TYPE = Object.fromEntries(TYPES.map((t) => [t.id, t]));

const DATA_CLASSES = [
  { id: "msg", name: "支付报文" },
  { id: "settle", name: "清算明细" },
  { id: "regfile", name: "报送文件" },
  { id: "cust", name: "客户主数据" },
  { id: "risk", name: "风控指标" },
  { id: "recon", name: "对账文件" },
  { id: "trade", name: "贸易单证" }
];
const FREQS = ["实时", "小时批", "日批", "周批"];

const HUB = { x: 500, y: 340, rx: 198, ry: 148, rot: -8 };

const GROUPS = [
  { id: "NA", name: "北美走廊", n: 150, pol: "up", x: 500, y: 56, rx: 112, ry: 38, rot: -2, roles: { up: 110, dual: 25, down: 15 } },
  { id: "WE", name: "西欧走廊", n: 120, pol: "up", x: 248, y: 100, rx: 90, ry: 36, rot: 10, roles: { up: 88, dual: 20, down: 12 } },
  { id: "OC", name: "大洋洲走廊", n: 90, pol: "up", x: 758, y: 100, rx: 80, ry: 34, rot: -10, roles: { up: 68, dual: 12, down: 10 } },
  { id: "CE", name: "中欧走廊", n: 120, pol: "dual", x: 92, y: 332, rx: 70, ry: 54, rot: -14, roles: { up: 30, dual: 60, down: 30 } },
  { id: "SEA", name: "东南亚走廊", n: 110, pol: "dual", x: 908, y: 332, rx: 68, ry: 52, rot: 14, roles: { up: 28, dual: 54, down: 28 } },
  { id: "EA", name: "东亚走廊", n: 160, pol: "down", x: 500, y: 624, rx: 118, ry: 36, rot: 2, roles: { up: 20, dual: 20, down: 120 } },
  { id: "ME", name: "海湾走廊", n: 80, pol: "down", x: 228, y: 588, rx: 72, ry: 32, rot: 8, roles: { up: 10, dual: 8, down: 62 } },
  { id: "OT", name: "其他跨境走廊", n: 70, pol: "down", x: 778, y: 588, rx: 70, ry: 32, rot: -8, roles: { up: 8, dual: 8, down: 54 } }
];
const GR = Object.fromEntries(GROUPS.map((g) => [g.id, g]));

const MARK = {
  china: { id: "china", label: "china", note: "示例标记", fill: "#e0b43a", stroke: "#f3d67a", text: "#f7e3a1" },
  onshore: { id: "onshore", label: "onshore", note: "示例标记", fill: "#5b7c9a", stroke: "#9eb6c9", text: "#c5d6e4" }
};

function skewedVol(rand) {
  const u = Math.max(1e-6, rand());
  const v = u * u;
  if (v > 0.82) return 3;
  if (v > 0.42) return 2;
  return 1;
}

function packInEllipse(cx, cy, rx, ry, rot, i, n, rand) {
  const ang = i * 2.399963 + rand() * 0.45;
  const rad = Math.sqrt((i + 0.7) / n) * 0.94;
  const jx = (rand() - 0.5) * 0.14;
  const jy = (rand() - 0.5) * 0.14;
  const lx = Math.cos(ang) * (rad + jx) * rx;
  const ly = Math.sin(ang) * (rad + jy) * ry;
  const radR = rot * Math.PI / 180;
  const cs = Math.cos(radR), sn = Math.sin(radR);
  return { x: cx + lx * cs - ly * sn, y: cy + lx * sn + ly * cs };
}

function generateDataset() {
  const rand = mulberry32(DATA_SEED);
  const nodes = [];

  const markBag = [];
  for (let i = 0; i < 74; i++) markBag.push("china");
  for (let i = 0; i < 226; i++) markBag.push("onshore");
  for (let i = markBag.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const t = markBag[i]; markBag[i] = markBag[j]; markBag[j] = t;
  }

  let chinaN = 0, onshoreN = 0;
  for (let i = 0; i < 300; i++) {
    const p = packInEllipse(HUB.x, HUB.y, HUB.rx, HUB.ry, HUB.rot, i, 300, rand);
    const mark = markBag[i];
    if (mark === "china") chinaN++; else onshoreN++;
    const num = mark === "china"
      ? "CH-" + String(chinaN).padStart(3, "0")
      : "ON-" + String(onshoreN).padStart(3, "0");
    nodes.push({
      id: num,
      name: "中枢项目 " + num,
      side: "hub",
      mark: mark,
      group: null,
      type: TYPES[i % TYPES.length].id,
      role: "hub",
      vol: skewedVol(rand),
      x: p.x,
      y: p.y
    });
  }

  GROUPS.forEach(function (g) {
    const bag = [];
    for (let k = 0; k < g.roles.up; k++) bag.push("up");
    for (let k = 0; k < g.roles.dual; k++) bag.push("dual");
    for (let k = 0; k < g.roles.down; k++) bag.push("down");
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = bag[i]; bag[i] = bag[j]; bag[j] = t;
    }
    let upN = 0, downN = 0, dualN = 0;
    for (let i = 0; i < g.n; i++) {
      const p = packInEllipse(g.x, g.y, g.rx, g.ry, g.rot, i, g.n, rand);
      const role = bag[i];
      const mid = role === "up" ? "上游" : role === "down" ? "下游" : "对端";
      const prefix = role === "up" ? "U" : role === "down" ? "D" : "B";
      let seq;
      if (role === "up") { upN++; seq = upN; }
      else if (role === "down") { downN++; seq = downN; }
      else { dualN++; seq = dualN; }
      const num = String(seq).padStart(3, "0");
      nodes.push({
        id: g.id + "-" + prefix + num,
        name: g.name + mid + "项目 " + prefix + num,
        side: "foreign",
        mark: null,
        group: g.id,
        type: TYPES[i % TYPES.length].id,
        role: role,
        vol: skewedVol(rand),
        x: p.x,
        y: p.y
      });
    }
  });

  const hub = nodes.filter((n) => n.side === "hub");
  const foreign = nodes.filter((n) => n.side === "foreign");
  const foreignByRole = { up: [], down: [], dual: [] };
  foreign.forEach((n) => foreignByRole[n.role].push(n));

  function pickWeighted(rand) {
    const r = rand();
    if (r < 0.28) return foreignByRole.dual[Math.floor(rand() * foreignByRole.dual.length)];
    if (r < 0.64) return foreignByRole.up[Math.floor(rand() * foreignByRole.up.length)];
    return foreignByRole.down[Math.floor(rand() * foreignByRole.down.length)];
  }

  const pairSet = new Set();
  const pairs = [];
  function addPair(h, fr) {
    const key = h.id + "|" + fr.id;
    if (pairSet.has(key)) return false;
    pairSet.add(key);
    pairs.push({ h: h, fr: fr });
    return true;
  }

  hub.forEach(function (h) {
    const u = rand();
    let deg = 5 + Math.floor(u * u * 12);
    if (h.vol === 3) deg += 3;
    if (h.vol === 1) deg = Math.max(3, deg - 2);
    deg = Math.max(3, Math.min(18, deg));
    let guard = 0;
    while (pairs.filter((p) => p.h === h).length < deg && guard < deg * 8) {
      guard++;
      addPair(h, pickWeighted(rand));
    }
  });
  foreignByRole.dual.forEach(function (fr) {
    if (!pairs.some((p) => p.fr === fr)) addPair(hub[Math.floor(rand() * hub.length)], fr);
  });
  const TARGET_PAIRS = 2783;
  let guard = 0;
  while (pairs.length < TARGET_PAIRS && guard < 20000) {
    guard++;
    addPair(hub[Math.floor(rand() * hub.length)], pickWeighted(rand));
  }

  const edges = [];
  function metaFor(u, d, dir, vol, rand) {
    const dc = DATA_CLASSES[Math.floor(rand() * DATA_CLASSES.length)];
    const freq = FREQS[Math.floor(rand() * FREQS.length)];
    return {
      dataClass: dc.name,
      volume: vol,
      freq: freq,
      dir: dir,
      dirLabel: dir === "in" ? "入境（外侧 → 中枢）" : "出境（中枢 → 外侧）",
      fromId: u.id,
      toId: d.id,
      fromName: u.name,
      toName: d.name
    };
  }
  function pushEdge(u, d, vol, dir) {
    const e = {
      id: "e" + edges.length,
      u: u.id,
      d: d.id,
      w: vol,
      dir: dir,
      meta: metaFor(u, d, dir, vol, rand)
    };
    edges.push(e);
    return e;
  }

  pairs.forEach(function (p) {
    const vol = Math.max(p.h.vol, p.fr.vol);
    if (p.fr.role === "up") {
      pushEdge(p.fr, p.h, vol, "in");
    } else if (p.fr.role === "down") {
      pushEdge(p.h, p.fr, vol, "out");
    } else {
      const both = rand() < 0.58;
      if (both) {
        pushEdge(p.fr, p.h, vol, "in");
        pushEdge(p.h, p.fr, vol, "out");
      } else if (rand() < 0.5) pushEdge(p.fr, p.h, vol, "in");
      else pushEdge(p.h, p.fr, vol, "out");
    }
  });

  const hasIn = new Set(), hasOut = new Set();
  edges.forEach(function (e) {
    if (e.dir === "in") hasIn.add(e.u);
    else hasOut.add(e.d);
  });
  foreignByRole.dual.forEach(function (fr) {
    if (!hasIn.has(fr.id)) {
      const h = hub[Math.floor(rand() * hub.length)];
      pushEdge(fr, h, Math.max(fr.vol, h.vol), "in");
    }
    if (!hasOut.has(fr.id)) {
      const h = hub[Math.floor(rand() * hub.length)];
      pushEdge(h, fr, Math.max(fr.vol, h.vol), "out");
    }
  });

  const TARGET_EDGES = 3200;
  const protectedIds = new Set();
  const seenIn = new Set(), seenOut = new Set();
  edges.forEach(function (e) {
    if (e.dir === "in" && foreignByRole.dual.some(function (n) { return n.id === e.u; })) {
      if (!seenIn.has(e.u)) { seenIn.add(e.u); protectedIds.add(e.id); }
    }
    if (e.dir === "out" && foreignByRole.dual.some(function (n) { return n.id === e.d; })) {
      if (!seenOut.has(e.d)) { seenOut.add(e.d); protectedIds.add(e.id); }
    }
  });
  if (edges.length > TARGET_EDGES) {
    const pairCount = {};
    edges.forEach(function (e) {
      const a = e.u < e.d ? e.u + "|" + e.d : e.d + "|" + e.u;
      pairCount[a] = (pairCount[a] || 0) + 1;
    });
    const droppable = edges.filter(function (e) {
      if (protectedIds.has(e.id)) return false;
      const a = e.u < e.d ? e.u + "|" + e.d : e.d + "|" + e.u;
      return pairCount[a] >= 2;
    });
    while (edges.length > TARGET_EDGES && droppable.length) {
      const idx = Math.floor(rand() * droppable.length);
      const e = droppable.splice(idx, 1)[0];
      const pos = edges.indexOf(e);
      if (pos >= 0) edges.splice(pos, 1);
    }
  }
  if (edges.length < TARGET_EDGES) {
    let g2 = 0;
    while (edges.length < TARGET_EDGES && g2 < 8000) {
      g2++;
      const h = hub[Math.floor(rand() * hub.length)];
      const fr = pickWeighted(rand);
      const existsSame = edges.some(function (e) {
        return (e.dir === "in" && e.u === fr.id && e.d === h.id) ||
          (e.dir === "out" && e.u === h.id && e.d === fr.id);
      });
      if (existsSame) continue;
      if (fr.role === "up" || (fr.role === "dual" && rand() < 0.5)) pushEdge(fr, h, Math.max(fr.vol, h.vol), "in");
      else pushEdge(h, fr, Math.max(fr.vol, h.vol), "out");
    }
  }

  const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));

  const corridorsMap = {};
  edges.forEach(function (e) {
    const u = nodeById[e.u], d = nodeById[e.d];
    const fr = u.side === "foreign" ? u : d;
    const key = fr.group + "|" + e.dir;
    if (!corridorsMap[key]) corridorsMap[key] = { group: fr.group, dir: e.dir, w: 0, count: 0, vol: 0, sample: e };
    corridorsMap[key].count++;
    corridorsMap[key].vol += e.w;
  });
  const corridors = Object.values(corridorsMap).map(function (c) {
    const avg = c.vol / c.count;
    c.w = c.count >= 80 || avg >= 2.6 ? 3 : c.count >= 30 ? 2 : 1;
    c.meta = {
      dataClass: "聚合走廊（多条跨境边）",
      volume: c.w,
      freq: "示例合计 " + c.count + " 条边",
      dir: c.dir,
      dirLabel: c.dir === "in" ? "入境（外侧 → 中枢）" : "出境（中枢 → 外侧）",
      fromName: c.dir === "in" ? GR[c.group].name : "中枢区域",
      toName: c.dir === "in" ? "中枢区域" : GR[c.group].name
    };
    return c;
  });

  let preset = null;
  const naUps = foreign.filter((n) => n.group === "NA" && n.role === "up");
  const eaDowns = foreign.filter((n) => n.group === "EA" && n.role === "down");
  const chinaHubs = hub.filter((n) => n.mark === "china");
  outer:
  for (let i = 0; i < naUps.length; i++) {
    const a = naUps[i];
    for (let j = 0; j < chinaHubs.length; j++) {
      const h = chinaHubs[j];
      if (!edges.some((e) => e.u === a.id && e.d === h.id)) continue;
      for (let k = 0; k < eaDowns.length; k++) {
        const b = eaDowns[k];
        if (edges.some((e) => e.u === h.id && e.d === b.id)) {
          preset = [a.id, h.id, b.id];
          break outer;
        }
      }
    }
  }

  return {
    seed: DATA_SEED,
    nodes: nodes,
    nodeById: nodeById,
    edges: edges,
    hub: hub,
    foreign: foreign,
    corridors: corridors,
    presetPath: preset,
    counts: {
      nodes: nodes.length,
      hub: hub.length,
      china: hub.filter((n) => n.mark === "china").length,
      onshore: hub.filter((n) => n.mark === "onshore").length,
      foreign: foreign.length,
      groups: GROUPS.length,
      edges: edges.length,
      inbound: edges.filter((e) => e.dir === "in").length,
      outbound: edges.filter((e) => e.dir === "out").length,
      dualForeign: foreign.filter((n) => n.role === "dual").length,
      pairs: pairs.length
    }
  };
}


export {
  mulberry32,
  DATA_SEED,
  TYPES,
  TYPE,
  DATA_CLASSES,
  FREQS,
  HUB,
  GROUPS,
  GR,
  MARK,
  skewedVol,
  packInEllipse,
  generateDataset,
};
