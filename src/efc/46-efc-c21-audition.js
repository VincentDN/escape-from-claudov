/* Escape From Claudov C21 listening page for the owner: every ElevenLabs take of the C21-5 batch (packs realism_fire and
   realism_body), take by take, dry through the game's loader, and the real gun recordings by distance (C21-1: near, mid, far, very far). Open the built game with the address ending in #c21.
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
    ['c1', 'C1 bullet into a body, wet impact, cloth tearing (takes 2 and 3: Freesound CC0 meat impacts)'], ['c2', 'C2 headshot crack (new take 5 Dec)'], ['c3', 'C3 bone snapping (takes 2 to 4: Freesound CC0 celery bone breaks)'],
    ['c4', 'C4 blood spatter on concrete'], ['c5', 'C5 dripping loop (new take 5 Dec)'], ['c6', 'C6 body in gear collapsing on concrete'],
    ['c7', 'C7 body collapsing on mud and leaves'], ['c8', 'C8 shotgun blast into a body']]],
  ['Body-mic and player', [
    ['d1', 'D1 wind buffet loop (new take 5 Dec)'], ['d2', 'D2 gear rustle loop (new take 5 Dec)'],
    ['d3', 'D3 ear ringing (new take 5 Dec)'], ['d4', 'D4 heartbeat loop (new take 5 Dec)']]],
  ['Magazine check and reloads, close-mic (new 5 Dec: hold R, the opening check, layered on reloads)', [
    ['m1', 'M1 magazine release button'], ['m2', 'M2 magazine dragged slowly out of the well'], ['m3', 'M3 rounds shifting in the magazine'],
    ['m4', 'M4 thumb pressing the top round'], ['m5', 'M5 magazine guided back in, latch'], ['m6', 'M6 palm slap seating the magazine'],
    ['m7', 'M7 glove and sling rustle as the rifle rolls over']]],
  ['Own gunshots (6 Dec: every gun now fires G3/G4, the AK pair, pitched and levelled by calibre; open take under the sky, street take in streets and indoors)', [
    ['g1', 'G1 M4 open air, long rolling echo'], ['g2', 'G2 M4 narrow street, slapback and flutter'], ['g3', 'G3 AK open air, long rolling echo'],
    ['g4', 'G4 AK narrow street, slapback and flutter'], ['g5', 'G5 MP5 open air, rolling echo'], ['g6', 'G6 MP5 narrow street, slapback and flutter']]],
  ['Hit marker and kill confirm, synthesised (new 5 Dec: plays with the X at screen centre in raids)', [
    ['h1', 'H1 hit tick'], ['h2', 'H2 headshot tick'], ['h3', 'H3 kill confirm']]],
];
/* C21-1 real guns: [engine bank, label]; each row plays the near take (pack armes) and the mid and far bands (realism_fire) */
const EFC_C21_GUNS = [
  ['ak', 'AK-47, also SKS and StG 44 (AK-47 7.62x39)'], ['rifle', 'M4 (AR-15 5.56)'], ['famas', 'FAMAS (AR-15, pitched up)'],
  ['battle', 'SCAR-H (Springfield 1917 .30-06)'], ['smg', 'MP5 (Carl Gustav M45 9 mm)'], ['mp7', 'MP7 (M45, pitched up)'],
  ['smg45', 'UMP-45 (PPSh)'], ['vector', 'Vector (PPSh)'], ['dmr', 'SVD (Mosin-Nagant 7.62x54R)'], ['sniper', 'L96 (Tikka T3 .30-06)'],
  ['sniper50', 'Barrett (Mosin-Nagant, pitched down)'], ['shotgun', 'M1014 and 870 (Benelli Nova 12 ga)'], ['aa12', 'AA-12 (Winchester Model 12)'],
  ['pistol', 'M9 (Walther PPQ 9 mm)'], ['glock', 'Glock 18 (Bersa .380)'], ['pistol45', 'USP .45 (1911 .45 ACP)'],
  ['pistol50', 'Desert Eagle (S&W 642, pitched down)'],
];
const EFC_C21_VFAR = [['rifle', 'Rifles'], ['sniper', 'Sniper rifles'], ['shotgun', 'Shotguns']];
const EFC_C21_PACKS = ['realism_fire', 'realism_body', 'realism_space', 'barks', 'pain']; // C21-11 scenes need the IRs too (63-efc-c21-scenes.js)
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
  const id = efcC21Id(bank), takes = SFX.bank.get(id);
  if (!takes || !takes[i]) return efcC21Status('still loading');
  if (efcC21Src) try { efcC21Src.s.stop(); } catch (e) { /* already ended */ }
  efcC21Src = sfxPlay(id, AU.ctx.destination, AU.ctx.currentTime, { e: takes[i], gain: 0.8 });
  efcC21Status(`playing ${id} take ${i + 1}, ${takes[i].d.toFixed(2)} s`);
}
/* Bank ids: the gun rows name engine banks (g_...), the bark rows theirs (bark_...), the ElevenLabs rows their cue (a1 -> c21_a1) */
function efcC21Id(bank) { return /^(g_|bark_|pain_|c36_)/.test(bank) ? bank : 'c21_' + bank; } // C36 pain voices and plate sounds keep their ids
function efcC21Btns(bank, prefix = '') {
  const takes = (typeof SFX !== 'undefined' && SFX.bank.get(efcC21Id(bank))) || [];
  return takes.length ? takes.map((t, i) => `<button data-a="${bank}:${i}">${prefix}${i + 1} (${t.d.toFixed(1)} s)</button>`).join('')
    : `<button disabled>${prefix}press Start audio</button>`;
}
function efcC21GunsHtml() {
  let h = '<h1 style="margin-top:28px">Real guns by distance</h1><p>Free Firearm Sound Library recordings (CC0) of each gun from the '
    + 'shooter\'s side (near, under 40 m, the take enemies close by already used), the mid microphone (40 to 120 m) and the far microphone '
    + '(120 m to the gun\'s range). Dry: in a raid the game adds the distance delay, air, room and walls (see Scenes). Track list: '
    + 'docs/audio/ffsl-map.md.</p><table>';
  for (const [bank, label] of EFC_C21_GUNS) {
    h += `<tr><th>${label}</th><td>${efcC21Btns('g_' + bank + '_near', 'near ')} ${efcC21Btns('g_' + bank + '_mid', 'mid ')} `
      + `${efcC21Btns('g_' + bank + '_far', 'far ')}</td></tr>`;
  }
  h += '</table><h2>Very far (past the old cut-off, up to 450 to 900 m)</h2><table>';
  for (const [cls, label] of EFC_C21_VFAR) h += `<tr><th>${label} (last take: a real distant shot from Freesound, CC0)</th><td>${efcC21Btns('g_vfar_' + cls)}</td></tr>`;
  return h + '</table>';
}
function efcC21Html() {
  let h = '<h1>Escape From Claudov: C21 combat sound takes</h1><p>Every ElevenLabs take of the C21-5 batch, dry (no room, no distance). '
    + 'Each button plays one take; its label is the take number and length. Notes in brackets come from the batch log '
    + '(docs/audio/c21/README.md). Headphones at a moderate volume: the gunfire takes peak near full scale.</p>'
    + '<p><button data-a="start">Start audio</button> <span id="efcC21St"></span></p>';
  for (const [title, cues] of EFC_C21_CUES) {
    h += `<h2>${title}</h2><table>`;
    for (const [bank, label] of cues) {
      h += `<tr><th>${label}</th><td>${efcC21Btns(bank)}</td></tr>`;
    }
    h += '</table>';
  }
  h += efcC21GunsHtml();
  if (typeof efcC21BarksHtml === 'function') h += efcC21BarksHtml();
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
