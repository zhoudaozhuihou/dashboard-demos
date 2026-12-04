# 银行数据往来关系图（示例数据）

独立演示：在同一份示例数据上，对照「全量密度」和「优化后的可读概览」。**不是** Data Agent 正式研发，也未合并进任何交互原型。

**示例数据免责声明：** 本仓库中的节点、边、走廊、项目名称与业务量均为演示用途，**非某家银行真实往来**，不代表任何机构的实际跨境数据关系，亦未描述任何具体银行或真实项目。`china` 与 `onshore` 仅为示例标记，不是官方分类。

## 规模（种子 20261204）

生成逻辑与设计稿 HTML 相同，不可改小、不可另造缩尺样本。

| 项 | 数量 |
| --- | ---: |
| 互不重复节点 | 1,200 |
| 中枢整组 | 300（china 74 / onshore 226） |
| 外侧项目（8 组） | 900 |
| 有向跨境边 | 3,200（入境 1,622 / 出境 1,578） |
| 双向外侧项目（不拆点） | 207 |

外侧 8 组：北美 150、西欧 120、大洋洲 90、中欧 120、东南亚 110、东亚 160、海湾 80、其他跨境 70。每条边在生成时即绑定示例 metadata（数据类型/分类、频次、体量档、方向、起终点项目名、边 id）。

## 两个视图，默认是优化概览

- **优化可读概览（产品默认首页）：** 中枢 300 作为一整组（不再按业务线分簇），外侧 8 组，入境偏上、出境偏下、双向在两侧且不拆点；组与中枢之间是有预算的有向聚合走廊。下钻展开真实成员（边预算约 220，对端过多则 Top 折起，不另造样本）。本视图会写明**未把全部边同等铺开**。
- **全量密度（可切换的对照/诊断视图，不是首页）：** 同一坐标系上真实画出约 1,200 个点和约 3,200 条边，让遮挡可见。未选中时不为 3,200 条边逐条画箭头，方向用颜色区分（入境琥珀 / 出境青）。

「本视图实际绘制」数字来自绘制循环（Canvas 绘制或 ECharts 实际提交的系列数据），不是写死标签。

## 交互

- 悬停节点：名称、标记或外侧角色、类型字段、流量档、对端概要（画布提示框，不只改侧栏）。
- 选中节点：图上突出相关连线，其余边弱化；相关边带箭头，较强边上标「数据类型 · 频次 · 体量档」。
- 悬停/选中边：提示框和侧栏可读完整 metadata。
- 筛选、搜索、两点通路作用在同一份数据。预置示例通路：`NA-U001`（北美上游）→ `CH-052`（china 中枢）→ `EA-D027`（东亚下游）。
- 下钻中枢整组或外侧组，展开真实成员。标签不会在全量 1,200 个点上同时全开。
- 视觉编码：china = 琥珀填充 + 浅琥珀描边 + 文字/徽章；onshore = 钢青填充。颜色不是唯一差别。

界面为简体中文，偏专业银行运维风格。

## 技术栈

- Vite 8 + React 19 + TypeScript
- Material UI、Tailwind CSS、ECharts
- **全量密度：Canvas 2D。** 1,200 点 / 3,200 边若全部交给 ECharts 难以保持平移、命中和选中交互，因此密度视图按设计说明 7.9 / 7.10 使用 Canvas 2D（绘制逻辑对齐设计稿 HTML），绝不为迁就库性能取消该视图或改小样本。
- **优化概览：ECharts。** 聚合走廊、中枢散点、外侧组、下钻成员与通路用同一世界坐标（1000×680，y 向下）。

### MUI 与 Tailwind 样式并存

采用「关闭 Tailwind Preflight + 使用 MUI `CssBaseline`」：

- `src/index.css` 只引入 Tailwind 的 `theme` 与 `utilities`，**不**引入 Preflight，避免覆盖 MUI 的全局与组件基准样式。
- 入口用 `StyledEngineProvider injectFirst` + `ThemeProvider` + `CssBaseline`，Emotion 样式先注入，Tailwind 工具类仍可用于布局覆盖。
- 请勿再单独打开 Tailwind Preflight，也不要对 `#root` 再套一层会重置 MUI 的全局 CSS。

## 运行方式

需 Node.js 与 npm。不要把 `file://` 当作打开 `dist` 的唯一方式。

```bash
cd bank-data-flow-graph
npm install
npm run generate-data   # 写入 public/data/flows.json（种子 20261204）
npm run verify-data     # 校验规模、唯一节点、双向不拆点、metadata、禁止词
npm run dev             # 开发，默认 http://localhost:5173 （host: true）
npm run build           # tsc + vite build，base 为 ./
npm run preview         # 预览 dist，默认 http://localhost:4173
```

开发服务器与预览均 `host: true`、`base: './'`。若端口被占用，Vite 会选用下一个可用端口（`strictPort: false`）。截图：`npm run capture`（Playwright + 系统 Chrome）。

## 替换数据

1. 保持 `scripts/generate-dataset.mjs` 与设计稿同一套生成逻辑，或按同一 schema 提供 `public/data/flows.json`。
2. 必要字段：`disclaimer`、`seed`、`counts`、`presetPath`、`nodes`（含 `id/name/side/mark/group/type/role/vol/x/y`）、`edges`（含完整 `meta`）、`corridors`。
3. 禁止编造真实银行或真实项目名，禁止使用「送报」以及汇丰/花旗/HSBC/Citi、OntoBricks、Auto Ontology、Databricks、Snowflake 等词。
4. 跑 `npm run verify-data`，确认计数与约束后再提交。
5. 页面始终展示示例数据免责声明。

截图见 `screenshots/`，捕获记录见 `screenshots/capture-report.json`。
