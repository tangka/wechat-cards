// 专用渲染:模仿 Codex 官网(developers.openai.com/codex)的「图文头条封面」(横 2.35:1,1080×460 @2x=2160×920)。
// 视觉语言:纯白底 + 右上紫蓝粉柔光晕 + 近黑中性无衬线大标题 + 大写灰 kicker + 等宽 chip + 黑色胶囊 + 黑点品牌。
// 这是「关键场景留专用」——通用卡那套(green/claude 深色/暖色)出不来官网这种极简白调,故单列。
// 用法:echo '<json>' | node ~/Code/scripts/wechat-cards/codex-cover.ts [outDir]
//   item: { kicker, title:string|string[](多行), sub?, pill?, brand?, foot? }
//     - sub 里 **x** 渲成黑色加粗、`x` 渲成等宽 chip;title 数组每元素一行
//   单对象或数组皆可;产物 <outDir>/codex-cover-NN.png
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
const BRAND = process.env.BRAND_NAME ?? "Codexx";

interface Item {
  kicker?: string;
  title: string | string[];
  sub?: string;
  pill?: string;
  brand?: string;
  foot?: string;
}

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// sub 行内标记:**加粗**(黑) + `等宽 chip`
function inline(s: string): string {
  return esc(s)
    .replace(/`([^`]+)`/g, '<span class="mono">$1</span>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
}

function titleHtml(title: string | string[]): string {
  const lines = Array.isArray(title) ? title : [title];
  return lines.map((l) => esc(l)).join("<br>");
}

function render(item: Item): string {
  const brand = item.brand ?? BRAND;
  const kicker = item.kicker ? `<div class="kick">${esc(item.kicker)}</div>` : "";
  const sub = item.sub ? `<div class="sub">${inline(item.sub)}</div>` : "";
  const pill = item.pill ? `<div class="pill">${esc(item.pill)}</div>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:2160px;height:920px}
.c{position:relative;width:2160px;height:920px;background:#ffffff;overflow:hidden;
 font-family:'Helvetica Neue','PingFang SC','Microsoft YaHei',-apple-system,sans-serif}
.blob{position:absolute;right:-220px;top:-260px;width:1100px;height:1100px;border-radius:50%;
 background:radial-gradient(circle at 40% 40%, #c4b5ff 0%, #a9c7ff 38%, #ffd5ec 68%, rgba(255,255,255,0) 75%);
 filter:blur(40px);opacity:.85}
.wrap{position:relative;padding:150px 150px 0 150px}
.kick{font-size:34px;letter-spacing:.18em;font-weight:600;color:#8a8f98;text-transform:uppercase}
.h{margin-top:46px;font-size:148px;line-height:1.04;font-weight:700;color:#0d0d0d;letter-spacing:-.01em}
.sub{margin-top:46px;font-size:50px;font-weight:400;color:#5b5f66;line-height:1.4}
.sub b{color:#0d0d0d;font-weight:600}
.mono{font-family:'SFMono-Regular',Menlo,Consolas,monospace;background:#f3f3f5;border:1px solid #e6e6ea;
 border-radius:10px;padding:2px 14px;font-size:.88em;color:#0d0d0d}
.foot{position:absolute;left:150px;bottom:80px;display:flex;align-items:center;gap:20px}
.dot{width:30px;height:30px;border-radius:50%;background:#0d0d0d}
.brand{font-size:36px;font-weight:600;color:#0d0d0d}
.pill{position:absolute;right:150px;bottom:78px;background:#0d0d0d;color:#fff;font-size:38px;font-weight:600;
 border-radius:999px;padding:20px 40px}
</style></head><body><div class="c" id="cap">
 <div class="blob"></div>
 <div class="wrap">${kicker}<div class="h">${titleHtml(item.title)}</div>${sub}</div>
 <div class="foot"><div class="dot"></div><div class="brand">${esc(brand)}</div></div>
 ${pill}
</div></body></html>`;
}

async function main(): Promise<void> {
  const outDir = process.argv[2] ?? path.join(os.tmpdir(), "codex-cover");
  fs.mkdirSync(outDir, { recursive: true });
  const raw = fs.readFileSync(0, "utf8").trim();
  const parsed: unknown = JSON.parse(raw);
  const items: Item[] = Array.isArray(parsed) ? (parsed as Item[]) : [parsed as Item];

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    let i = 0;
    for (const item of items) {
      const page = await browser.newPage();
      await page.setViewport({ width: 2160, height: 920, deviceScaleFactor: 1 });
      await page.setContent(render(item), { waitUntil: "networkidle0" });
      const el = await page.$("#cap");
      const file = path.join(outDir, `codex-cover-${String(++i).padStart(2, "0")}.png`);
      await el?.screenshot({ path: file });
      console.log(`✅ ${path.basename(file)}`);
    }
    console.log(`输出:${outDir}`);
  } finally {
    await browser.close();
  }
}

void main();
