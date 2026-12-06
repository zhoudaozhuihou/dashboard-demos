// 确定性生成 1000 节点 / 10000 边，布局复刻原截图：
// 中心虚线圆 + 四向蜂巢六边形，节点按连接度分环 / 格位落点，且不互相覆盖。

export const SIZE = { W: 1000, H: 640, CX: 500, CY: 320, CHINA_R: 150, HEX_R: 6.5 };

export const COLORS = {
  in: '#F5B841',
  out: '#38BDF8',
  both: '#A78BFA',
  key: '#F472B6',
  china: '#34D399'
};

const DOMAINS = [
  { name: '支付结算', color: '#34D399' },
  { name: '风控合规', color: '#F472B6' },
  { name: '数据平台', color: '#22D3EE' },
  { name: '身份认证', color: '#A78BFA' },
  { name: '清算对账', color: '#FBBF24' }
];

const REGIONS = [
  { code: 'US', name: '美国', color: '#38BDF8' },
  { code: 'EU', name: '欧盟', color: '#A78BFA' },
  { code: 'SG', name: '新加坡', color: '#F5B841' },
  { code: 'JP', name: '日本', color: '#FBBF24' },
  { code: 'DE', name: '德国', color: '#818CF8' },
  { code: 'UK', name: '英国', color: '#94A3B8' },
  { code: 'AU', name: '澳大利亚', color: '#FB923C' },
  { code: 'CA', name: '加拿大', color: '#60A5FA' },
  { code: 'KR', name: '韩国', color: '#E879F9' }
];

const CN_A = ['跨境', '统一', '智能', '实时', '分布式', '开放', '聚合', '全域', '新一代', '高可用', '离线', '增量'];
const CN_B = ['支付网关', '对账平台', '风控引擎', '身份认证', '数据中台', '清算中心', '商户服务', '交易路由', '合规报送', '账户体系', '订单中心', '反欺诈', '额度管理', '报文转换', '结算总线'];
const CN_C = ['·华东', '·华北', '·华南', '·华中', '·西南', '-生产', '-灰度', '-集群A', '-集群B', ' v2', ' v3', ''];
const ORG = {
  US: ['Chase', 'Citi', 'Wells Fargo', 'JPMorgan', 'Stripe', 'Bank of America', 'PayPal', 'Capital One'],
  EU: ['Deutsche Bank', 'BNP Paribas', 'ING', 'Santander', 'UniCredit', 'Barclays', 'Societe Generale'],
  SG: ['DBS', 'OCBC', 'UOB', 'GrabPay', 'PayNow', 'Ant SG'],
  JP: ['MUFG', 'SMFG', 'Rakuten', 'Japan Post', 'SMBC'],
  DE: ['DKB', 'Commerzbank', 'Sparkasse', 'N26', 'Wirecard'],
  UK: ['HSBC', 'Lloyds', 'Revolut', 'Monzo', 'Barclays UK'],
  AU: ['CBA', 'Westpac', 'NAB', 'ANZ', 'Afterpay'],
  CA: ['RBC', 'TD Canada', 'Scotiabank', 'BMO', 'CIBC'],
  KR: ['Samsung Pay', 'Kakao Pay', 'KB Kookmin', 'Shinhan', 'Naver Pay']
};
const EN_B = ['Payments', 'Risk API', 'Settlement', 'Ledger', 'Gateway', 'Treasury', 'Clearing', 'Identity', 'Analytics', 'Core Banking', 'FX Service', 'Reporting'];
const EN_C = [' Hub', ' Gateway', ' v2', ' v3', '-Prod', '-Sandbox', ' Service', ' Engine', ''];
const EDGE_LABELS = [
  'api/v2/settle', 'TXN_BATCH_2601', 'daily_recon', '/risk/score', 'ISO20022_pacs.008',
  'auth_token', 'funds_transfer', 'statement_0417', 'callback_ack', 'batch_close',
  'credit_note', '支付指令', '清算文件', '风控评分', '对账明细', '状态回执',
  '心跳同步', '增量日志', '签名验签', 'limit_check'
];

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function zipfSampler(n, alpha, rnd) {
  const order = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const cum = [];
  let sum = 0;
  for (let k = 0; k < n; k++) { sum += 1 / Math.pow(k + 1, alpha); cum.push(sum); }
  return () => {
    const x = rnd() * sum;
    let lo = 0, hi = n - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < x) lo = m + 1; else hi = m; }
    return order[lo];
  };
}

export function buildGraph() {
  const rnd = mulberry32(20261206);
  const pickOne = (a) => a[Math.floor(rnd() * a.length)];
  const { W, H, CX, CY, CHINA_R, HEX_R } = SIZE;
  const DX = Math.sqrt(3) * HEX_R;
  const DY = 1.5 * HEX_R;

  const nodes = [], china = [], abroad = [], groups = [];

  // 蜂巢格位：保留拓扑，加入低频起伏、局部扰动和尺寸差
  function hexCells(cols, rows, ox, oy, phase) {
    const out = [];
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wave = Math.sin(c * 0.42 + phase) * 1.5 + Math.cos(r * 0.55 + phase) * 1.1;
      out.push({
        x: ox + c * DX + (r % 2) * DX / 2 + (rnd() - 0.5) * 2,
        y: oy + r * DY + wave + (rnd() - 0.5) * 2,
        hr: HEX_R * (0.86 + rnd() * 0.3)
      });
    }
    return out;
  }

  const ARMS = [
    { key: 'up', label: '上游 · EU / US', regions: ['EU', 'US'], cols: 20, rows: 10, ox: CX - 9.5 * DX, oy: 26, ly: 10 },
    { key: 'down', label: '下游 · SG / JP / AU', regions: ['SG', 'JP', 'AU'], cols: 25, rows: 12, ox: CX - 12 * DX, oy: 504, ly: 630 },
    { key: 'left', label: '左侧 · DE / UK', regions: ['DE', 'UK'], cols: 10, rows: 20, ox: 150, oy: CY - 9.5 * DY, ly: 210 },
    { key: 'right', label: '右侧 · CA / KR', regions: ['CA', 'KR'], cols: 10, rows: 20, ox: W - 150 - 9 * DX, oy: CY - 9.5 * DY, ly: 210 }
  ];
  const ARM_OF = {};
  ARMS.forEach((a) => a.regions.forEach((code) => { ARM_OF[code] = a.key; }));
  const cells = {};
  ARMS.forEach((a, ai) => {
    cells[a.key] = hexCells(a.cols, a.rows, a.ox, a.oy, ai * 1.7);
    a.cursor = 0;
    groups.push({ x: a.ox + (a.cols - 1) * DX / 2, y: a.ly, label: a.label, color: '#7C9CFF', type: 'abroad' });
  });
  groups.push({ x: CX, y: CY - CHINA_R - 11, label: 'China 核心域 · 100 个模拟节点', color: COLORS.china, type: 'china' });

  // 中心按连接度分环：枢纽靠近圆心，角度与半径带扰动
  const centerCells = [];
  const RINGS = [{ r: 0, n: 1 }, { r: 30, n: 8 }, { r: 56, n: 15 }, { r: 82, n: 22 }, { r: 108, n: 29 }, { r: 132, n: 25 }];
  RINGS.forEach((ring, ri) => {
    for (let k = 0; k < ring.n; k++) {
      const a = (k / ring.n) * Math.PI * 2 + (ri % 2 ? Math.PI / ring.n : 0) + (rnd() - 0.5) * 0.1;
      const rr = ring.r * Math.sqrt(0.96 + rnd() * 0.08);
      centerCells.push({
        x: CX + Math.cos(a) * rr + (rnd() - 0.5) * 2,
        y: CY + Math.sin(a) * rr + (rnd() - 0.5) * 2
      });
    }
  });

  DOMAINS.forEach((d, di) => {
    for (let j = 0; j < 20; j++) {
      const p = centerCells[di * 20 + j];
      const n = {
        id: 'cn-' + String(di * 20 + j).padStart(3, '0'),
        label: pickOne(CN_A) + pickOne(CN_B) + pickOne(CN_C) + ' ' + String(Math.floor(rnd() * 90) + 10),
        x: p.x, y: p.y, r: 3.2 + rnd() * 2.4,
        color: COLORS.china, kind: 'china', group: d.name,
        groupLabel: 'CN·' + d.name, domainIndex: di
      };
      nodes.push(n); china.push(n);
    }
  });

  REGIONS.forEach((g, gi) => {
    const key = ARM_OF[g.code], arm = ARMS.find((a) => a.key === key), slot = cells[key];
    for (let j = 0; j < 100; j++) {
      const p = slot[arm.cursor++];
      const n = {
        id: g.code.toLowerCase() + '-' + String(j).padStart(3, '0'),
        label: pickOne(ORG[g.code]) + ' ' + pickOne(EN_B) + pickOne(EN_C),
        x: p.x, y: p.y, r: 2 + rnd() * 1.9, hex: true, hr: p.hr,
        color: g.color, kind: 'abroad', group: g.name,
        groupLabel: g.code + '·' + g.name, regionIndex: gi
      };
      nodes.push(n); abroad.push(n);
    }
  });

  const edges = [], seen = new Set();
  const pickChina = zipfSampler(100, 0.82, rnd);
  const pickAbroad = zipfSampler(900, 0.58, rnd);
  const domainPick = DOMAINS.map((_, di) => {
    const idx = [];
    china.forEach((n, i) => { if (n.domainIndex === di) idx.push(i); });
    const s = zipfSampler(idx.length, 0.35, rnd);
    return () => idx[s()];
  });
  const regionalPick = REGIONS.map((_, gi) => {
    const idx = [];
    abroad.forEach((n, i) => { if (n.regionIndex === gi) idx.push(i); });
    const s = zipfSampler(idx.length, 0.7, rnd);
    return () => idx[s()];
  });
  const PREF = [
    [7, 2, 6, 1, 3, 4, 2, 1, 3],
    [8, 5, 1, 2, 4, 2, 1, 3, 7],
    [3, 7, 2, 5, 8, 2, 3, 4, 2],
    [2, 3, 9, 1, 2, 6, 1, 2, 5],
    [3, 5, 2, 8, 2, 3, 5, 7, 1]
  ];

  function addEdge(flow) {
    for (let guard = 0; guard < 20000; guard++) {
      let ci, ai;
      const mode = rnd();
      if (mode < 0.42) {
        const gi = Math.floor(rnd() * REGIONS.length);
        ai = regionalPick[gi]();
        ci = domainPick[Math.floor(rnd() * DOMAINS.length)]();
      } else if (mode < 0.74) {
        ci = pickChina();
        const w = PREF[china[ci].domainIndex], total = w.reduce((a, b) => a + b, 0);
        let x = rnd() * total, gi = 0;
        while (gi < w.length - 1 && (x -= w[gi]) > 0) gi++;
        ai = regionalPick[gi]();
      } else {
        ci = pickChina(); ai = pickAbroad();
      }
      const c = china[ci], a = abroad[ai], k = c.id + '|' + a.id;
      if (seen.has(k)) continue;
      seen.add(k);
      edges.push({
        id: 'e' + (edges.length + 1),
        source: flow === 'in' ? a.id : c.id,
        target: flow === 'in' ? c.id : a.id,
        flow,
        label: pickOne(EDGE_LABELS),
        color: flow === 'in' ? COLORS.in : flow === 'out' ? COLORS.out : COLORS.both,
        dash: 'solid',
        width: flow === 'both' ? 1.6 : 1.2,
        key: false
      });
      return;
    }
  }
  for (let i = 0; i < 4000; i++) addEdge('in');
  for (let i = 0; i < 4000; i++) addEdge('out');
  for (let i = 0; i < 2000; i++) addEdge('both');

  const DEG = new Map(nodes.map((n) => [n.id, 0]));
  edges.forEach((e) => {
    DEG.set(e.source, DEG.get(e.source) + 1);
    DEG.set(e.target, DEG.get(e.target) + 1);
  });

  // 中心格位按连接度重排：高连接度靠近圆心
  const degOrder = china.slice().sort((a, b) => DEG.get(b.id) - DEG.get(a.id));
  const slots = centerCells.slice().sort((a, b) =>
    Math.hypot(a.x - CX, a.y - CY) - Math.hypot(b.x - CX, b.y - CY));
  degOrder.forEach((n, i) => { n.x = slots[i].x; n.y = slots[i].y; });

  // 最近邻距离 -> 半径上限，保证任何视图下节点都不覆盖
  nodes.forEach((n) => { n.nn = Infinity; });
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i], b = nodes[j], d = Math.hypot(a.x - b.x, a.y - b.y);
    if (d < a.nn) a.nn = d;
    if (d < b.nn) b.nn = d;
  }
  const dmin = { china: Infinity, abroad: Infinity }, dmax = { china: 0, abroad: 0 };
  nodes.forEach((n) => {
    const d = DEG.get(n.id);
    if (d < dmin[n.kind]) dmin[n.kind] = d;
    if (d > dmax[n.kind]) dmax[n.kind] = d;
  });
  nodes.forEach((n) => {
    const t = (Math.log1p(DEG.get(n.id)) - Math.log1p(dmin[n.kind])) /
      ((Math.log1p(dmax[n.kind]) - Math.log1p(dmin[n.kind])) || 1);
    const want = n.kind === 'china' ? 3.1 + 4.6 * Math.sqrt(t) : 1.9 + 1.9 * Math.sqrt(t);
    n.r = Math.max(1.6, Math.min(want, n.nn / 2 - 0.8));
  });

  const bothIdx = edges.map((e, i) => (e.flow === 'both' ? i : -1)).filter((i) => i >= 0);
  for (let i = bothIdx.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [bothIdx[i], bothIdx[j]] = [bothIdx[j], bothIdx[i]];
  }
  bothIdx.slice(0, 40).forEach((i) => {
    edges[i].key = true;
    edges[i].color = COLORS.key;
    edges[i].width = 2.4;
  });

  return { nodes, china, abroad, edges, groups, nodeMap: new Map(nodes.map((n) => [n.id, n])) };
}
