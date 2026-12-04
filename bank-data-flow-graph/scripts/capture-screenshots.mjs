import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "screenshots");
fs.mkdirSync(outDir, { recursive: true });

const PORT = Number(process.env.CAPTURE_PORT || 4173);
const BASE = `http://127.0.0.1:${PORT}/`;

function startPreview() {
  const viteBin = path.join(root, "node_modules/.bin/vite");
  const child = spawn(viteBin, ["preview", "--host", "127.0.0.1", "--port", String(PORT)], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env },
  });
  child.stdout.setEncoding("utf8");
  child.stderr.setEncoding("utf8");
  let log = "";
  child.stdout.on("data", (d) => { log += d; });
  child.stderr.on("data", (d) => { log += d; });
  return { child, getLog: () => log };
}

async function waitHttp(url, timeoutMs = 20000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(url);
      if (r.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error("preview not ready: " + url);
}

const pageerrors = [];
const consoleErrors = [];

async function ready(page) {
  await page.waitForSelector('[data-testid="disclaimer"]', { timeout: 30000 });
  await page.waitForFunction(() => window.__graph && window.__graph.ready, null, { timeout: 30000 });
  await page.waitForFunction(() => {
    const el = document.querySelector('[data-testid="draw-count"]');
    return el && el.textContent && !el.textContent.includes("计算中");
  }, null, { timeout: 30000 });
  await page.waitForTimeout(400);
}

async function shot(page, name) {
  const file = path.join(outDir, `${name}.png`);
  await page.screenshot({ path: file, fullPage: false });
  return file;
}

async function moveTo(page, loc) {
  if (!loc) throw new Error("no screen location");
  await page.mouse.move(loc.cx, loc.cy);
  await page.waitForTimeout(200);
}

const preview = startPreview();
let browser;
const shots = [];
let ok = true;
let notes = [];

try {
  await waitHttp(BASE);
  browser = await chromium.launch({
    executablePath: "/usr/bin/google-chrome",
    headless: true,
    args: ["--no-sandbox", "--disable-gpu"],
  });
  const page = await browser.newPage({
    viewport: { width: 1600, height: 1000 },
    deviceScaleFactor: 1,
  });
  page.on("pageerror", (err) => pageerrors.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });

  await page.goto(BASE, { waitUntil: "networkidle", timeout: 60000 });
  await ready(page);

  // 1 default overview
  const mode0 = await page.locator('[data-testid="mode-overview"]').getAttribute("aria-pressed");
  if (mode0 !== "true") {
    notes.push("default mode toggle was not pressed; clicking overview");
    await page.click('[data-testid="mode-overview"]');
    await ready(page);
  }
  shots.push({ name: "01-optimized-overview", file: await shot(page, "01-optimized-overview") });

  // 2 full density
  await page.click('[data-testid="mode-density"]');
  await page.waitForSelector('[data-testid="density-canvas"]');
  await ready(page);
  await page.waitForTimeout(600);
  const densCounts = await page.evaluate(() => window.__graph.counts);
  shots.push({ name: "02-full-density", file: await shot(page, "02-full-density"), counts: densCounts });

  // 3 zoom hub for china/onshore distinction
  await page.evaluate(() => window.__graph.zoomTo(500, 340, 3.4));
  await page.waitForTimeout(300);
  shots.push({ name: "03-hub-china-onshore", file: await shot(page, "03-hub-china-onshore") });
  await page.evaluate(() => window.__graph.fit());

  // 4 drill hub (overview)
  await page.click('[data-testid="mode-overview"]');
  await ready(page);
  await page.click('[data-testid="list-drill-hub"]');
  await ready(page);
  await page.waitForTimeout(400);
  shots.push({ name: "04-optimized-drill-hub", file: await shot(page, "04-optimized-drill-hub") });

  // 5 preset path
  await page.click('[data-testid="crumb-overview"]');
  await ready(page);
  await page.click('[data-testid="preset-path"]');
  await ready(page);
  await page.waitForTimeout(400);
  shots.push({ name: "05-optimized-path", file: await shot(page, "05-optimized-path") });

  // 6 hover node on overview (back to overview, hover CH-052)
  await page.click('[data-testid="crumb-overview"]');
  await ready(page);
  await page.evaluate(() => window.__graph.selectNode(null));
  await page.waitForTimeout(300);
  const nodeLoc = await page.evaluate(() => window.__graph.screenOfNode("CH-052"));
  await moveTo(page, nodeLoc);
  await page.waitForSelector('[data-testid="graph-tooltip"]', { timeout: 5000 });
  shots.push({ name: "06-hover-node", file: await shot(page, "06-hover-node") });

  // 7 select node related edges
  await page.evaluate(() => window.__graph.selectNode("CH-052"));
  await page.waitForTimeout(400);
  await page.mouse.move(10, 10);
  await page.waitForTimeout(200);
  shots.push({ name: "07-select-node-related-edges", file: await shot(page, "07-select-node-related-edges") });

  // 8 hover edge metadata (related edge e1920)
  const edgeLoc = await page.evaluate(() => window.__graph.screenOfEdge("e1920"));
  await moveTo(page, edgeLoc);
  await page.waitForSelector('[data-testid="graph-tooltip"]', { timeout: 5000 });
  shots.push({ name: "08-hover-edge-metadata", file: await shot(page, "08-hover-edge-metadata") });

  // 9 select edge metadata
  await page.evaluate(() => window.__graph.selectEdge("e1920"));
  await page.waitForTimeout(400);
  await page.mouse.move(20, 20);
  await page.waitForTimeout(200);
  await page.waitForSelector('[data-testid="edge-detail"]');
  shots.push({ name: "09-select-edge-metadata", file: await shot(page, "09-select-edge-metadata") });

  const defaultIsOverview = (await page.locator('[data-testid="mode-overview"]').getAttribute("aria-pressed")) !== "true";
  // we are still in overview mode after last shots
  notes.push(`last mode overview pressed=${await page.locator('[data-testid="mode-overview"]').getAttribute("aria-pressed")}`);
  void defaultIsOverview;
} catch (err) {
  ok = false;
  notes.push(String(err && err.stack ? err.stack : err));
  console.error(err);
} finally {
  if (browser) await browser.close();
  preview.child.kill("SIGTERM");
}

const severe = consoleErrors.filter((t) => !/Download the React DevTools/i.test(t));
const report = {
  ok: ok && pageerrors.length === 0 && severe.length === 0,
  base: BASE,
  viewport: { width: 1600, height: 1000 },
  shots,
  pageerrors,
  consoleErrors: severe,
  notes,
  previewLogTail: preview.getLog().slice(-2000),
  generatedAt: new Date().toISOString(),
};
fs.writeFileSync(path.join(outDir, "capture-report.json"), JSON.stringify(report, null, 2) + "\n");
console.log(JSON.stringify(report, null, 2));
if (!report.ok) process.exit(1);
