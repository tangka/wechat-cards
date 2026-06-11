// 一张卡的 HTML:把通用内容(title/version/section/sub/lines/code/tags/foot)按风格(皮肤)排进画布。
// 排版语言随 theme 变:bullet(•/›)、是否关注栏(showFoot)、标题/正文字号。
import type { Size } from "./sizes.ts";
import type { Theme } from "./themes.ts";
import { type Seg, bold, codeify, esc, titleHtml } from "./util.ts";

const BRAND = process.env.BRAND_NAME ?? "Codexx";

export interface Card {
  style?: string; size?: string; // 每条可自带风格/尺寸;缺省用命令行参数,再缺省 green/4x3
  kicker?: string; // 顶部小标题(栏目头 / 日期)
  title?: string | Seg[][]; // 字符串 或 彩字多行
  version?: string; // 版本号(更新日志)
  section?: string; // 标题区下的分节小标题(如「新功能」)
  sub?: string; // 副文案(**加粗**)
  lines?: string[]; // 要点(bullet;行内 `code`)
  code?: string; // 整段代码框
  tags?: string[]; // 标签网格
  foot?: string; // 关注栏右侧(仅有关注栏的风格显示)
}

export interface Spec { html: string; width: number; height: number; full?: boolean }

export function buildCard(c: Card, t: Theme, size: Size): Spec {
  const footL = process.env.CARD_FOOT ?? `关注「${BRAND}」`;
  const dim = size.full ? `width:${size.w}px;min-height:${size.h}px` : `width:${size.w}px;height:${size.h}px`;
  const titleBlock = !c.title
    ? ""
    : Array.isArray(c.title)
      ? `<div class="title big">${titleHtml(c.title, t.w)}</div>`
      : `<div class="title">${esc(c.title)}</div>`;

  const css = `
    *{margin:0;padding:0;box-sizing:border-box}
    body{background:#000}
    .root{${dim};padding:60px 72px 52px;position:relative;overflow:hidden;display:flex;flex-direction:column;
      font-family:"PingFang SC","Microsoft YaHei",-apple-system,sans-serif;background:${t.bg};color:${t.line}}
    .grid{position:absolute;inset:0;pointer-events:none;background-image:linear-gradient(rgba(255,255,255,.035) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.035) 1px,transparent 1px);background-size:46px 46px}
    .z{position:relative;z-index:1;display:flex;flex-direction:column;flex:1}
    .kicker{color:${t.kicker};font-size:25px;font-weight:700;letter-spacing:2px;margin-bottom:18px}
    .title{color:${t.title};font-size:${t.titleSize}px;font-weight:700;line-height:1.12;letter-spacing:-1px}
    .title.big .tl{font-size:84px;font-weight:800;line-height:1.08;letter-spacing:1px}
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
    .spacer{flex:1}
    .foot{display:flex;justify-content:space-between;align-items:center;color:${t.foot};font-size:24px;border-top:1px solid ${t.footBorder};padding-top:22px;margin-top:30px}
    .foot .r{color:${t.accent};font-weight:700}`;

  const blocks = [
    c.kicker ? `<div class="kicker">${esc(c.kicker)}</div>` : "",
    titleBlock,
    c.version ? `<div class="version">${esc(c.version)}</div>` : "",
    c.section ? `<div class="sec">${esc(c.section)}</div>` : "",
    c.sub ? `<div class="sub">${bold(c.sub)}</div>` : "",
    c.lines?.length ? `<div class="lines">${c.lines.map(l => `<div class="line">${codeify(l)}</div>`).join("")}</div>` : "",
    c.code ? `<pre><code>${esc(c.code)}</code></pre>` : "",
    c.tags?.length ? `<div class="tags">${c.tags.map(x => `<div class="tag">${esc(x)}</div>`).join("")}</div>` : "",
    `<div class="spacer"></div>`,
    t.showFoot ? `<div class="foot"><span>${esc(footL)}</span>${c.foot ? `<span class="r">${esc(c.foot)}</span>` : ""}</div>` : "",
  ].join("\n      ");

  const body = `<div class="root">${t.grid ? '<div class="grid"></div>' : ""}<div class="z">\n      ${blocks}\n    </div></div>`;
  return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`, width: size.w, height: size.h, full: size.full };
}
