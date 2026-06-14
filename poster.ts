// 专用渲染:「一周 Codex」周报海报(竖 720×960,黑绿渐变 + 网格 + 彩字大标题 + 标签卡)。
// 这是「关键场景留专用」——照原模板精确字号(.tl 92px/sub 30px/tag 27px...),不走通用卡(那套字号会偏小)。
// 用法:echo '<json 数组>' | node ~/Code/scripts/wechat-cards/poster.ts [outDir]
//   item: { pill, kicker, title:[[{t,c}]], sub, tags[], date, foot, day? }(c=w白/g绿/r红;sub 里 **x** 加粗)
//   day:{idx,total} —— 加了它就渲成「左侧纵向时间轴」变体(每天一张,第 idx 个节点高亮);不加=普通海报(开场/总结)
//   demo:cat samples/poster.json | node poster.ts  ·  9 张周刊模板:cat samples/weekly.json | node poster.ts
import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

interface ElementHandle { screenshot(o: { path: string }): Promise<unknown>; }
interface Page {
  setViewport(o: { width: number; height: number; deviceScaleFactor: number }): Promise<void>;
  setContent(h: string, o: { waitUntil: string }): Promise<void>;
  $(s: string): Promise<ElementHandle | null>;
}
interface Browser { newPage(): Promise<Page>; close(): Promise<void>; }
interface Puppeteer { launch(o: { executablePath: string; headless: boolean; args: string[] }): Promise<Browser>; }
const X = process.env.X_COLLECT_DIR ?? path.join(os.homedir(), "Code/scripts/x-collect");
const puppeteer = createRequire(path.join(X, "package.json"))("puppeteer-core") as Puppeteer;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BRAND = process.env.BRAND_NAME ?? "Codex";

interface Seg { t: string; c?: "w" | "g" | "r" }
interface DayMark { idx: number; total: number }
interface Poster { pill: string; kicker: string; title: Seg[][]; sub: string; tags: string[]; date: string; foot: string; day?: DayMark }

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const COLOR: Record<string, string> = { w: "#ffffff", g: "#36d399", r: "#ff5c5c" };
const bold = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const logoSvg = `<svg viewBox="0 0 100 100" width="44" height="44"><g fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round">${[0, 30, 60, 90, 120, 150].map(a => `<ellipse cx="50" cy="50" rx="13" ry="33" transform="rotate(${a} 50 50)"/>`).join("")}</g></svg>`;
const titleHtml = (rows: Seg[][]): string =>
  rows.map(r => `<div class="tl">${r.map(s => `<span style="color:${COLOR[s.c ?? "w"]}">${esc(s.t)}</span>`).join("")}</div>`).join("");
// 左侧纵向时间轴:total 个节点自上而下,第 idx 个高亮(当天),之前实心、之后空心
const railHtml = (d: DayMark): string => {
  const dots = Array.from({ length: d.total }, (_, i) => {
    const k = i + 1;
    const cls = k === d.idx ? "dot active" : k < d.idx ? "dot done" : "dot todo";
    return `<div class="${cls}"></div>`;
  }).join("");
  return `<div class="rail"><div class="rline"></div>${dots}</div>`;
};

const html = (p: Poster): string => `<!doctype html><html><head><meta charset="utf-8"><style>
  *{margin:0;padding:0;box-sizing:border-box}
  body{background:#000}
  .poster{width:720px;height:960px;padding:56px 54px 64px;position:relative;overflow:hidden;
    font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;
    background:radial-gradient(620px 440px at 92% 6%, rgba(40,170,115,.50), transparent 60%),radial-gradient(520px 520px at -8% 98%, rgba(120,92,224,.40), transparent 55%),#070b09}
  .grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:42px 42px}
  .top{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}
  .brand{display:flex;align-items:center;gap:14px}
  .bt{display:flex;flex-direction:column;line-height:1.12}
  .b1{color:#fff;font-size:29px;font-weight:800;letter-spacing:1px}
  .b2{color:#36d399;font-size:15px;font-weight:700;letter-spacing:4px;margin-top:3px}
  .pill{background:#1f7a52;color:#d8ffe9;font-size:22px;font-weight:700;padding:10px 20px;border-radius:999px}
  .kicker{position:relative;z-index:1;margin-top:64px;color:#36d399;font-size:25px;font-weight:800;letter-spacing:6px}
  .title{position:relative;z-index:1;margin-top:16px}
  .tl{font-size:74px;font-weight:800;line-height:1.08;letter-spacing:1px}
  .sub{position:relative;z-index:1;margin-top:22px;color:#aeb4b2;font-size:29px;line-height:1.5}
  .sub b{color:#fff;font-weight:700}
  .tags{position:relative;z-index:1;margin-top:28px;display:grid;grid-template-columns:1fr 1fr;gap:14px}
  .tag{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:16px;padding:16px 20px;color:#e6edf3;font-size:26px;font-weight:600}
  .foot{position:relative;z-index:1;margin-top:auto;display:flex;justify-content:space-between;align-items:center}
  .foot .d{color:#7e8a85;font-size:24px}.foot .f{color:#36d399;font-size:24px;font-weight:700}
  /* 左侧纵向时间轴变体(每天一张) */
  .stage{position:relative;z-index:1;display:flex;gap:30px;margin-top:46px;flex:1;min-height:0}
  .rail{position:relative;width:34px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:12px 0}
  .rline{position:absolute;top:18px;bottom:18px;left:50%;width:3px;transform:translateX(-50%);background:rgba(255,255,255,.12)}
  .dot{position:relative;z-index:1;border-radius:50%;background:#11201a;border:2px solid rgba(255,255,255,.22)}
  .dot.todo{width:14px;height:14px}
  .dot.done{width:17px;height:17px;background:#1f7a52;border-color:#2a9b67}
  .dot.active{width:32px;height:32px;background:#36d399;border-color:#9affd0;box-shadow:0 0 0 6px rgba(54,211,153,.16),0 0 22px rgba(54,211,153,.55)}
  .content{flex:1;min-width:0;display:flex;flex-direction:column}
  .content .kicker{margin-top:2px}
  .content .title{margin-top:14px}
  .stage .tl{font-size:62px;line-height:1.1}
  .stage .sub{margin-top:22px;font-size:27px}
  .stage .tags{margin-top:26px;gap:14px}
  .stage .tag{font-size:24px;padding:16px 18px}
</style></head><body>
  <div class="poster"><div class="grid"></div>
    <div class="top"><div class="brand">${logoSvg}<div class="bt"><span class="b1">一周 ${esc(BRAND)}</span><span class="b2">CODEX · WEEKLY</span></div></div><div class="pill">${esc(p.pill)}</div></div>
    ${p.day
      ? `<div class="stage">${railHtml(p.day)}<div class="content"><div class="kicker">${esc(p.kicker)}</div><div class="title">${titleHtml(p.title)}</div><div class="sub">${bold(p.sub)}</div><div class="tags">${p.tags.map(t => `<div class="tag">${esc(t)}</div>`).join("")}</div></div></div>`
      : `<div class="kicker">${esc(p.kicker)}</div><div class="title">${titleHtml(p.title)}</div><div class="sub">${bold(p.sub)}</div><div class="tags">${p.tags.map(t => `<div class="tag">${esc(t)}</div>`).join("")}</div>`}
    <div class="foot"><span class="d">${esc(p.date)}</span><span class="f">${esc(p.foot)}</span></div>
  </div></body></html>`;

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const outDir = process.argv[2] ?? ".";
  const raw = await readStdin();
  if (!raw.trim()) {
    console.error("用法:echo '<poster json 数组>' | node poster.ts [outDir]");
    process.exit(1);
  }
  const posters = JSON.parse(raw) as Poster[];
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 720, height: 960, deviceScaleFactor: 2 });
    let i = 1;
    for (const p of posters) {
      const n = String(i).padStart(2, "0");
      await page.setContent(html(p), { waitUntil: "domcontentloaded" });
      await new Promise<void>(r => setTimeout(r, 150));
      const el = await page.$(".poster");
      if (!el) continue;
      await el.screenshot({ path: path.join(outDir, `poster-${n}.png`) });
      console.log(`✅ poster-${n}.png`);
      i++;
    }
  } finally {
    await browser.close();
  }
  console.log(`输出:${path.resolve(outDir)}`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
