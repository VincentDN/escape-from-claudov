/* Escape From Claudov C21-3: in raids, the old body banks built from game-library layers (Kenney punches, knife slice, added sine
   harmonics) are swapped for the C21 recordings. The player being shot (p_hurt) and the knife hitting a body (f_knife_hit) use the
   wet body impacts C1, the player's own death (p_down) the body collapsing in gear C6. The engine still asks for its own bank ids;
   only what they hold changes, and the menus and other modes keep the old takes. Audit and reject list: docs/audio/c21/gore-audit.md. */
const EFC_GORE = { swap: { p_hurt: 'c21_c1', f_knife_hit: 'c21_c1', p_down: 'c21_c6' }, saved: new Map(), on: false };

/* on: true puts the C21 takes in; false gives the old ones back. Safe to call twice. Returns the number of banks swapped. */
function efcGoreSwap(on) {
  if (typeof SFX === 'undefined') return 0;
  let n = 0;
  for (const [id, src] of Object.entries(EFC_GORE.swap)) {
    if (on) {
      const takes = SFX.bank.get(src); if (!takes || !takes.length) continue;
      if (!EFC_GORE.saved.has(id)) EFC_GORE.saved.set(id, SFX.bank.get(id) || null);
      SFX.bank.set(id, takes.slice()); n++;
    } else if (EFC_GORE.saved.has(id)) {
      const old = EFC_GORE.saved.get(id);
      if (old && old.length) SFX.bank.set(id, old); else SFX.bank.delete(id);
      n++;
    }
  }
  if (!on) EFC_GORE.saved.clear();
  EFC_GORE.on = on && n > 0;
  return n;
}
efcOn('raid:begin', () => {
  if (typeof AU === 'undefined' || !AU.ctx || !SFX_PACKS.realism_body) return;
  const wait = [sfxLoad('realism_body')]; if (SFX_PACKS.foley) wait.push(sfxLoad('foley'));
  Promise.all(wait).then(() => { if (efcRaidMode()) efcGoreSwap(true); });
});
efcOn('raid:over', () => efcGoreSwap(false));
efcOn('match:left', () => efcGoreSwap(false));
