// Usage: node scripts/screenshot.mjs <file-or-url> <width,width,...> [name]
// Saves full-page and per-[data-section] PNGs to .tmp/screens/.
import puppeteer from "puppeteer";
import { mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [target = "http://localhost:3000/", widthsArg = "1440,390", name = "page"] = process.argv.slice(2);
const url = /^https?:/.test(target) ? target : pathToFileURL(resolve(target)).href;
const widths = widthsArg.split(",").map(Number);
const out = resolve(".tmp/screens");
await mkdir(out, { recursive: true });

// Use an installed Chrome/Edge if Puppeteer's own browser wasn't downloaded.
const local = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
const browser = await puppeteer.launch(local ? { executablePath: local } : {});
for (const width of widths) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: width < 600 ? 844 : 900, deviceScaleFactor: 1 });
  // THEME=light or THEME=dark forces a theme; otherwise the page follows the system setting.
  if (process.env.THEME) await page.evaluateOnNewDocument((t) => localStorage.setItem("theme", t), process.env.THEME);
  await page.goto(url, { waitUntil: "networkidle2", timeout: 60000 }).catch((e) => console.warn("load:", e.message));
  await new Promise((r) => setTimeout(r, 1200));
  await page.screenshot({ path: `${out}/${name}-${width}-full.png`, fullPage: true });
  for (const el of await page.$$("[data-section]")) {
    const id = await el.evaluate((n) => n.dataset.section);
    const box = await el.boundingBox();
    if (box && box.width && box.height) await el.screenshot({ path: `${out}/${name}-${width}-${id}.png` });
  }
  await page.close();
  console.log(`saved ${name} @ ${width}px`);
}
await browser.close();
