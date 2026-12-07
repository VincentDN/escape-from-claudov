/* Escape From Claudov C16-6: the enemy radio barks on the #c21 listening page. One row per bark kind, three voice groups per row
   (Wardens, Scavengers, specials), sixteen takes each (x4 batch, 6 Dec 2026), as the game plays them (radio chain, dry, no distance). The English caption the
   player reads is shown beside each kind. Takes, prompts and credits: docs/barks.md and docs/audio/c16/.
   C36 adds the callsign reactions, pain voices and plate hits (efcC21PainHtml). */
const EFC_C21_BARK_GROUPS = [['w', 'Wardens'], ['s', 'Scavengers'], ['x', 'Specials']];

function efcC21BarksHtml() {
  if (typeof EFC_BARKS === 'undefined') return '';
  let h = '<h1 style="margin-top:28px">Enemy radio barks (C16)</h1><p>ElevenLabs takes in our invented language, through the radio '
    + 'chain (300 to 3,400 Hz, soft clip, squelch). In a raid they play from the speaker\'s position; grenade and execution warnings '
    + 'always play, other lines wait while that enemy is still talking. The caption is what the player reads.</p><table>';
  const calls = typeof EFC_CALLSIGNS === 'undefined' ? [] : EFC_CALLSIGNS;
  for (const kind of Object.keys(EFC_BARKS)) {
    if (kind === 'buddy_down') continue; // one bank per callsign: its own section below
    const cap = EFC_BARKS[kind].captions.join(' / ');
    h += `<tr><th>${kind.replace(/_/g, ' ')}<br><small style="opacity:.7">${cap}</small></th><td>`;
    for (const [g, label] of EFC_C21_BARK_GROUPS) h += `${efcC21Btns(`bark_${g}_${kind}`, label.slice(0, 1) + ' ')} `;
    h += '</td></tr>';
  }
  h += '</table><p>W = Wardens (radio calls), S = Scavengers (hurried), X = specials (low and firm).</p>'
    + '<h2>Lost-contact intercept</h2><p>Distant, garbled radio (550 Hz to 2.2 kHz, crush, fading, dropouts, static) at -28 LUFS: '
    + 'command calls the wiped squad by callsign, waits, gives the order, a Warden acknowledges.</p><table>';
  for (const c of calls) h += `<tr><th>call ${esc(c)}</th><td>${efcC21Btns('radio_call_' + c.toLowerCase(), '')}</td></tr>`;
  return h + `<tr><th>order</th><td>${efcC21Btns('radio_order', '')}</td></tr><tr><th>ack</th><td>${efcC21Btns('radio_ack', '')}</td></tr></table>`
    + efcC21PainHtml(calls);
}
/* C36 (45g-efc-pain.js, docs/barks.md): buddy_down per callsign (Imperial for W and X), the wordless pain voices per group and voice
   (positional in game, no radio chain) and the plate hits */
function efcC21PainHtml(calls) {
  let h = '<h2>Squad reaction by callsign (C36)</h2><p>"Fuck, {callsign} is down!", Imperial for Wardens and specials, the bark '
    + 'language for Scavengers.</p><table>';
  for (const c of calls) {
    h += `<tr><th>${esc(c)} is down</th><td>`;
    for (const [g, label] of EFC_C21_BARK_GROUPS) h += `${efcC21Btns(`bark_${g}_buddy_down_${c.toLowerCase()}`, label.slice(0, 1) + ' ')} `;
    h += '</td></tr>';
  }
  h += '</table><h2>Pain voices (C36)</h2><p>Wordless, heard in person (no radio). Every soldier keeps one of four voices; v0 is the '
    + 'group\'s main voice. Hit: yelp; plate: winded; down: cry while falling (cut at 1.3 s in game); death: cut short.</p><table>';
  for (const [g, label] of EFC_C21_BARK_GROUPS) for (const k of ['hit', 'plate', 'down', 'death']) {
    h += `<tr><th>${label} ${k}</th><td>`;
    for (let v = 0; v < 4; v++) h += `${efcC21Btns(`pain_${g}_${k}_v${v}`, `v${v}.`)} `;
    h += '</td></tr>';
  }
  return h + `<tr><th>plate hit</th><td>${efcC21Btns('c36_plate', '')}</td></tr><tr><th>plate breaks</th><td>${efcC21Btns('c36_plate_break', '')}</td></tr></table>`;
}
