# wechat-cards

把 JSON 内容渲成**微信公众号能用的配图卡 PNG**:评论卡、正文贴图、周报海报、头条封面、更新日志……一套工具全包。基于 puppeteer-core + 本机 Chrome,2x 高清。

## 正交模型:风格 × 尺寸 × 内容

每条内容在 JSON 里自带 `style` / `size`,一个文件能混不同风格尺寸。

- **风格**:`green`(黑绿)· `light`(浅)· `indigo`(靛)· `white`(更新日志)· `claude`(米白橙)· `orange`(橙底手册风)
- **尺寸**:`4x3`(评论区横图)· `3x4`(正文竖贴图)· `1x1`(方)· `cover`(头条封面 2.35:1)· `long`(自适应长图)

## 用法

```bash
# 通用卡:每条 JSON 自带 style/size
cat content.json | node render.ts /tmp/out
```

**专用渲染器**(关键场景精调):

- `poster.ts` —「一周 Codex/Claude」周报海报(竖版 + 彩字 + 左侧时间线)
- `article.ts` —「正文贴图卡」长文按渲染高度自动分页多张
- `codex-cover.ts` —「Codex 官网风」头条封面(白底 + 紫蓝粉光晕 + 近黑大标题)

产物落 `<outDir>/<风格>-<尺寸>-NN.png`。

## 依赖

- 包管理 **pnpm**:`pnpm install`(装 `@types/node`)
- **puppeteer-core**:复用同目录体系里 `x-collect` 的(`createRequire` 借,不重复装)
- 本机 **Chrome**;环境变量 `BRAND_NAME` / `CARD_FOOT` / `CHROME` 等

## 作为 Claude Code / Codex skill

把仓库克隆进 skills 目录(`~/.codex/skills/` 或 `~/.claude/skills/`),AI 读 `SKILL.md` 后,你说需求(「配一组评论卡」「出周报海报」)它就自动挑渲染器出图。

## 📣 关于作者 & 支持

这套工具来自我运营的两个公众号,欢迎关注 👇

- **Codexx** —— Codex 铁粉中文社区
- **ClaudeDevs** —— Claude 中文社区

<img src="promo/codexx-qrcode.jpg" width="160" alt="Codexx 公众号"> &nbsp;&nbsp; <img src="promo/claudedevs-qrcode.jpg" width="160" alt="ClaudeDevs 公众号">

如果这些工具帮到你,欢迎请我喝杯咖啡 ☕

<img src="promo/wx_qr.png" width="200" alt="微信"> &nbsp;&nbsp; <img src="promo/ali_qr.png" width="200" alt="支付宝">
