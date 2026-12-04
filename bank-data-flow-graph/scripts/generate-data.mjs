/**
 * 生成设计稿同一套示例数据（种子 20261204）。
 * 运行：node scripts/generate-data.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { generateDataset } from "./generate-dataset.mjs";

const data = generateDataset();
const out = {
  disclaimer:
    "示例数据，非某家银行真实往来。项目、走廊分组、标记与业务量均为演示用途，不代表任何机构的实际跨境数据关系，亦未描述任何具体银行或真实项目。china 与 onshore 仅为示例标记，不是官方分类。",
  seed: data.seed,
  counts: data.counts,
  presetPath: data.presetPath,
  nodes: data.nodes,
  edges: data.edges,
  corridors: data.corridors,
};

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outPath = path.join(root, "public/data/flows.json");
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, JSON.stringify(out) + "\n", "utf8");
console.log("Wrote", outPath);
console.log(JSON.stringify(data.counts, null, 2));
console.log("presetPath", data.presetPath);
