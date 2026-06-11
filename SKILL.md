---
name: wechat-cards
description: 公众号贴图「一处」渲染器——评论卡 / 技巧贴图 / 周报海报 / 更新日志四种风格集中在 render.ts,stdin JSON 入口。当要给公众号稿配图(评论区补充卡、技巧贴图、周报海报、官方更新日志中文版)时用。
---

公众号所有贴图风格集中一处。`render.ts` 统一入口,内容走 stdin JSON,用 puppeteer-core(复用 x-collect,免装)+ 本机 Chrome 截图,产物 2x 高清。

## 风格索引(场景 → 风格)

| 风格 | 形态 | 何时用 | 变体 |
|---|---|---|---|
| `comment` | 横 4:3(1080×810) | 评论区补充卡:留人多刷广告 + 引导关注 | `green` / `light` / `indigo` |
| `tips` | 竖(720×960,黑绿) | 「避坑 / 技巧」系列(1 张封面 + 多张 tip) | — |
| `weekly` | 竖(720×960,黑绿渐变) | 「一周 Codex」周报海报(本周大事盘点) | — |
| `changelog` | 竖(白底,高度自适应) | 官方更新日志中文版(App release notes 风) | — |

## 比例 / 安全区(务必遵守)

- **正文贴图**:竖版 **3:4**(720×960)——`tips` / `weekly` / `changelog`(白底自适应高度)。
- **评论区图**:横版 **4:3**(1080×810)——`comment`。微信评论区缩略图按 4:3 居中裁剪(实测框 ~1.33:1),宽横版会被切左右、1:1 会被切上下;**内容别贴边留安全区**。
- **收益要点**:配评论区图的文章收益最高(流量主实证)。每篇正文之外,**必做一组 `comment` 4:3 卡**贴评论区,底部带「关注 Codexx」引导(留人多刷广告)。

## 用法

真身在 `~/Code/scripts/wechat-cards/`(软链到 `.claude/skills` 和 `.agents/skills`);命令用真身路径,跨 agent 通用。依赖:x-collect 的 puppeteer-core + 本机 Chrome。`X_COLLECT_DIR`(默认 `~/Code/scripts/x-collect`)、`CHROME`、`BRAND_NAME`(默认 `Codexx`)、`CARD_FOOT`(评论卡底部)可用 env 覆盖。

```bash
echo '<json 数组>' | node ~/Code/scripts/wechat-cards/render.ts <风格> [变体] [outDir]
# demo / 手编:改 samples 下的 JSON 再跑
cat ~/Code/scripts/wechat-cards/samples/changelog.json | node ~/Code/scripts/wechat-cards/render.ts changelog
cat ~/Code/scripts/wechat-cards/samples/comment.json   | node ~/Code/scripts/wechat-cards/render.ts comment light /tmp/out
```

产物 `<outDir>/<风格>-NN.png`,JSON 数组每个元素一张图。

## 各风格 item schema(stdin JSON 是 item 数组)

- **comment**:`{ title, lines: [], code? }` — 默认 4:3 卡;命令末尾加 `long` 出**长图**(要点多放不下 4:3 时高度自适应,如 `render.ts comment green long`,含截图上限降级)
- **tips**:`{ kind: "cover"|"tip", title?: [[{t,c}]], sub?, head?, lines?: [], badge? }` — `c` = `w`白/`g`绿/`r`红;`sub` 里 `**x**` 加粗
- **weekly**:`{ pill, kicker, title: [[{t,c}]], sub, tags: [], date, foot }` — `sub` 里 `**x**` 加粗
- **changelog**:`{ date, title, version, section, items: [] }` — `items` 文本里用反引号 `` `x` `` 渲成灰底代码框

两种用法:**Claude 自动**(按稿子生成 JSON 喂 stdin)或 **手编**(改 `samples/<风格>.json` 再跑)。

> 由 comment-cards skill + 贴图模板库(技巧贴图/周报海报/更新日志)合并而来。X 封面另见 `x-cover`(数据驱动,读 post.json),不在此。
