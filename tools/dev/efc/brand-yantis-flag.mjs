// Draws the Yantis resistance flag texture of the menu intro (showcase/intro/yantis-resistance-flag.png): the owner's seahorse coat of
// arms (assets/brand/yantis-resistance-seahorse-coa.svg, white), large and running off the cloth, on a deep teal green (owner, 6 Dec
// 2026: "dark green, almost turquoise", hue from turquoise #30D5C8), daubed with Yantesian slogans in the Yantis script like a rebel
// flag. The slogans use the brush hand of the shooting range's wall text: the glyph tables are read from src/efc/66-efc-range-script.js.
// To change the arms or the slogans, edit the SVG or SLOGANS below and run from the repo root:
//   node tools/dev/efc/brand-yantis-flag.mjs        (needs Playwright with Chromium)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const REPO = process.cwd(), GREEN = process.env.FLAG_GREEN || '#0e4f47';
const OUT = 'showcase/intro/yantis-resistance-flag.png', W = 1024, H = 572;
// Layout as the bench camera reads it (the texture itself is stored turned 180 degrees, see drapeFlag in showcase/intro/workbench.js).
// Arms: centre and height as fractions of the flag; taller than the cloth, so part of it falls off the edge.
const ARMS = { x: 0.3, y: 0.3, h: 1.15, rot: -0.12 };
// The bench shot sees about x 0 to 0.65 and y 0 to 0.5 of this layout (more of the left columns, where the cloth hangs over the edge).
// Slogans in Yantesian (from the anthem, yantis-anthem lyrics): x, y (fractions), cell size (px), angle, paint colour, alpha
const SLOGANS = [
  { text: 'YANTIS VARDO!', x: 0.03, y: 0.05, s: 8.5, rot: -0.05, color: '#efe9da', a: 0.92 },  // Free Yantis!
  { text: 'DZENI VARDO-NA', x: 0.2, y: 0.36, s: 6.5, rot: 0.06, color: '#efe9da', a: 0.86 },   // must be free
  { text: 'TSKHAR MANURI', x: 0.4, y: 0.21, s: 5, rot: -0.12, color: '#b8432f', a: 0.88 },      // hold the hill
  { text: 'GHURO DOMELI', x: 0.02, y: 0.56, s: 5.5, rot: 0.03, color: '#efe9da', a: 0.8 },      // this is your home
];
const src0 = fs.readFileSync(path.join(REPO, 'src/efc/66-efc-range-script.js'), 'utf8');
const table = (name) => Function('return ' + src0.match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\n\\});`))[1])();
const LATIN = table('EFC_GLYPH_LATIN'), YANTIS = table('EFC_GLYPH_YANTIS');
const svg = fs.readFileSync(path.join(REPO, 'assets/brand/yantis-resistance-seahorse-coa.svg'), 'utf8');
const src = 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64');

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<html><body></body></html>');
const data = await page.evaluate(async ({ src, W, H, GREEN, ARMS, SLOGANS, LATIN, YANTIS }) => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), range = (a, b) => a + rnd() * (b - a);
  const img = new Image(); img.src = src; await img.decode();
  const up = document.createElement('canvas'); up.width = W; up.height = H; const g = up.getContext('2d');
  // cloth: the green, a little uneven, as dyed cotton
  g.fillStyle = GREEN; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '0,0,0' : '255,255,255'},${range(0.01, 0.035)})`; g.beginPath(); g.ellipse(range(0, W), range(0, H), range(20, 140), range(6, 40), range(0, 3.14), 0, 6.29); g.fill(); }
  // the arms, large, running off the cloth
  const ah = H * ARMS.h, aw = ah * img.naturalWidth / img.naturalHeight;
  g.save(); g.translate(W * ARMS.x, H * ARMS.y); g.rotate(ARMS.rot); g.globalAlpha = 0.96; g.drawImage(img, -aw / 2, -ah / 2, aw, ah); g.restore();
  // slogans: each glyph cell joined by round brush strokes, on a slant, with jitter; a second dry pass and drips
  const strokes = (rows) => {
    const R = rows.split('|'), on = (c, r) => R[r] !== undefined && R[r][c] === '#', segs = [], dots = [];
    for (let r = 0; r < R.length; r++) for (let c = 0; c < R[r].length; c++) {
      if (!on(c, r)) continue; let l = false;
      if (on(c + 1, r)) { segs.push([c, r, c + 1, r]); l = true; }
      if (on(c, r + 1)) { segs.push([c, r, c, r + 1]); l = true; }
      if (on(c + 1, r + 1) && !on(c + 1, r) && !on(c, r + 1)) { segs.push([c, r, c + 1, r + 1]); l = true; }
      if (on(c - 1, r + 1) && !on(c - 1, r) && !on(c, r + 1)) { segs.push([c, r, c - 1, r + 1]); l = true; }
      if (!l && !on(c - 1, r) && !on(c, r - 1) && !on(c - 1, r - 1) && !on(c + 1, r - 1)) dots.push([c, r]);
    }
    return { segs, dots };
  };
  const glyph = (ch) => (ch === ' ' ? null : YANTIS[ch.toLowerCase()] || LATIN[ch.toUpperCase()] || null);
  for (const S of SLOGANS) {
    const s = S.s, x0 = W * S.x, y0 = H * S.y;
    g.save(); g.translate(x0, y0); g.rotate(S.rot); g.lineCap = g.lineJoin = 'round';
    for (const pass of [0, 1]) {
      g.strokeStyle = g.fillStyle = S.color; g.globalAlpha = pass ? S.a * 0.35 : S.a; g.lineWidth = s * (pass ? 0.45 : 0.85);
      let x = 0;
      for (const ch of S.text) {
        const rows = glyph(ch); if (!rows) { x += 4 * s; continue; }
        const G = strokes(rows), P = (c, r) => [x + (c + 0.5) * s + (3.5 - r) * s * 0.2 + range(-0.16, 0.16) * s + pass * s * 0.18, (r + 0.5) * s + range(-0.16, 0.16) * s - pass * s * 0.12];
        g.beginPath(); for (const [c0, r0, c1, r1] of G.segs) { const a = P(c0, r0), b = P(c1, r1); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
        for (const [c, r] of G.dots) { const a = P(c, r); g.beginPath(); g.arc(a[0], a[1], g.lineWidth * 0.55, 0, 6.29); g.fill(); }
        // a drip now and then from the bottom of a letter
        if (!pass && rnd() < 0.3) { const dx = x + range(1, 4) * s, len = range(1.5, 5) * s; g.lineWidth = s * range(0.18, 0.32); g.beginPath(); g.moveTo(dx, 6.4 * s); g.lineTo(dx + range(-0.2, 0.2) * s, 6.4 * s + len); g.stroke(); g.beginPath(); g.arc(dx, 6.4 * s + len, g.lineWidth * 0.7, 0, 6.29); g.fill(); g.lineWidth = s * 0.85; }
        x += 6.2 * s;
      }
    }
    // splatter round the slogan
    for (let i = 0; i < 40; i++) { g.globalAlpha = S.a * range(0.3, 0.9); g.beginPath(); g.arc(range(-2, S.text.length * 6.2 + 2) * s, range(-3, 10) * s, range(0.4, 2.2) * (s / 8), 0, 6.29); g.fill(); }
    g.restore();
  }
  // worn paint: specks of the green showing through every white
  g.globalAlpha = 1; g.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(14,79,71,${range(0.15, 0.6)})`; g.fillRect(range(0, W), range(0, H), range(1, 4), range(1, 3)); }
  g.globalCompositeOperation = 'source-over';
  // stored turned 180 degrees for the drape
  const c = document.createElement('canvas'); c.width = W; c.height = H; const o = c.getContext('2d');
  o.translate(W, H); o.rotate(Math.PI); o.drawImage(up, 0, 0);
  return c.toDataURL('image/png').split(',')[1];
}, { src, W, H, GREEN, ARMS, SLOGANS, LATIN, YANTIS });
fs.writeFileSync(path.join(REPO, OUT), Buffer.from(data, 'base64'));
console.log('wrote', OUT, W + 'x' + H, GREEN);
await browser.close();
