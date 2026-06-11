// wechat-cards:公众号贴图「一处」渲染器。所有风格集中在此,统一 stdin JSON 入口。
// 用法:echo '<json 数组>' | node render.ts <风格> [变体] [outDir]
//   风格 comment   评论区补充卡(横 4:3,1080×810)。变体 green|light|indigo。item: {title, lines[], code?}
//   风格 tips      技巧贴图(竖 720×960,黑绿)。item: {kind:"cover"|"tip", title?, sub?, head?, lines?, badge?}
//   风格 weekly    周报海报(竖 720×960,黑绿渐变)。item: {pill, kicker, title:[[{t,c}]], sub, tags[], date, foot}
//   风格 changelog 更新日志(竖白底,高度自适应)。item: {date, title, version, section, items[]}(items 内 `x` → 代码框)
//   demo:  cat samples/<风格>.json | node render.ts <风格>
//   品牌字:env BRAND_NAME(默认 Codexx)、CARD_FOOT(评论卡底部,默认「关注 Codexx」)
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

// ---------- 共用 helper ----------
const esc = (s: string): string =>
  String(s).replace(/[&<>]/g, c => (({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }) as Record<string, string>)[c] ?? c);
const bold = (s: string): string => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const codeify = (s: string): string => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const COLOR: Record<string, string> = { w: "#ffffff", g: "#36d399", r: "#ff5c5c" };
const logoSvg = (size: number, color: string): string =>
  `<svg viewBox="0 0 100 100" width="${size}" height="${size}"><g fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round">${[0, 30, 60, 90, 120, 150].map(a => `<ellipse cx="50" cy="50" rx="13" ry="33" transform="rotate(${a} 50 50)"/>`).join("")}</g></svg>`;
interface Seg { t: string; c?: string }
const titleHtml = (rows: Seg[][]): string =>
  rows.map(r => `<div class="tl">${r.map(s => `<span style="color:${COLOR[s.c ?? "w"]}">${esc(s.t)}</span>`).join("")}</div>`).join("");
const GRID = `<div class="grid"></div>`;
const gridCss =
  `.grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:42px 42px;}`;
const NEON = `radial-gradient(620px 440px at 92% 6%, rgba(40,170,115,.48), transparent 60%),radial-gradient(520px 520px at -8% 98%, rgba(120,92,224,.36), transparent 55%),#070b09`;
const doc = (css: string, body: string): string =>
  `<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0;padding:0;box-sizing:border-box}body{background:#000}${css}</style></head><body>${body}</body></html>`;

interface Spec { html: string; width: number; height: number; full?: boolean }

// ---------- comment:评论区补充卡(横 4:3) ----------
interface CommentTheme { bg: string; kick: string; title: string; line: string; accent: string; foot: string; preBg: string; preBorder: string; code: string }
const COMMENT_THEMES: Record<string, CommentTheme> = {
  green: { bg: "radial-gradient(760px 420px at 95% -6%, rgba(40,170,115,.34), transparent 60%), radial-gradient(560px 420px at -8% 108%, rgba(120,92,224,.26), transparent 55%), #070b09", kick: "#36d399", title: "#fff", line: "#c9d1d9", accent: "#36d399", foot: "#5f6b66", preBg: "rgba(255,255,255,.05)", preBorder: "rgba(255,255,255,.12)", code: "#7ee7b4" },
  light: { bg: "radial-gradient(820px 460px at 100% -6%, rgba(20,140,90,.12), transparent 60%), #f6f4ee", kick: "#1f9d63", title: "#16110c", line: "#2c2823", accent: "#1f9d63", foot: "#9a9488", preBg: "rgba(0,0,0,.05)", preBorder: "rgba(0,0,0,.12)", code: "#0f7a45" },
  indigo: { bg: "radial-gradient(780px 440px at 95% -6%, rgba(99,102,241,.40), transparent 60%), radial-gradient(560px 440px at -8% 108%, rgba(217,70,160,.28), transparent 55%), #0a0a14", kick: "#a5b4fc", title: "#fff", line: "#d6d8ea", accent: "#a5b4fc", foot: "#7b7d9c", preBg: "rgba(255,255,255,.05)", preBorder: "rgba(255,255,255,.12)", code: "#c4b5fd" },
};
interface CommentItem { title: string; lines: string[]; code?: string }
function buildComment(c: CommentItem, variant: string, n: string, long: boolean): Spec {
  const t = COMMENT_THEMES[variant] ?? COMMENT_THEMES.green;
  const foot = process.env.CARD_FOOT ?? `关注「${BRAND}」`;
  // long=一张长图(高度自适应,不限 4:3),要点多放不下 4:3 时用;否则固定 4:3 卡
  const css = `${gridCss}
    .root{width:1080px;${long ? "min-height:810px" : "height:810px"};padding:60px 84px 52px;position:relative;overflow:hidden;font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;background:${t.bg}}
    .kick{position:relative;z-index:1;color:${t.kick};font-size:25px;font-weight:800;letter-spacing:3px}
    .bd{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;justify-content:center}
    .title{color:${t.title};font-size:56px;font-weight:800;line-height:1.28}
    .line{color:${t.line};font-size:35px;line-height:1.5;padding-left:40px;margin-top:26px;position:relative}
    .line::before{content:"›";color:${t.accent};position:absolute;left:2px;font-weight:800}
    pre{margin-top:34px;background:${t.preBg};border:1px solid ${t.preBorder};border-radius:16px;padding:30px 34px}
    code{font-family:"SF Mono","Menlo",monospace;font-size:38px;color:${t.code}}
    .foot{position:relative;z-index:1;color:${t.foot};font-size:24px;border-top:1px solid rgba(255,255,255,.08);padding-top:24px}`;
  const body = `<div class="root">${GRID}<div class="kick">评论区补充 / ${n}</div>
    <div class="bd"><div class="title">${esc(c.title)}</div>${c.lines.map(l => `<div class="line">${esc(l)}</div>`).join("")}${c.code ? `<pre><code>${esc(c.code)}</code></pre>` : ""}</div>
    <div class="foot">${esc(foot)}</div></div>`;
  return { html: doc(css, body), width: 1080, height: 810, full: long };
}

// ---------- tips:技巧贴图(竖 720×960) ----------
interface TipItem { kind: "cover" | "tip"; title?: Seg[][]; sub?: string; head?: string; lines?: string[]; badge?: string }
function buildTips(c: TipItem, _v: string, n: string): Spec {
  const css = `${gridCss}
    .root{width:720px;height:960px;padding:56px 56px 48px;position:relative;overflow:hidden;font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;background:${NEON}}
    .top{display:flex;align-items:center;gap:13px;position:relative;z-index:1}
    .bt{display:flex;flex-direction:column;line-height:1.12}
    .b1{color:#fff;font-size:28px;font-weight:800;letter-spacing:1px}.b2{color:#36d399;font-size:15px;font-weight:700;letter-spacing:4px;margin-top:3px}
    .cv{position:relative;z-index:1;flex:1;display:flex;flex-direction:column;justify-content:center}
    .tl{font-size:90px;font-weight:800;line-height:1.08}.csub{margin-top:30px;color:#b7bdba;font-size:31px;line-height:1.6}.csub b{color:#fff}
    .badge{position:relative;z-index:1;display:inline-flex;align-self:flex-start;margin-top:54px;background:#1f6feb;color:#fff;font-weight:800;font-size:26px;padding:8px 22px;border-radius:999px}
    .head{position:relative;z-index:1;margin-top:26px;color:#fff;font-size:52px;font-weight:800;line-height:1.25}
    .line{color:#cdd4d1;font-size:33px;line-height:1.5;padding-left:38px;margin-top:26px;position:relative}.line::before{content:"›";color:#36d399;position:absolute;left:2px;font-weight:800}
    .foot{position:relative;z-index:1;margin-top:auto;display:flex;justify-content:space-between;align-items:center;color:#6a756f;font-size:23px;border-top:1px solid rgba(255,255,255,.08);padding-top:22px}.foot .g{color:#36d399;font-weight:700}`;
  const brand = `<div class="top">${logoSvg(40, "#36d399")}<div class="bt"><span class="b1">${esc(BRAND)} 避坑</span><span class="b2">CODEX · TIPS</span></div></div>`;
  const inner = c.kind === "cover"
    ? `<div class="cv"><div>${titleHtml(c.title ?? [])}</div><div class="csub">${bold(c.sub ?? "")}</div></div>`
    : `<div class="badge">${esc(c.badge ?? `TIP ${n}`)}</div><div class="head">${esc(c.head ?? "")}</div><div>${(c.lines ?? []).map(l => `<div class="line">${esc(l)}</div>`).join("")}</div><div style="flex:1"></div>`;
  const foot = `<div class="foot"><span>关注「${esc(BRAND)}」</span><span class="g"># 技巧</span></div>`;
  return { html: doc(css, `<div class="root">${GRID}${brand}${inner}${foot}</div>`), width: 720, height: 960 };
}

// ---------- weekly:周报海报(竖 720×960) ----------
interface WeeklyItem { pill: string; kicker: string; title: Seg[][]; sub: string; tags: string[]; date: string; foot: string }
function buildWeekly(p: WeeklyItem): Spec {
  const css = `${gridCss}
    .root{width:720px;height:960px;padding:56px 54px 48px;position:relative;overflow:hidden;font-family:"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;background:radial-gradient(620px 440px at 92% 6%, rgba(40,170,115,.50), transparent 60%),radial-gradient(520px 520px at -8% 98%, rgba(120,92,224,.40), transparent 55%),#070b09}
    .top{display:flex;justify-content:space-between;align-items:center;position:relative;z-index:1}.brand{display:flex;align-items:center;gap:14px}
    .bt{display:flex;flex-direction:column;line-height:1.12}.b1{color:#fff;font-size:29px;font-weight:800;letter-spacing:1px}.b2{color:#36d399;font-size:15px;font-weight:700;letter-spacing:4px;margin-top:3px}
    .pill{background:#1f7a52;color:#d8ffe9;font-size:22px;font-weight:700;padding:10px 20px;border-radius:999px}
    .kicker{position:relative;z-index:1;margin-top:64px;color:#36d399;font-size:25px;font-weight:800;letter-spacing:6px}
    .title{position:relative;z-index:1;margin-top:16px}.tl{font-size:92px;font-weight:800;line-height:1.06;letter-spacing:1px}
    .sub{position:relative;z-index:1;margin-top:30px;color:#aeb4b2;font-size:30px;line-height:1.62}.sub b{color:#fff;font-weight:700}
    .tags{position:relative;z-index:1;margin-top:40px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .tag{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.10);border-radius:16px;padding:20px 22px;color:#e6edf3;font-size:27px;font-weight:600}
    .foot{position:relative;z-index:1;margin-top:auto;display:flex;justify-content:space-between;align-items:center}.foot .d{color:#7e8a85;font-size:24px}.foot .f{color:#36d399;font-size:24px;font-weight:700}`;
  const body = `<div class="root">${GRID}
    <div class="top"><div class="brand">${logoSvg(44, "#fff")}<div class="bt"><span class="b1">一周 ${esc(BRAND)}</span><span class="b2">CODEX · WEEKLY</span></div></div><div class="pill">${esc(p.pill)}</div></div>
    <div class="kicker">${esc(p.kicker)}</div><div class="title">${titleHtml(p.title)}</div><div class="sub">${bold(p.sub)}</div>
    <div class="tags">${p.tags.map(t => `<div class="tag">${esc(t)}</div>`).join("")}</div>
    <div class="foot"><span class="d">${esc(p.date)}</span><span class="f">${esc(p.foot)}</span></div></div>`;
  return { html: doc(css, body), width: 720, height: 960 };
}

// ---------- changelog:更新日志(竖白底,自适应) ----------
interface ChangelogItem { date: string; title: string; version: string; section: string; items: string[] }
function buildChangelog(d: ChangelogItem): Spec {
  const css = `.root{width:914px;background:#fff;padding:44px 70px 56px;font-family:-apple-system,"SF Pro Text","PingFang SC",sans-serif;color:#1d1d1f;-webkit-font-smoothing:antialiased}
    .date{color:#8e8e93;font-size:29px;margin-bottom:20px}.title{font-size:63px;font-weight:700;letter-spacing:-1.2px;line-height:1.05;margin-bottom:10px}
    .ver{color:#8e8e93;font-size:47px;font-weight:600;letter-spacing:-.5px;margin-bottom:50px}.sec{font-size:35px;font-weight:700;margin-bottom:30px}
    ul{list-style:none}li{position:relative;padding-left:48px;font-size:33px;line-height:1.46;margin-bottom:31px}li::before{content:"•";position:absolute;left:8px;top:-1px;color:#c7c7cc;font-size:30px}
    code{font-family:"SF Mono",Menlo,monospace;background:#ececec;border-radius:7px;padding:1px 11px;font-size:27px;white-space:nowrap}`;
  const body = `<div class="root"><div class="date">${esc(d.date)}</div><div class="title">${esc(d.title)}</div><div class="ver">${esc(d.version)}</div><div class="sec">${esc(d.section)}</div><ul>${d.items.map(it => `<li>${codeify(it)}</li>`).join("")}</ul></div>`;
  return { html: doc(`body{background:#fff}${css}`, body), width: 914, height: 1230, full: true };
}

// ---------- 调度 ----------
type AnyItem = CommentItem & TipItem & WeeklyItem & ChangelogItem;
const BUILDERS: Record<string, (it: AnyItem, v: string, n: string, long: boolean) => Spec> = {
  comment: (it, v, n, long) => buildComment(it, v, n, long),
  tips: (it, _v, n) => buildTips(it, _v, n),
  weekly: it => buildWeekly(it),
  changelog: it => buildChangelog(it),
};

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const style = process.argv[2] ?? "";
  const variant = process.argv[3] && !process.argv[3].includes("/") ? process.argv[3] : "green";
  const outDir = process.argv.find((a, i) => i >= 3 && a.includes("/")) ?? ".";
  const long = process.argv.includes("long"); // comment 长图模式:要点多放不下 4:3 时用,其他风格忽略
  const build = BUILDERS[style];
  if (!build) {
    console.error("用法:echo '<json 数组>' | node render.ts <comment|tips|weekly|changelog> [变体] [outDir]");
    process.exit(1);
  }
  const raw = await readStdin();
  if (!raw.trim()) {
    console.error(`缺少 stdin JSON。demo:cat samples/${style}.json | node render.ts ${style}`);
    process.exit(1);
  }
  const parsed: unknown = JSON.parse(raw);
  const items = (Array.isArray(parsed) ? parsed : [parsed]) as AnyItem[];
  fs.mkdirSync(outDir, { recursive: true });

  const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--no-sandbox"] });
  try {
    const page = await browser.newPage();
    let i = 1;
    for (const item of items) {
      const n = String(i).padStart(2, "0");
      const spec = build(item, variant, n, long);
      await page.setViewport({ width: spec.width, height: spec.height, deviceScaleFactor: 2 });
      await page.setContent(spec.html, { waitUntil: "domcontentloaded" });
      await new Promise<void>(r => setTimeout(r, 150));
      const out = path.join(outDir, `${style}-${n}.png`);
      if (spec.full) {
        // Chrome 截图物理高度上限约 16384px:超了会从头重复内容。按内容高动态降 scale,保 逻辑高×scale<上限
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
      console.log(`✅ ${style}-${n}.png`);
      i++;
    }
  } finally {
    await browser.close();
  }
  console.log(`输出:${path.resolve(outDir)}(风格 ${style}${style === "comment" ? ` · ${variant}` : ""})`);
}

main().catch((e: unknown) => {
  console.error(e);
  process.exit(1);
});
