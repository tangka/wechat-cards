---
name: wechat-cards
description: 公众号贴图渲染器——风格(green/light/indigo/white)× 尺寸(4:3/3:4/1:1/long)× 通用内容卡;每条 JSON 自带 style/size,一处出所有公众号配图(评论区卡、正文贴图、周报海报、更新日志等)。给公众号稿配图时用。
---

正交模型:**风格 × 尺寸 × 通用内容**。**每条内容在 JSON 里自带 `style`/`size`**(自描述,一个文件能混不同风格/尺寸);命令行参数只是没写时的兜底默认。puppeteer-core(复用 x-collect)+ 本机 Chrome,2x 高清。真身 `~/Code/scripts/wechat-cards`,双软链 `.claude`/`.agents`。

## 风格 × 尺寸

- 风格(皮肤):`green`(黑绿渐变)· `light`(浅)· `indigo`(靛)· `white`(白底 release-notes)· `claude`(米白底 + 赤陶橙,Claude/Anthropic 官网风)· `orange`(纯橙底 + 米白外边框 + 黑字,手册/封面风)
- 排版语言随皮肤变(bullet `•`/`›`、是否关注栏、标题字号),见 `themes.ts`
- 尺寸(画布):`4x3`(评论区横 1080×810)· `3x4`(正文竖 1080×1440)· `1x1`(方 1080×1080)· `cover`(头条封面 1080×460,2.35:1)· `long`(高度随内容自适应,贴合不留白——文章横版辅助插图首选)

```bash
# 推荐:每条 JSON 写好 style/size,命令行无需参数
cat ~/Code/scripts/wechat-cards/samples/weekly.json | node ~/Code/scripts/wechat-cards/render.ts /tmp/out
# 命令行参数 = 没写 style/size 的条目的默认值(可选,位置无关)
echo '<json>' | node ~/Code/scripts/wechat-cards/render.ts green 4x3 /tmp/out
```
产物 `<outDir>/<风格>-<尺寸>-NN.png`。优先级:**JSON 条目的 style/size > 命令行参数 > green/4x3**。

## 内容字段(stdin JSON 是 item 数组,字段都可选、按需出现)

- `style` 风格、`size` 尺寸 —— 每条自带;不写则用命令行/默认
- `brand` `{main, sub?}` 顶部栏目头(logo + 主名/副名,如 一周 Codex / CODEX·WEEKLY);`pill` 右上胶囊标签 —— 周报海报用
- `kicker` 顶部小标题(栏目头)
- `title` 标题:字符串,或**彩字多行** `[[{t,c}]]`(c=`w`/`g`绿/`r`红;白/浅底下 w 自动转深色)
- `version` 版本号(标题下灰字);`section` 分节小标题(如「新功能」);`sub` 副文案(`**x**` 加粗)
- `lines[]` 要点列表(bullet 随皮肤;文本内反引号 `code` 渲成代码片段);`code` 整段代码框
- `tags[]` 标签网格(2 列);`footL` 关注栏左侧(默认「关注 Codexx」,可整句自定义/日期);`foot` 关注栏右侧

## 常见场景 → 组合(samples/ 已写好 style/size,直接 `cat ... | render.ts`)

| 场景 | style × size | 主要用的块 |
|---|---|---|
| 评论区补充卡 | 任意 × `4x3` | kicker + title + lines + code |
| 正文技巧贴图 | green × `3x4` | kicker + title + lines |
| 周报海报 | green × `3x4` | 彩字 title + sub + tags |
| 官方更新日志 | white × `long` | title + version + lines |

## 比例 / 安全区 + 收益(务必遵守)

- **评论区图**横 `4x3`:微信缩略图按 4:3 居中裁剪(~1.33:1),内容别贴边留安全区。
- **正文贴图**竖 `3x4`;**长图** `long` 高度自适应(带 16384px 截图上限降级)。
- **收益**:配评论区图的文章收益最高(流量主实证)。每篇正文外必做一组 `4x3` 评论卡贴评论区,底部带「关注 Codexx」引导。

env:`BRAND_NAME`(默认 Codexx)、`CARD_FOOT`、`X_COLLECT_DIR`、`CHROME`。X 封面另见 `x-cover`(数据驱动,不在此)。

## 专用渲染器(关键场景,不走通用卡)

重设计、要精确还原的场景单独留专用脚本(原模板精调字号,通用卡那套会偏小):

- `poster.ts` —「一周 Codex」周报海报(竖 720×960,黑绿渐变 + 彩字大标题 + 标签卡)。
  ```bash
  cat ~/Code/scripts/wechat-cards/samples/poster.json | node ~/Code/scripts/wechat-cards/poster.ts [outDir]
  ```
  item: `{ pill, kicker, title:[[{t,c}]], sub, tags[], date, foot }`

- `article.ts` —「正文贴图卡」(竖 720×960,green/light/indigo):封面 + 正文**按实际渲染高度自动分页**多张。长网页/长文走纯段落排版(通用卡的 bullet 列表不适合长正文)。`web-collect` 抓网页后即委托它出卡。
  ```bash
  cat <article.json> | node ~/Code/scripts/wechat-cards/article.ts [green|light|indigo] [outDir]
  ```
  json: `{ title, paras:string[], brand?, date?, theme?, hook? }`(单对象或数组);产物 `<outDir>/cards/NN.png`(01 封面 + 02..N 正文)。

- `codex-cover.ts` —「Codex 官网风图文头条封面」(横 2.35:1,1080×460 @2x):纯白底 + 右上紫蓝粉柔光晕 + 近黑无衬线大标题 + 大写灰 kicker + 等宽 chip + 黑色胶囊。模仿 developers.openai.com/codex,**Codexx 文章封面专用**(通用卡的深绿/暖色出不来这种极简白调)。
  ```bash
  echo '<json>' | BRAND_NAME=Codexx node ~/Code/scripts/wechat-cards/codex-cover.ts [outDir]
  ```
  item: `{ kicker, title:string|string[](多行), sub?, pill?, brand?, foot? }`(sub 里 `**x**` 黑加粗、`` `x` `` 等宽 chip);单对象或数组,产物 `<outDir>/codex-cover-NN.png`。

通用卡(`render.ts` 风格×尺寸)管简单场景:评论卡 / 更新日志 / 技巧贴图等。
