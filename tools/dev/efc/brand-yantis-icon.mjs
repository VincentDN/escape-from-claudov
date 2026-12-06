// Draws the site icons from the owner's Yantis resistance seahorse arms (assets/brand/yantis-resistance-seahorse-coa.svg, owner, 6 Dec
// 2026), replacing the Kotwica icons: the white seahorse on the flag's deep teal green, in the style of the Partisan lambda icon (tile with
// a 1-unit white border and a dithered drop shadow). Writes assets/icon/*.png, assets/icon/favicon.ico and showcase/assets/img/favicon.svg.
// Run from the repo root:  node tools/dev/efc/brand-yantis-icon.mjs   (needs Playwright with Chromium; the ICO is written by Pillow)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const REPO = process.cwd(), GREEN = '#0e4f47', SHADOW = '#0a1a17', WHITE = '#ffffff';
const raw = fs.readFileSync(path.join(REPO, 'assets/brand/yantis-resistance-seahorse-coa.svg'), 'utf8');
const vb = raw.match(/viewBox="([^"]+)"/)[1].split(/\s+/).map(Number);
const inner = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<defs>[\s\S]*?<\/defs>/, '').replace(/<!--[\s\S]*?-->/g, '')
  .replace(/class="cls-1"/g, `fill="${WHITE}"`);
// the arms fitted to a box of height bh centred on (cx, cy)
function arms(cx, cy, bh) { const bw = bh * vb[2] / vb[3]; return `<svg x="${(cx - bw / 2).toFixed(3)}" y="${(cy - bh / 2).toFixed(3)}" width="${bw.toFixed(3)}" height="${bh.toFixed(3)}" viewBox="${vb.join(' ')}">${inner}</svg>`; }
const FRAMED = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" shape-rendering="geometricPrecision">'
  + `<defs><pattern id="d" width="2" height="2" patternUnits="userSpaceOnUse"><rect width="1" height="1" fill="${SHADOW}"/><rect x="1" y="1" width="1" height="1" fill="${SHADOW}"/></pattern></defs>`
  + '<rect x="3" y="3" width="28" height="28" fill="url(#d)" shape-rendering="crispEdges"/>'
  + `<rect x=".5" y=".5" width="28" height="28" fill="${GREEN}" stroke="${WHITE}" stroke-width="1" shape-rendering="crispEdges"/>${arms(14.5, 14.5, 23)}</svg>\n`;
const MASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" fill="${GREEN}"/>${arms(16, 16, 19)}</svg>\n`;
async function rasterise(svgText, size, file) {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<html><body style="margin:0;background:transparent">${svgText.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
  await p.screenshot({ path: file, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  await b.close();
}
for (const [file, size, art] of [['favicon-64', 64, FRAMED], ['favicon-96', 96, FRAMED], ['apple-touch-icon', 180, FRAMED], ['icon-192', 192, FRAMED],
  ['icon-512', 512, FRAMED], ['maskable-192', 192, MASK], ['maskable-512', 512, MASK], ['favicon-256.tmp', 256, FRAMED]]) {
  await rasterise(art, size, path.join(REPO, `assets/icon/${file}.png`)); console.log('wrote', `assets/icon/${file}.png`);
}
fs.writeFileSync(path.join(REPO, 'showcase/assets/img/favicon.svg'), FRAMED); console.log('wrote showcase/assets/img/favicon.svg');
const tmp = path.join(REPO, 'assets/icon/favicon-256.tmp.png');
execFileSync('python3', ['-I', '-c', 'import sys;from PIL import Image;Image.open(sys.argv[1]).save(sys.argv[2],sizes=[(16,16),(32,32),(48,48)])',
  tmp, path.join(REPO, 'assets/icon/favicon.ico')]);
fs.unlinkSync(tmp); console.log('wrote assets/icon/favicon.ico');
