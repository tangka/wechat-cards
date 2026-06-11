---
name: wechat-cards
description: 公众号贴图渲染器——风格(green/light/indigo/white)× 尺寸(4:3/3:4/1:1/long)× 通用内容卡,一处出所有公众号配图(评论区卡、正文贴图、周报海报、更新日志等)。给公众号稿配图时用。
---

正交模型:**风格(皮肤) × 尺寸(画布) × 通用内容**。同一份内容,任意 风格×尺寸 组合渲染。用 puppeteer-core(复用 x-collect)+ 本机 Chrome,产物 2x 高清。真身 `~/Code/scripts/wechat-cards`,双软链 `.claude`/`.agents`。

## 风格 × 尺寸

- 风格(皮肤):`green`(黑绿渐变)· `light`(浅)· `indigo`(靛)· `white`(白底 release-notes)
- 尺寸(画布):`4x3`(评论区横 1080×810)· `3x4`(正文竖 1080×1440)· `1x1`(方 1080×1080)· `long`(长图,高自适应)

```bash
echo '<json 数组>' | node ~/Code/scripts/wechat-cards/render.ts <风格> <尺寸> [outDir]
cat ~/Code/scripts/wechat-cards/samples/weekly.json | node ~/Code/scripts/wechat-cards/render.ts green 3x4 /tmp/out
```
产物 `<outDir>/<风格>-<尺寸>-NN.png`,JSON 数组每项一张。

## 通用内容字段(stdin JSON 是 item 数组,字段都可选、按需出现)

- `kicker` 顶部小标题(栏目头)
- `title` 标题:字符串,或**彩字多行** `[[{t,c}]]`(c=`w`/`g`绿/`r`红;白/浅底下 w 自动转深色)
- `version` 版本号(更新日志类,标题下灰字)
- `sub` 副文案(`**x**` 加粗)
- `lines[]` 要点列表(› bullet;文本内反引号 `code` 渲成代码片段)
- `code` 整段代码框
- `tags[]` 标签网格(2 列)
- `foot` 底部右侧

## 常见场景 → 推荐组合(samples/ 有示例)

| 场景 | 风格 × 尺寸 | 主要用的块 |
|---|---|---|
| 评论区补充卡 | 任意 × `4x3` | kicker + title + lines + code |
| 正文技巧贴图 | green × `3x4` | kicker + title + lines |
| 周报海报 | green × `3x4` | 彩字 title + sub + tags |
| 官方更新日志 | white × `long` | title + version + lines |

## 比例 / 安全区 + 收益(务必遵守)

- **评论区图**横 `4x3`:微信缩略图按 4:3 居中裁剪(实测框 ~1.33:1),内容别贴边留安全区。
- **正文贴图**竖 `3x4`;**长图** `long` 高度自适应(带 16384px 截图上限降级,超长不重复)。
- **收益**:配评论区图的文章收益最高(流量主实证)。每篇正文外必做一组 `4x3` 评论卡贴评论区,底部带「关注 Codexx」引导(留人多刷广告)。

env:`BRAND_NAME`(默认 Codexx)、`CARD_FOOT`(底部左)、`X_COLLECT_DIR`、`CHROME`。X 封面另见 `x-cover`(数据驱动,不在此)。
