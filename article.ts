// 专用渲染:「正文贴图卡」——封面 + 正文按实际渲染高度自动分页多张(竖 720×960,green/light/indigo)。
// 这是「关键场景留专用」:长正文走纯段落排版 + 渲染测溢出分页,通用卡(render.ts)的 bullet 列表不适合长正文。
// 从 web-collect 原样移植(分页/排版精调,像素级一致)。用法:
//   cat <article.json> | node ~/Code/scripts/wechat-cards/article.ts [green|light|indigo] [outDir]
//   json:{ title, paras:string[], brand?, date?, theme?, hook? }(单对象或数组;数组每篇文件名带篇序)
//   产物:<outDir>/cards/NN.png(01 封面 + 02..N 正文)。
import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

interface ElementHandle { screenshot(o: { path: string }): Promise<unknown>; }
interface Page {
  setViewport(o: { width: number; height: number; deviceScaleFactor: number }): Promise<void>;
  setContent(h: string, o: { waitUntil: string }): Promise<void>;
  evaluate<T>(fn: () => T): Promise<T>;
  $(s: string): Promise<ElementHandle | null>;
}
interface Browser { newPage(): Promise<Page>; close(): Promise<void>; }
interface Puppeteer { launch(o: { executablePath: string; headless: boolean; args: string[] }): Promise<Browser>; }
const X = process.env.X_COLLECT_DIR ?? path.join(os.homedir(), "Code/scripts/x-collect");
const puppeteer = createRequire(path.join(X, "package.json"))("puppeteer-core") as Puppeteer;
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const BRAND = process.env.BRAND_NAME ?? "Codexx";

// 竖版 3:4(正文比例),2x 高清
const CARD_W = 720;
const CARD_H = 960;
const CARD_SCALE = 2;

interface Article { title: string; paras: string[]; brand?: string; date?: string; theme?: string; hook?: string }
interface Theme {
  bg: string; grid: string; b1: string; b2: string; pillBg: string; pillText: string;
  title: string; hook: string; accent: string; body: string; footD: string;
}

const esc = (s: string): string =>
  s.replace(/[&<>"]/g, c => (({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }) as Record<string, string>)[c] ?? c);

// 三套风格(与通用卡 themes.ts 同源视觉语言;此处为正文卡精调字段,独立保真)
const THEMES: Record<string, Theme> = {
  green: {
    bg: "radial-gradient(620px 440px at 92% 6%, rgba(40,170,115,.50), transparent 60%), radial-gradient(520px 520px at -8% 98%, rgba(120,92,224,.40), transparent 55%), #070b09",
    grid: "rgba(255,255,255,.035)",
    b1: "#fff", b2: "#36d399", pillBg: "#1f7a52", pillText: "#d8ffe9",
    title: "#fff", hook: "#aeb4b2", accent: "#36d399", body: "#e6edf3", footD: "#7e8a85",
  },
  light: {
    bg: "radial-gradient(720px 520px at 100% 0%, rgba(20,140,90,.10), transparent 60%), #f6f4ee",
    grid: "rgba(0,0,0,.045)",
    b1: "#16110c", b2: "#1f9d63", pillBg: "#16110c", pillText: "#f6f4ee",
    title: "#16110c", hook: "#6b655b", accent: "#1f9d63", body: "#2c2823", footD: "#9a9488",
  },
  indigo: {
    bg: "radial-gradient(640px 460px at 90% 4%, rgba(99,102,241,.55), transparent 60%), radial-gradient(560px 520px at -6% 100%, rgba(217,70,160,.42), transparent 55%), #0a0a14",
    grid: "rgba(255,255,255,.045)",
    b1: "#fff", b2: "#a5b4fc", pillBg: "#3730a3", pillText: "#e0e7ff",
    title: "#fff", hook: "#b9bbd6", accent: "#a5b4fc", body: "#e8eaf6", footD: "#8a8ba8",
  },
};

const cardCss = (t: Theme): string => `
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#000; }
  .poster { width:${CARD_W}px; height:${CARD_H}px; padding:54px 52px 46px; position:relative; overflow:hidden;
    font-family:"PingFang SC","Microsoft YaHei",sans-serif; display:flex; flex-direction:column; background:${t.bg}; }
  .grid { position:absolute; inset:0; pointer-events:none;
    background-image:linear-gradient(${t.grid} 1px,transparent 1px),linear-gradient(90deg,${t.grid} 1px,transparent 1px);
    background-size:42px 42px; }
  .top { display:flex; justify-content:space-between; align-items:center; position:relative; z-index:1; }
  .brand { display:flex; flex-direction:column; line-height:1.12; }
  .b1 { color:${t.b1}; font-size:28px; font-weight:800; letter-spacing:.5px; }
  .b2 { color:${t.b2}; font-size:14px; font-weight:700; letter-spacing:4px; margin-top:3px; }
  .pill { background:${t.pillBg}; color:${t.pillText}; font-size:20px; font-weight:700; padding:9px 18px; border-radius:999px; }
  .ctitle { position:relative; z-index:1; margin-top:54px; color:${t.title}; font-size:56px; font-weight:800; line-height:1.18; letter-spacing:.5px; }
  .chook { position:relative; z-index:1; margin-top:34px; color:${t.hook}; font-size:31px; line-height:1.62; }
  .rule { position:relative; z-index:1; margin-top:34px; width:60px; height:5px; background:${t.accent}; border-radius:3px; }
  .body { position:relative; z-index:1; margin-top:26px; display:flex; flex-direction:column; gap:20px; }
  .body p { color:${t.body}; font-size:30px; line-height:1.66; }
  .foot { position:relative; z-index:1; margin-top:auto; padding-top:26px; display:flex; justify-content:space-between; align-items:center; }
  .foot .d { color:${t.footD}; font-size:22px; }
  .foot .f { color:${t.accent}; font-size:22px; font-weight:700; }
`;

function shell(t: Theme, brand: string, kicker: string, pill: string, inner: string, footL: string, footR: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${cardCss(t)}</style></head><body>
  <div class="poster"><div class="grid"></div>
    <div class="top"><div class="brand"><span class="b1">${esc(brand)}</span><span class="b2">${esc(kicker)}</span></div><div class="pill">${esc(pill)}</div></div>
    ${inner}
    <div class="foot"><span class="d">${esc(footL)}</span><span class="f">${esc(footR)}</span></div>
  </div></body></html>`;
}

const coverHtml = (t: Theme, title: string, brand: string, date: string, hook: string): string =>
  shell(t, brand, "WEB · 素材", "来源", `<div class="ctitle">${esc(title)}</div><div class="chook">${esc(hook)}</div>`, date, `# ${brand}`);

const contentHtml = (t: Theme, brand: string, paras: string[], idx: number, total: number): string => {
  const inner = `<div class="rule"></div><div class="body">${paras.map(p => `<p>${esc(p)}</p>`).join("")}</div>`;
  return shell(t, brand, "WEB · 素材", `${idx} / ${total}`, inner, "", `# ${brand}`);
};

// 渲染一篇:封面 + 正文(按实际渲染高度分页),落 <outDir>/cards/[prefix]NN.png,返回张数。
async function renderArticle(page: Page, art: Article, cardsDir: string, defaultTheme: string, prefix: string): Promise<number> {
  const t = THEMES[art.theme ?? defaultTheme] ?? THEMES.green;
  const brand = art.brand ?? BRAND;
  const date = art.date ?? new Date().toLocaleDateString("zh-CN");

  // 按实际渲染高度分页:逐段加 → 渲染测 .poster 是否溢出(scrollHeight > clientHeight),溢出就把该段挪到下一页。
  // 比估字数准——避免长段落组合超过固定高度被 overflow:hidden 截掉。
  const pages: string[][] = [];
  let cur: string[] = [];
  for (const p of art.paras) {
    cur.push(p);
    await page.setContent(contentHtml(t, brand, cur, 9, 9), { waitUntil: "domcontentloaded" });
    const overflow = await page.evaluate(() => {
      const el = document.querySelector(".poster") as HTMLElement | null;
      return el ? el.scrollHeight > el.clientHeight + 2 : false;
    });
    if (overflow && cur.length > 1) {
      cur.pop();
      pages.push(cur);
      cur = [p];
    }
  }
  if (cur.length) pages.push(cur);
  const total = pages.length + 1;

  const hook = art.hook ?? art.paras.find(p => p.length > 20)?.slice(0, 56) ?? "";
  const shots: [string, string][] = [["01", coverHtml(t, art.title, brand, date, hook)]];
  pages.forEach((pg, i) => shots.push([String(i + 2).padStart(2, "0"), contentHtml(t, brand, pg, i + 2, total)]));
  let n = 0;
  for (const [name, h] of shots) {
    await page.setContent(h, { waitUntil: "domcontentloaded" });
    await new Promise<void>(r => setTimeout(r, 120));
    const el = await page.$(".poster");
    if (!el) continue;
    await el.screenshot({ path: path.join(cardsDir, `${prefix}${name}.png`) });
    n++;
  }
  return n;
}

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const theme = args.find(a => a in THEMES) ?? "green";
  const outDir = args.find(a => !(a in THEMES)) ?? ".";
  const raw = await readStdin();
  if (!raw.trim()) {
    console.error("用法:cat <article.json> | node article.ts [green|light|indigo] [outDir]");
    process.exit(1);
  }
  const parsed = JSON.parse(raw) as Article | Article[];
  const arts = Array.isArray(parsed) ? parsed : [parsed];
  const cardsDir = path.join(outDir, "cards");
  fs.mkdirSync(cardsDir, { recursive: true });

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  let total = 0;
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: CARD_W, height: CARD_H, deviceScaleFactor: CARD_SCALE });
    for (let i = 0; i < arts.length; i++) {
      // 单篇:NN.png;多篇:<篇序>-NN.png 防覆盖
      const prefix = arts.length > 1 ? `${String(i + 1).padStart(2, "0")}-` : "";
      const n = await renderArticle(page, arts[i], cardsDir, theme, prefix);
      console.log(`✅ 第 ${i + 1} 篇:${n} 张`);
      total += n;
    }
  } finally {
    await browser.close();
  }
  console.log(`输出:${path.resolve(cardsDir)}(共 ${total} 张)`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
