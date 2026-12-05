/* Escape From Claudov C16-6: the enemy radio barks on the #c21 listening page. One row per bark kind, three voice groups per row
   (Wardens, Scavengers, specials), four takes each, as the game plays them (radio chain, dry, no distance). The English caption the
   player reads is shown beside each kind. Takes, prompts and credits: docs/barks.md and docs/audio/c16/. */
const EFC_C21_BARK_GROUPS = [['w', 'Wardens'], ['s', 'Scavengers'], ['x', 'Specials']];

function efcC21BarksHtml() {
  if (typeof EFC_BARKS === 'undefined') return '';
  let h = '<h1 style="margin-top:28px">Enemy radio barks (C16)</h1><p>ElevenLabs takes in our invented language, through the radio '
    + 'chain (300 to 3,400 Hz, soft clip, squelch). In a raid they play from the speaker\'s position; grenade and execution warnings '
    + 'always play, other lines wait while that enemy is still talking. The caption is what the player reads.</p><table>';
  for (const kind of Object.keys(EFC_BARKS)) {
    const cap = EFC_BARKS[kind].captions.join(' / ');
    h += `<tr><th>${kind.replace(/_/g, ' ')}<br><small style="opacity:.7">${cap}</small></th><td>`;
    for (const [g, label] of EFC_C21_BARK_GROUPS) h += `${efcC21Btns(`bark_${g}_${kind}`, label.slice(0, 1) + ' ')} `;
    h += '</td></tr>';
  }
  return h + '</table><p>W = Wardens (radio calls), S = Scavengers (hurried), X = specials (low and firm).</p>';
}
