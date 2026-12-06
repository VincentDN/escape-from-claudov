// Draws the Yantis resistance flag texture of the menu intro (showcase/intro/yantis-resistance-flag.png): the owner's seahorse coat of
// arms (assets/brand/yantis-resistance-seahorse-coa.svg, white) on a deep teal green (owner, 6 Dec 2026: "dark green, almost turquoise",
// hue from turquoise #30D5C8). To change the arms, replace that SVG and run from the repo root:
//   node tools/dev/efc/brand-yantis-flag.mjs        (needs Playwright with Chromium)
// Optional: FLAG_GREEN=#rrggbb, FX / FY (emblem centre, fractions of the texture) and FS (emblem height, fraction of the texture height).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const REPO = process.cwd(), GREEN = process.env.FLAG_GREEN || '#0e4f47';
// emblem centre and height on the texture, tuned against the bench shot (the Kotwica sat at .6, .76)
const EMBLEM = { x: +(process.env.FX || 0.6), y: +(process.env.FY || 0.74), size: +(process.env.FS || 0.4) };
const svg = fs.readFileSync(path.join(REPO, 'assets/brand/yantis-resistance-seahorse-coa.svg'), 'utf8');
const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');
const OUT = 'showcase/intro/yantis-resistance-flag.png', W = 760, H = 424;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
const data = await page.evaluate(async ({ src, W, H, GREEN, EMBLEM }) => {
  const img = new Image(); img.src = src; await img.decode();
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  // The intro drapes this texture turned 180 degrees (flipY off, see drapeFlag in showcase/intro/workbench.js), so the arms are
  // drawn upside down here to read the right way up from the bench camera.
  g.fillStyle = GREEN; g.fillRect(0, 0, W, H);
  const h = H * EMBLEM.size, w = h * img.naturalWidth / img.naturalHeight;
  g.save(); g.translate(W * EMBLEM.x, H * EMBLEM.y); g.rotate(Math.PI); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
  return c.toDataURL('image/png').split(',')[1];
}, { src, W, H, GREEN, EMBLEM });
fs.writeFileSync(path.join(REPO, OUT), Buffer.from(data, 'base64'));
console.log('wrote', OUT, W + 'x' + H, GREEN);
await browser.close();
