// wechat-cards 入口:读 stdin JSON(item 数组)→ 按「风格 × 尺寸」渲染每条 → Chrome 截图。
// 风格/尺寸优先级:JSON 条目的 style/size > 命令行参数 > green/4x3。
// 用法:echo '<json 数组>' | node ~/Code/scripts/wechat-cards/render.ts [风格] [尺寸] [outDir]
//   风格 green|light|indigo|white · 尺寸 4x3|3x4|1x1|long · 内容字段见 card.ts / samples/。
// 模块:themes.ts(皮肤)· sizes.ts(画布)· card.ts(布局)· util.ts(小工具)。
import { createRequire } from "node:module";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { type Card, buildCard } from "./card.ts";
import { SIZES } from "./sizes.ts";
import { THEMES } from "./themes.ts";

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

async function readStdin(): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const c of process.stdin) chunks.push(c as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const argStyle = args.find(a => THEMES[a]); // 命令行里认得出的风格 = 默认风格
  const argSize = args.find(a => SIZES[a]); // 认得出的尺寸 = 默认尺寸
  const outDir = args.find(a => !THEMES[a] && !SIZES[a]) ?? "."; // 第一个非风格非尺寸参数 = 输出目录(相对名如 pics 也认)

  const raw = await readStdin();
  if (!raw.trim()) {
    console.error("用法:echo '<json 数组>' | node render.ts [green|light|indigo|white] [4x3|3x4|1x1|long] [outDir]");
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
        // Chrome 截图物理高度上限约 16384px:超了从头重复,按内容高动态降 scale
        const h = await page.evaluate(() => (document.querySelector(".root") as HTMLElement).scrollHeight);
        const scale = h * 2 <= 16000 ? 2 : h <= 16000 ? 1 : 16000 / h;
        if (scale !== 2) {
          await page.setViewport({ width: spec.width, height: spec.height, deviceScaleFactor: scale });
          await page.setContent(spec.html, { waitUntil: "domcontentloaded" });
          await new Promise<void>(r => setTimeout(r, 150));
        }
        // 截 .root 元素(height 随内容自适应)而非 fullPage——后者会按视口高补白,内容不足时留白
        const elFull = await page.$(".root");
        if (!elFull) continue;
        await elFull.screenshot({ path: out });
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
