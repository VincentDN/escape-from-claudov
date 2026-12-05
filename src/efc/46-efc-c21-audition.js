/* Escape From Claudov C21 listening page for the owner: every ElevenLabs take of the C21-5 batch (packs realism_fire and
   realism_body), take by take, dry through the game's loader. Open the built game with the address ending in #c21.
   Batch log and retake list: docs/audio/c21/README.md. Inactive unless the address ends in #c21. */
const EFC_C21_CUES = [
  ['Gunfire sweeteners (blended under real recordings, never alone)', [
    ['a1', 'A1 rifle shot in a small concrete room, body-mic clipping'], ['a2', 'A2 rifle shot in a concrete corridor, flutter echo'],
    ['a3', 'A3 rifle shot from 400 m across farmland (new take 5 Dec)'], ['a4', 'A4 distant firefight loop (new take 5 Dec)'],
    ['a5', 'A5 bullet crack past the ear (new take 5 Dec)'], ['a6', 'A6 bullet into a brick wall, chips and dust']]],
  ['Wounded and dying, man', [
    ['b1', 'B1 hit: grunt and gasp'], ['b2', 'B2 badly wounded: scream into ragged breathing'], ['b3', 'B3 choking, wet laboured breathing'],
    ['b4', 'B4 dying: last exhale and rattle'], ['b5', 'B5 downed moaning loop (new take 5 Dec)'], ['b6', 'B6 hit in the stomach: cough and groan (two more takes 5 Dec)']]],
  ['Wounded and dying, woman', [
    ['b7', 'B7 hit: grunt and gasp'], ['b8', 'B8 badly wounded: scream into ragged breathing'], ['b9', 'B9 choking, wet laboured breathing'],
    ['b10', 'B10 dying: last exhale and rattle'], ['b11', 'B11 downed moaning loop (new take 5 Dec)'], ['b12', 'B12 hit in the stomach: cough and groan']]],
  ['Player and through walls', [
    ['b13', 'B13 player breathing after being shot (new take 5 Dec)'], ['b14', 'B14 panicked shouting through a wall (new take 5 Dec)']]],
  ['Gore and body', [
    ['c1', 'C1 bullet into a body, wet impact, cloth tearing'], ['c2', 'C2 headshot crack (new take 5 Dec)'], ['c3', 'C3 bone snapping'],
    ['c4', 'C4 blood spatter on concrete'], ['c5', 'C5 dripping loop (new take 5 Dec)'], ['c6', 'C6 body in gear collapsing on concrete'],
    ['c7', 'C7 body collapsing on mud and leaves'], ['c8', 'C8 shotgun blast into a body']]],
  ['Body-mic and player', [
    ['d1', 'D1 wind buffet loop (new take 5 Dec)'], ['d2', 'D2 gear rustle loop (new take 5 Dec)'],
    ['d3', 'D3 ear ringing (new take 5 Dec)'], ['d4', 'D4 heartbeat loop (new take 5 Dec)']]],
];
const EFC_C21_PACKS = ['realism_fire', 'realism_body', 'realism_space']; // C21-11 scenes need the IRs too (63-efc-c21-scenes.js)
let efcC21Src = null;

function efcC21Status(msg) {
  const el = document.getElementById('efcC21St'); if (!el) return;
  const st = EFC_C21_PACKS.map((k) => k + ': ' + ((typeof SFX !== 'undefined' && SFX.state.get(k)) || { s: 'not started' }).s).join(' | ');
  el.textContent = (msg ? msg + ' | ' : '') + st;
}
function efcC21Start() {
  if (typeof initAudio !== 'function') return;
  initAudio(); if (typeof sfxGate === 'function' && AU.ctx) sfxGate(true);
  if (typeof sfxBootGame === 'function') sfxBootGame(); // the weapon pack: real gunshots and the engine reverbs for the scenes
  for (const k of EFC_C21_PACKS) if (SFX_PACKS[k]) sfxLoad(k).then(() => { efcC21Status(); efcC21Render(); });
  efcC21Status();
}
function efcC21Play(bank, i) {
  if (!AU.ready) efcC21Start();
  const takes = SFX.bank.get('c21_' + bank);
  if (!takes || !takes[i]) return efcC21Status('still loading');
  if (efcC21Src) try { efcC21Src.s.stop(); } catch (e) { /* already ended */ }
  efcC21Src = sfxPlay('c21_' + bank, AU.ctx.destination, AU.ctx.currentTime, { e: takes[i], gain: 0.8 });
  efcC21Status(`playing c21_${bank}-${i + 1}, ${takes[i].d.toFixed(2)} s`);
}
function efcC21Html() {
  let h = '<h1>Escape From Claudov: C21 combat sound takes</h1><p>Every ElevenLabs take of the C21-5 batch, dry (no room, no distance). '
    + 'Each button plays one take; its label is the take number and length. Notes in brackets come from the batch log '
    + '(docs/audio/c21/README.md). Headphones at a moderate volume: the gunfire takes peak near full scale.</p>'
    + '<p><button data-a="start">Start audio</button> <span id="efcC21St"></span></p>';
  for (const [title, cues] of EFC_C21_CUES) {
    h += `<h2>${title}</h2><table>`;
    for (const [bank, label] of cues) {
      const takes = (typeof SFX !== 'undefined' && SFX.bank.get('c21_' + bank)) || [];
      const btns = takes.length ? takes.map((t, i) => `<button data-a="${bank}:${i}">${i + 1} (${t.d.toFixed(1)} s)</button>`).join('')
        : '<button disabled>press Start audio</button>';
      h += `<tr><th>${label}</th><td>${btns}</td></tr>`;
    }
    h += '</table>';
  }
  if (typeof efcC21ScenesHtml === 'function') h += efcC21ScenesHtml();
  return h;
}
function efcC21Render() { const el = document.getElementById('efcC21'); if (el) { el.innerHTML = efcC21Html(); efcC21Status(); } }
function efcC21Click(e) {
  const b = e.target.closest && e.target.closest('button'); if (!b || !b.dataset.a) return;
  if (b.dataset.a === 'start') return efcC21Start();
  if (b.dataset.a.startsWith('sc:')) return efcC21Scene(b.dataset.a.slice(3));
  const [bank, i] = b.dataset.a.split(':'); efcC21Play(bank, +i);
}
function efcC21Open() {
  if (document.getElementById('efcC21')) return;
  const el = document.createElement('div'); el.id = 'efcC21';
  el.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:auto;background:#111;color:#eee;font:14px/1.4 system-ui,sans-serif;padding:16px 24px';
  const css = document.createElement('style');
  css.textContent = '#efcC21 table{border-collapse:collapse;margin-bottom:12px}#efcC21 th{text-align:left;font-weight:normal;padding:2px 12px 2px 0;min-width:420px}'
    + '#efcC21 button{font:inherit;padding:3px 10px;margin:1px;background:#2a2a2a;color:#eee;border:1px solid #555;border-radius:4px;cursor:pointer}'
    + '#efcC21 button:disabled{opacity:.4;cursor:default}#efcC21 button:focus-visible{outline:2px solid #fc3}#efcC21 h2{margin:18px 0 6px;font-size:16px}';
  document.head.appendChild(css); document.body.appendChild(el);
  el.addEventListener('click', efcC21Click);
  efcC21Render();
}
if (typeof location !== 'undefined' && location.hash === '#c21' && typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', efcC21Open); else setTimeout(efcC21Open, 0);
}
