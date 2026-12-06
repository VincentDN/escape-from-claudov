/* Escape From Claudov C16-6: the enemy radio barks on the #c21 listening page. One row per bark kind, three voice groups per row
   (Wardens, Scavengers, specials), sixteen takes each (x4 batch, 6 Dec 2026), as the game plays them (radio chain, dry, no distance). The English caption the
   player reads is shown beside each kind. Takes, prompts and credits: docs/barks.md and docs/audio/c16/. */
const EFC_C21_BARK_GROUPS = [['w', 'Wardens'], ['s', 'Scavengers'], ['x', 'Specials']];

function efcC21BarksHtml() {
  if (typeof EFC_BARKS === 'undefined') return '';
  let h = '<h1 style="margin-top:28px">Enemy radio barks (C16)</h1><p>ElevenLabs takes in our invented language, through the radio '
    + 'chain (300 to 3,400 Hz, soft clip, squelch). In a raid they play from the speaker\'s position; grenade and execution warnings '
    + 'always play, other lines wait while that enemy is still talking. The caption is what the player reads.</p><table>';
  const calls = typeof EFC_CALLSIGNS === 'undefined' ? [] : EFC_CALLSIGNS;
  for (const kind of Object.keys(EFC_BARKS)) {
    const cap = EFC_BARKS[kind].captions.join(' / ');
    h += `<tr><th>${kind.replace(/_/g, ' ')}<br><small style="opacity:.7">${cap}</small></th><td>`;
    for (const [g, label] of EFC_C21_BARK_GROUPS) h += `${efcC21Btns(`bark_${g}_${kind}`, label.slice(0, 1) + ' ')} `;
    h += '</td></tr>';
  }
  h += '</table><p>W = Wardens (radio calls), S = Scavengers (hurried), X = specials (low and firm).</p>'
    + '<h2>Lost-contact intercept</h2><p>Distant, garbled radio (550 Hz to 2.2 kHz, crush, fading, dropouts, static) at -28 LUFS: '
    + 'command calls the wiped squad by callsign, waits, gives the order, a Warden acknowledges.</p><table>';
  for (const c of calls) h += `<tr><th>call ${esc(c)}</th><td>${efcC21Btns('radio_call_' + c.toLowerCase(), '')}</td></tr>`;
  return h + `<tr><th>order</th><td>${efcC21Btns('radio_order', '')}</td></tr><tr><th>ack</th><td>${efcC21Btns('radio_ack', '')}</td></tr></table>`;
}
