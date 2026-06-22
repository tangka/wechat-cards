# /wechat-cards

Slash entry for the **wechat-cards** skill. Authoritative instructions live in `SKILL.md` at the project root — read it first, then pick the renderer.

## Routing $ARGUMENTS

| 你说的需求 | 渲染器 |
|---|---|
| 给文章配一组评论区卡 | 通用卡 `render.ts`(green 4x3) |
| 出一张周报海报 | `poster.ts`(竖版 + 彩字 + 左侧时间线) |
| 正文配几张竖版贴图 | `article.ts`(长文自动分页) |
| Codex 官网风头条封面 | `codex-cover.ts` |
| 其它(自带 style/size 的 JSON) | `render.ts` |

源码在项目根目录;克隆进 `~/.codex/skills/wechat-cards` 或 `~/.claude/skills/wechat-cards`,`pnpm install`。puppeteer 借 x-collect。
