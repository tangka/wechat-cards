// wechat-cards:公众号贴图渲染器。正交模型 —— 风格(皮肤) × 尺寸(画布) × 通用内容(可选块)。
// 用法:echo '<json 数组>' | node ~/Code/scripts/wechat-cards/render.ts <风格> <尺寸> [outDir]
//   风格 green | light | indigo | white     (皮肤/配色;white = 白底 release-notes)
//   尺寸 4x3 | 3x4 | 1x1 | long              (4:3 评论区横 / 3:4 正文竖 / 1:1 方 / long 长图自适应)
//   每项 item(通用,字段都可选,按需出现):
//     kicker   顶部小标题(栏目头)
//     title    标题:字符串,或彩字多行 [[{t,c}]](c=w/g/r);白/浅底 w 自动转深色
//     version  版本号(更新日志类,标题下灰字)
//     sub      副文案(**x** 加粗)
//     lines[]  要点列表(› bullet;文本内 `x` 渲成代码片段)
//     code     整段代码框
//     tags[]   标签网格(2 列)
//     foot     底部右侧(默认空)
//   demo:cat samples/<尺寸或场景>.json | node render.ts <风格> <尺寸>
//   env:BRAND_NAME(默认 Codexx)、CARD_FOOT(底部左,默认「关注 Codexx」)、X_COLLECT_DIR、CHROME
import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

interface ElementHandle { screenshot(o: { path: string }): Promise<unknown>; }
interface Page {
  setViewport(o: { width: number; height: number; deviceScaleFactor: number }): Promise<void>;
  setContent(h: string, o: { waitUntil: string }): Promise<void>;
  $(s: string): Promise<ElementHandle | null>;
  screenshot(o: { path: string; fullPage?: boolean }): Promise<unknown>;
  evaluate(f: () => number): Promise<number>;
}
interface Browser { newPage(): Promise<Page>; close(): Promise<void>; }
interface Puppeteer { launch(o: { executablePath: string; headless: boolean; args: string[] }): Promise<Browser>; }
const X = process.env.X_COLLECT_DIR ?? path.join(os.homedir(), "Code/scripts/x-collect");
const puppeteer = createRequire(path.join(X, "package.json"))("puppeteer-core") as Puppeteer;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BRAND = process.env.BRAND_NAME ?? "Codexx";

const esc = (s: string): string =>
  String(s).replace(/[&<>]/g, c => (({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }) as Record<string, string>)[c] ?? c);
const bold = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const codeify = (s: string): string => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");

// ---------- 风格(皮肤) ----------
interface Theme {
  bg: string; grid: boolean; kicker: string; title: string; w: string; // w=彩字「白」位在此底色下的实际色
  sub: string; line: string; accent: string; code: string; codeBg: string; codeBorder: string;
  tagBg: string; tagBorder: string; tagText: string; ver: string; foot: string; footBorder: string;
}
const G_BG = "radial-gradient(760px 460px at 95% -4%, rgba(40,170,115,.40), transparent 60%),radial-gradient(560px 480px at -8% 106%, rgba(120,92,224,.30), transparent 55%),#070b09";
const THEMES: Record<string, Theme> = {
  green: { bg: G_BG, grid: true, kicker: "#36d399", title: "#fff", w: "#fff", sub: "#aeb4b2", line: "#c9d1d9", accent: "#36d399", code: "#7ee7b4", codeBg: "rgba(255,255,255,.05)", codeBorder: "rgba(255,255,255,.12)", tagBg: "rgba(255,255,255,.06)", tagBorder: "rgba(255,255,255,.10)", tagText: "#e6edf3", ver: "#7e8a85", foot: "#5f6b66", footBorder: "rgba(255,255,255,.08)" },
  light: { bg: "radial-gradient(820px 460px at 100% -6%, rgba(20,140,90,.12), transparent 60%), #f6f4ee", grid: false, kicker: "#1f9d63", title: "#16110c", w: "#16110c", sub: "#5c5750", line: "#2c2823", accent: "#1f9d63", code: "#0f7a45", codeBg: "rgba(0,0,0,.05)", codeBorder: "rgba(0,0,0,.12)", tagBg: "rgba(0,0,0,.04)", tagBorder: "rgba(0,0,0,.10)", tagText: "#2c2823", ver: "#9a9488", foot: "#9a9488", footBorder: "rgba(0,0,0,.10)" },
  indigo: { bg: "radial-gradient(780px 460px at 95% -4%, rgba(99,102,241,.42), transparent 60%),radial-gradient(560px 480px at -8% 106%, rgba(217,70,160,.30), transparent 55%),#0a0a14", grid: true, kicker: "#a5b4fc", title: "#fff", w: "#fff", sub: "#b9bce0", line: "#d6d8ea", accent: "#a5b4fc", code: "#c4b5fd", codeBg: "rgba(255,255,255,.05)", codeBorder: "rgba(255,255,255,.12)", tagBg: "rgba(255,255,255,.06)", tagBorder: "rgba(255,255,255,.12)", tagText: "#e7e8f5", ver: "#7b7d9c", foot: "#7b7d9c", footBorder: "rgba(255,255,255,.08)" },
  white: { bg: "#ffffff", grid: false, kicker: "#8e8e93", title: "#1d1d1f", w: "#1d1d1f", sub: "#4b4b50", line: "#1d1d1f", accent: "#c7c7cc", code: "#1d1d1f", codeBg: "#ececec", codeBorder: "#ececec", tagBg: "#f2f2f4", tagBorder: "#e2e2e6", tagText: "#1d1d1f", ver: "#8e8e93", foot: "#8e8e93", footBorder: "#ececec" },
};

// ---------- 尺寸(画布,统一宽 1080,字号固定) ----------
interface Size { w: number; h: number; full?: boolean }
const SIZES: Record<string, Size> = {
  "4x3": { w: 1080, h: 810 },
  "3x4": { w: 1080, h: 1440 },
  "1x1": { w: 1080, h: 1080 },
  long: { w: 1080, h: 1080, full: true },
};

interface Seg { t: string; c?: string }
interface Card {
  style?: string; size?: string; // 每条可自带风格/尺寸;缺省时用命令行参数,再缺省 green/4x3
  kicker?: string; title?: string | Seg[][]; version?: string; sub?: string;
  lines?: string[]; code?: string; tags?: string[]; foot?: string;
}

const titleHtml = (rows: Seg[][], t: Theme): string => {
  const color = (c?: string): string => (c === "g" ? "#36d399" : c === "r" ? "#ff5c5c" : t.w);
  return rows.map(r => `<div class="tl">${r.map(s => `<span style="color:${color(s.c)}">${esc(s.t)}</span>`).join("")}</div>`).join("");
};

function buildCard(c: Card, t: Theme, size: Size): { html: string; width: number; height: number; full?: boolean } {
  const footL = process.env.CARD_FOOT ?? `关注「${BRAND}」`;
  const dim = size.full ? `width:${size.w}px;min-height:${size.h}px` : `width:${size.w}px;height:${size.h}px`;
  const titleBlock = !c.title ? "" : Array.isArray(c.title)
    ? `<div class="title big">${titleHtml(c.title, t)}</div>`
    : `<div class="title">${esc(c.title)}</div>`;
  const css = `
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#000}
    .root{${dim};padding:60px 72px 52px;position:relative;overflow:hidden;display:flex;flex-direction:column;
      font-family:"PingFang SC","Microsoft YaHei",-apple-system,sans-serif;background:${t.bg};color:${t.line}}
    .grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:46px 46px}
    .z{position:relative;z-index:1}
    .kicker{color:${t.kicker};font-size:25px;font-weight:800;letter-spacing:3px;margin-bottom:18px}
    .title{color:${t.title};font-size:60px;font-weight:800;line-height:1.2;letter-spacing:-.5px}
    .title.big .tl{font-size:84px;font-weight:800;line-height:1.08}
    .version{color:${t.ver};font-size:44px;font-weight:600;margin-top:8px}
    .sub{color:${t.sub};font-size:31px;line-height:1.6;margin-top:26px}.sub b{color:${t.title};font-weight:700}
    .lines{margin-top:14px}
    .line{color:${t.line};font-size:34px;line-height:1.5;padding-left:42px;margin-top:24px;position:relative}
    .line::before{content:"›";color:${t.accent};position:absolute;left:2px;font-weight:800}
    .line code{font-family:"SF Mono",Menlo,monospace;background:${t.codeBg};border:1px solid ${t.codeBorder};border-radius:7px;padding:1px 10px;font-size:28px;color:${t.code};white-space:nowrap}
    pre{margin-top:30px;background:${t.codeBg};border:1px solid ${t.codeBorder};border-radius:16px;padding:28px 32px}
    pre code{font-family:"SF Mono",Menlo,monospace;font-size:36px;color:${t.code}}
    .tags{margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .tag{background:${t.tagBg};border:1px solid ${t.tagBorder};border-radius:16px;padding:20px 22px;color:${t.tagText};font-size:27px;font-weight:600}
    .spacer{flex:1}
    .foot{display:flex;justify-content:space-between;align-items:center;color:${t.foot};font-size:24px;border-top:1px solid ${t.footBorder};padding-top:22px;margin-top:30px}
    .foot .r{color:${t.accent};font-weight:700}`;
  const body = `<div class="root">${t.grid ? '<div class="grid"></div>' : ""}
    <div class="z" style="display:flex;flex-direction:column;flex:1">
      ${c.kicker ? `<div class="kicker">${esc(c.kicker)}</div>` : ""}
      ${titleBlock}
      ${c.version ? `<div class="version">${esc(c.version)}</div>` : ""}
      ${c.sub ? `<div class="sub">${bold(c.sub)}</div>` : ""}
      ${c.lines?.length ? `<div class="lines">${c.lines.map(l => `<div class="line">${codeify(l)}</div>`).join("")}</div>` : ""}
      ${c.code ? `<pre><code>${esc(c.code)}</code></pre>` : ""}
      ${c.tags?.length ? `<div class="tags">${c.tags.map(x => `<div class="tag">${esc(x)}</div>`).join("")}</div>` : ""}
      <div class="spacer"></div>
      <div class="foot"><span>${esc(footL)}</span>${c.foot ? `<span class="r">${esc(c.foot)}</span>` : ""}</div>
    </div></div>`;
  return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`, width: size.w, height: size.h, full: size.full };
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  // 风格/尺寸:命令行参数是「默认值」,JSON 每条的 style/size 优先;都缺省则 green/4x3。
  // 参数位置无关:认得出的就是风格/尺寸,带 / 的是 outDir。
  const args = process.argv.slice(2);
  const argStyle = args.find(a => THEMES[a]);
  const argSize = args.find(a => SIZES[a]);
  const outDir = args.find(a => a.includes("/")) ?? ".";
  const raw = await readStdin();
  if (!raw.trim()) {
    console.error("缺少 stdin JSON(item 数组)。字段见文件头注释 / samples。");
    process.exit(1);
  }
  const parsed: unknown = JSON.parse(raw);
  const items = (Array.isArray(parsed) ? parsed : [parsed]) as Card[];
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    let i = 1;
    for (const item of items) {
      const n = String(i).padStart(2, "0");
      const styleKey = item.style ?? argStyle ?? "green";
      const sizeKey = item.size ?? argSize ?? "4x3";
      const t = THEMES[styleKey] ?? THEMES.green;
      const size = SIZES[sizeKey] ?? SIZES["4x3"];
      const spec = buildCard(item, t, size);
      await page.setViewport({ width: spec.width, height: spec.height, deviceScaleFactor: 2 });
      await page.setContent(spec.html, { waitUntil: "domcontentloaded" });
      await new Promise<void>(r => setTimeout(r, 150));
      const out = path.join(outDir, `${styleKey}-${sizeKey}-${n}.png`);
      if (spec.full) {
        // Chrome 截图物理高度上限约 16384px:超了会从头重复。按内容高动态降 scale
        const h = await page.evaluate(() => (document.querySelector(".root") as HTMLElement).scrollHeight);
        const scale = h * 2 <= 16000 ? 2 : h <= 16000 ? 1 : 16000 / h;
        if (scale !== 2) {
          await page.setViewport({ width: spec.width, height: spec.height, deviceScaleFactor: scale });
          await page.setContent(spec.html, { waitUntil: "domcontentloaded" });
          await new Promise<void>(r => setTimeout(r, 150));
        }
        await page.screenshot({ path: out, fullPage: true });
      } else {
        const el = await page.$(".root");
        if (!el) continue;
        await el.screenshot({ path: out });
      }
      console.log(`✅ ${path.basename(out)}`);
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
