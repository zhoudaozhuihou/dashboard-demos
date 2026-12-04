import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dataPath = path.join(root, "public/data/flows.json");
const raw = fs.readFileSync(dataPath, "utf8");
const data = JSON.parse(raw);

const forbidden = [
  "送报",
  "汇丰",
  "花旗",
  "HSBC",
  "Citi",
  "CITI",
  "OntoBricks",
  "Databricks",
  "Auto Ontology",
  "Snowflake",
];
const hits = forbidden.filter((w) => raw.includes(w));

const nodes = data.nodes || [];
const edges = data.edges || [];
const ids = nodes.map((n) => n.id);
const uniqueIds = new Set(ids);
const hub = nodes.filter((n) => n.side === "hub");
const china = hub.filter((n) => n.mark === "china");
const onshore = hub.filter((n) => n.mark === "onshore");
const foreign = nodes.filter((n) => n.side === "foreign");
const dual = foreign.filter((n) => n.role === "dual");
const inbound = edges.filter((e) => e.dir === "in");
const outbound = edges.filter((e) => e.dir === "out");
const groupCounts = {};
for (const n of foreign) groupCounts[n.group] = (groupCounts[n.group] || 0) + 1;

const expectedGroups = {
  NA: 150, WE: 120, OC: 90, CE: 120, SEA: 110, EA: 160, ME: 80, OT: 70,
};

const issues = [];
if (hits.length) issues.push(`禁止词：${hits.join(", ")}`);
if (!data.disclaimer || !String(data.disclaimer).includes("示例数据")) {
  issues.push("缺少 disclaimer 或未标明示例数据");
}
if (data.seed !== 20261204) issues.push(`种子不是 20261204：${data.seed}`);
if (nodes.length !== 1200) issues.push(`节点 ${nodes.length} ≠ 1200`);
if (uniqueIds.size !== nodes.length) issues.push(`节点 id 不唯一：${uniqueIds.size}/${nodes.length}`);
if (hub.length !== 300) issues.push(`中枢 ${hub.length} ≠ 300`);
if (china.length !== 74) issues.push(`china ${china.length} ≠ 74`);
if (onshore.length !== 226) issues.push(`onshore ${onshore.length} ≠ 226`);
if (foreign.length !== 900) issues.push(`外侧 ${foreign.length} ≠ 900`);
if (edges.length !== 3200) issues.push(`边 ${edges.length} ≠ 3200`);
if (inbound.length !== 1622) issues.push(`入境 ${inbound.length} ≠ 1622`);
if (outbound.length !== 1578) issues.push(`出境 ${outbound.length} ≠ 1578`);
if (dual.length !== 207) issues.push(`双向外侧 ${dual.length} ≠ 207`);
for (const [id, n] of Object.entries(expectedGroups)) {
  if ((groupCounts[id] || 0) !== n) issues.push(`组 ${id} ${groupCounts[id] || 0} ≠ ${n}`);
}

const nodeById = Object.fromEntries(nodes.map((n) => [n.id, n]));
const missingEnds = [];
const missingMeta = [];
for (const e of edges) {
  if (!nodeById[e.u] || !nodeById[e.d]) missingEnds.push(e.id);
  const m = e.meta || {};
  if (!m.dataClass || !m.freq || m.volume == null || !m.dir || !m.dirLabel || !m.fromName || !m.toName || !e.id) {
    missingMeta.push(e.id);
  }
}
if (missingEnds.length) issues.push(`边端点缺失 ${missingEnds.length} 条`);
if (missingMeta.length) issues.push(`边 metadata 不齐 ${missingMeta.length} 条`);

// 双向不拆点：同一外侧项目不会因角色拆成两个 id
const nameCount = {};
for (const n of foreign) nameCount[n.name] = (nameCount[n.name] || 0) + 1;
const split = Object.entries(nameCount).filter(([, c]) => c > 1);
if (split.length) issues.push(`外侧项目名称重复（疑似拆点）：${split.length}`);

const dualSplit = dual.filter((n) => foreign.some((o) => o !== n && o.name.replace(/对端|上游|下游/g, "") === n.name.replace(/对端|上游|下游/g, "") && o.id !== n.id && o.group === n.group && o.id.split("-")[0] === n.id.split("-")[0] && o.id.slice(0, n.id.length - 3) !== n.id.slice(0, n.id.length - 3)));
void dualSplit;

// Every dual must appear as both in and out
const hasIn = new Set(inbound.map((e) => e.u));
const hasOut = new Set(outbound.map((e) => e.d));
const dualMissingDir = dual.filter((n) => !hasIn.has(n.id) || !hasOut.has(n.id));
if (dualMissingDir.length) issues.push(`双向节点缺一侧边：${dualMissingDir.map((n) => n.id).join(",")}`);

const report = {
  file: dataPath,
  seed: data.seed,
  nodes: nodes.length,
  uniqueNodes: uniqueIds.size,
  hub: hub.length,
  china: china.length,
  onshore: onshore.length,
  foreign: foreign.length,
  groups: groupCounts,
  edges: edges.length,
  inbound: inbound.length,
  outbound: outbound.length,
  dualForeign: dual.length,
  presetPath: data.presetPath,
  disclaimer: data.disclaimer,
  forbiddenHits: hits,
  missingMeta: missingMeta.length,
};

console.log(JSON.stringify(report, null, 2));
if (issues.length) {
  console.error("VERIFY FAIL:\n" + issues.map((i) => `- ${i}`).join("\n"));
  process.exit(1);
}
console.log("VERIFY OK");
