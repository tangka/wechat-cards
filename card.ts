// 一张卡的 HTML:把通用内容按风格(皮肤)排进画布。可选顶部 brand(logo+栏目名)+ pill 标签(周报海报用)。
// 排版语言随 theme 变:bullet(•/›)、关注栏(showFoot)、字号、网格色。
import type { Size } from "./sizes.ts";
import type { Theme } from "./themes.ts";
import { type Seg, bold, codeify, esc, titleHtml } from "./util.ts";

const BRAND = process.env.BRAND_NAME ?? "Codexx";

// 栏目 logo(六瓣齿轮,呼应 OpenAI/Codex 视觉)
const logoSvg = (color: string): string =>
  `<svg viewBox="0 0 100 100" width="46" height="46"><g fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round">${[0, 30, 60, 90, 120, 150].map(a => `<ellipse cx="50" cy="50" rx="13" ry="33" transform="rotate(${a} 50 50)"/>`).join("")}</g></svg>`;

export interface Card {
  style?: string; size?: string; // 每条可自带风格/尺寸;缺省用命令行参数,再缺省 green/4x3
  brand?: { main: string; sub?: string }; // 顶部栏目头(logo + 主名/副名),周报海报用
  pill?: string; // 顶部右侧胶囊标签
  kicker?: string; // 小标题(栏目头 / 日期)
  title?: string | Seg[][]; // 字符串 或 彩字多行
  version?: string; // 版本号(更新日志)
  section?: string; // 分节小标题(如「新功能」)
  sub?: string; // 副文案(**加粗**)
  lines?: string[]; // 要点(bullet;行内 `code`)
  code?: string; // 整段代码框
  tags?: string[]; // 标签网格
  footL?: string; // 关注栏左侧(默认「关注 Codexx」;可整句自定义,如日期)
  foot?: string; // 关注栏右侧(仅有关注栏的风格显示)
}

export interface Spec { html: string; width: number; height: number; full?: boolean }

export function buildCard(c: Card, t: Theme, size: Size): Spec {
  const footL = process.env.CARD_FOOT ?? `关注「${BRAND}」`;
  // full(long):高度随内容自适应(不设 min-height),flex 容器自然塌缩,foot 紧跟内容、无下方留白
  const dim = size.full ? `width:${size.w}px` : `width:${size.w}px;height:${size.h}px`;
  const titleBlock = !c.title
    ? ""
    : Array.isArray(c.title)
      ? `<div class="title big">${titleHtml(c.title, t.w)}</div>`
      : `<div class="title">${esc(c.title)}</div>`;

  const css = `
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#000}
    .root{${dim};padding:60px 72px 52px;position:relative;overflow:hidden;display:flex;flex-direction:column;
      font-family:"PingFang SC","Microsoft YaHei",-apple-system,sans-serif;background:${t.bg};color:${t.line}${t.frame ? `;box-shadow:inset 0 0 0 18px ${t.frame}` : ""}}
    .grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(${t.gridColor} 1px,transparent 1px),linear-gradient(90deg,${t.gridColor} 1px,transparent 1px);background-size:46px 46px}
    .z{position:relative;z-index:1;display:flex;flex-direction:column;flex:1}
    .top{display:flex;justify-content:space-between;align-items:center;margin-bottom:34px}
    .brand{display:flex;align-items:center;gap:14px}
    .bt{display:flex;flex-direction:column;line-height:1.12}
    .b1{color:${t.title};font-size:30px;font-weight:800;letter-spacing:1px}
    .b2{color:${t.accent};font-size:15px;font-weight:700;letter-spacing:4px;margin-top:3px}
    .pill{background:${t.pillBg};color:${t.pillText};font-size:24px;font-weight:700;padding:10px 24px;border-radius:999px}
    .kicker{color:${t.kicker};font-size:25px;font-weight:700;letter-spacing:2px;margin-bottom:18px}
    .title{color:${t.title};font-size:${t.titleSize}px;font-weight:700;line-height:1.12;letter-spacing:-1px}
    .title.big .tl{font-size:128px;font-weight:800;line-height:1.07;letter-spacing:1px}
    .version{color:${t.ver};font-size:46px;font-weight:600;margin-top:6px;letter-spacing:-.5px}
    .sec{color:${t.title};font-size:35px;font-weight:700;margin-top:40px}
    .sub{color:${t.sub};font-size:31px;line-height:1.6;margin-top:26px}.sub b{color:${t.title};font-weight:700}
    .lines{margin-top:24px}
    .line{color:${t.line};font-size:${t.lineSize}px;line-height:1.5;padding-left:46px;margin-top:28px;position:relative}
    .line::before{content:"${t.bullet}";color:${t.accent};position:absolute;left:4px;top:-1px;font-weight:800}
    .line code{font-family:"SF Mono",Menlo,monospace;background:${t.codeBg};border:1px solid ${t.codeBorder};border-radius:7px;padding:1px 10px;font-size:28px;color:${t.code};white-space:nowrap}
    pre{margin-top:30px;background:${t.codeBg};border:1px solid ${t.codeBorder};border-radius:16px;padding:28px 32px}
    pre code{font-family:"SF Mono",Menlo,monospace;font-size:36px;color:${t.code}}
    .tags{margin-top:34px;display:grid;grid-template-columns:1fr 1fr;gap:16px}
    .tag{background:${t.tagBg};border:1px solid ${t.tagBorder};border-radius:16px;padding:20px 22px;color:${t.tagText};font-size:27px;font-weight:600}
    .mid{flex:1;display:flex;flex-direction:column;justify-content:center}
    .foot{display:flex;justify-content:space-between;align-items:center;color:${t.foot};font-size:24px;border-top:1px solid ${t.footBorder};padding-top:22px;margin-top:30px}
    .foot .r{color:${t.accent};font-weight:700}`;

  const topRow = (c.brand || c.pill)
    ? `<div class="top">${c.brand ? `<div class="brand">${logoSvg(t.title)}<div class="bt"><span class="b1">${esc(c.brand.main)}</span>${c.brand.sub ? `<span class="b2">${esc(c.brand.sub)}</span>` : ""}</div></div>` : "<span></span>"}${c.pill ? `<div class="pill">${esc(c.pill)}</div>` : ""}</div>`
    : "";

  // 主内容(kicker/标题/副文/要点…)包进 .mid 垂直居中:固定比例卡(3x4/1x1)上下对称、不再头重脚轻;
  // long 自适应高度时 .mid 无多余空间,自然贴合内容。topRow 顶、foot 底。
  const mid = [
    c.kicker ? `<div class="kicker">${esc(c.kicker)}</div>` : "",
    titleBlock,
    c.version ? `<div class="version">${esc(c.version)}</div>` : "",
    c.section ? `<div class="sec">${esc(c.section)}</div>` : "",
    c.sub ? `<div class="sub">${bold(c.sub)}</div>` : "",
    c.lines?.length ? `<div class="lines">${c.lines.map(l => `<div class="line">${codeify(l)}</div>`).join("")}</div>` : "",
    c.code ? `<pre><code>${esc(c.code)}</code></pre>` : "",
    c.tags?.length ? `<div class="tags">${c.tags.map(x => `<div class="tag">${esc(x)}</div>`).join("")}</div>` : "",
  ]
    .filter(Boolean)
    .join("\n        ");

  const blocks = [
    topRow,
    `<div class="mid">${mid}</div>`,
    t.showFoot ? `<div class="foot"><span>${esc(c.footL ?? footL)}</span>${c.foot ? `<span class="r">${esc(c.foot)}</span>` : ""}</div>` : "",
  ].filter(Boolean).join("\n      ");

  const body = `<div class="root">${t.grid ? '<div class="grid"></div>' : ""}<div class="z">\n      ${blocks}\n    </div></div>`;
  return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`, width: size.w, height: size.h, full: size.full };
}
