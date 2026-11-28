import fs from 'node:fs/promises';
import path from 'node:path';
import { openGame } from './harness.mjs';

const out = process.argv[2], group = process.argv[3] || 'dive';
if (!out) throw new Error('Provide a directory for the contact sheet frames');
const { browser, page } = await openGame({ noMap: true, hash: '#omnilab', w: 940, h: 390 });
try {
  await page.waitForFunction(() => EFC_OMNI_LAB.draws > 0, null, { timeout: 180000 });
  const ids = await page.evaluate(group => {
    const groupPattern = { dive: /^dive_/, movement: /^(slide_|getup_|sprint_|tactical_sprint$|mantle$|vault$)/, roll: /^prone_roll_/ };
    return EFC_OMNI_CLIPS.filter(clip => groupPattern[group].test(clip.id)).map(clip => clip.id);
  }, group);
  await fs.mkdir(out, { recursive: true });
  for (const id of ids) {
    const frames = await page.evaluate(id => {
      const lab = EFC_OMNI_LAB, clip = EFC_OMNI_CLIPS.find(clip => clip.id === id);
      efcOmniLabSetClip(structuredClone(clip));
      const source = renderer.domElement, result = {};
      const still = document.createElement('canvas');
      const width = Math.floor((innerWidth - lab.panel.offsetWidth) / 2);
      still.width = 280; still.height = Math.round(still.width * innerHeight / width);
      const ctx = still.getContext('2d');
      const save = (label, x) => {
        const scale = source.width / innerWidth;
        ctx.drawImage(source, x * scale, 0, width * scale, source.height, 0, 0, still.width, still.height);
        result[label] = still.toDataURL('image/jpeg', 0.87).split(',')[1];
      };
      for (const [i, part] of [0, 0.38, 1].entries()) {
        lab.time = part * clip.length;
        efcOmniLabDraw(1 / 30);
        save('third-' + i, 0);
        if (/^(dive_land_|slide_|getup_|mantle$|vault$)/.test(id)) save('legs-' + i, width);
      }
      return result;
    }, id);
    await Promise.all(Object.entries(frames).map(([tag, jpg]) => fs.writeFile(path.join(out, id + '-' + tag + '.jpg'), Buffer.from(jpg, 'base64'))));
  }
  console.log('Captured both animation preview views in ' + out);
} finally { await browser.close(); }
