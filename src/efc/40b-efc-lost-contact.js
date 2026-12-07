/* Escape From Claudov lost contact (owner, 6 Dec 2026): when every Warden of a guard post is dead and no Warden anywhere is still
   alerted, the Warden radio says so and sends someone to look. Host only; guests get the call over the network.
   Each post has a callsign (Alpha, Bravo, ...). A post counts as wiped once all its members are down; after EFC.cfg.lostWait seconds
   and EFC.cfg.lostCalm seconds with no Warden in combat, searching or warned, the host emits 'radio:lostContact' { post, call, at }
   (the radio crackle, the voice and the coloured tooltip are in 50-efc-ui-radio.js). Telegraphing rule: the call comes first, and
   only EFC.cfg.lostLead seconds later one or two Wardens of the nearest post with idle members walk out to the wiped post (a patrol leg
   there and back, efcPatrol), on alert. One call per wipe; a post that gets a living member again can be wiped and called again. */
for (const [k, v] of Object.entries({ lostWait: 12, lostCalm: 6, lostLead: 3 })) if (EFC.cfg[k] === undefined) EFC.cfg[k] = v;
const EFC_CALLSIGNS = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet', 'Kilo', 'Lima', 'Mike', 'November'];
const EFC_LOST = { next: 0, calmSince: 0, pending: [], log: null };

function efcPostCall(i) { return EFC_CALLSIGNS[i % EFC_CALLSIGNS.length] + (i >= EFC_CALLSIGNS.length ? ' ' + (1 + Math.floor(i / EFC_CALLSIGNS.length)) : ''); }
/* A Warden still in the fight: sees someone, chases, searches, is warned, or is executing a downed player */
function efcLostAlerted(b, now) {
  if (!b.alive || b.off || b.squad !== 'w' || b.isRemote || b.isPlayer) return false;
  return !!(b.visible || b.efcExec || (b.tactic && b.tactic !== 'roam') || now < (b.warnT || 0) || now - (b.lastSeenT ?? -99) < 8);
}
function efcLostTick() {
  if (!efcRaidLive() || !efcIsHost()) return;
  const now = MATCH.time; if (now < EFC_LOST.next) return;
  EFC_LOST.next = now + 0.5;
  const posts = efcCall('warden:posts') || [];
  if (entities.some((b) => efcLostAlerted(b, now))) EFC_LOST.calmSince = now;
  for (const p of posts) {
    if (!p.members.length) continue;
    if (p.members.some((b) => b.alive)) { p.efcWiped = null; continue; }
    if (!p.efcWiped) p.efcWiped = { t: now, said: false };
    const W = p.efcWiped;
    if (W.said || now - W.t < EFC.cfg.lostWait || now - EFC_LOST.calmSince < EFC.cfg.lostCalm) continue;
    W.said = true;
    efcLostCall(p, now);
  }
  for (const job of [...EFC_LOST.pending]) if (now >= job.at) { EFC_LOST.pending.splice(EFC_LOST.pending.indexOf(job), 1); efcLostSend(job.post, now); }
}
function efcLostCall(p, now) {
  const call = { post: p.i, call: efcPostCall(p.i), at: now, pos: [p.x, p.y || 0, p.z] };
  efcEmit('radio:lostContact', call);
  if (MATCH.online) netBroadcast({ t: 'efc', k: 'rlc', d: call }, true);
  EFC_LOST.pending.push({ post: p.i, at: now + EFC.cfg.lostLead });
  if (EFC_LOST.log) EFC_LOST.log.push({ k: 'call', t: now, post: p.i, call: call.call });
}
/* After the call: the nearest post with idle Wardens sends one (two from a post of three or more) to the wiped post */
function efcLostSend(i, now) {
  const posts = efcCall('warden:posts') || [], dead = posts[i]; if (!dead) return;
  const idle = (b) => b.alive && !b.off && !b.visible && !b.efcExec && (b.tactic || 'roam') === 'roam' && !b.efcPatrol;
  const from = posts.filter((q) => q !== dead && q.members.some(idle))
    .sort((a, b) => hyp(a.x - dead.x, a.z - dead.z) - hyp(b.x - dead.x, b.z - dead.z))[0];
  if (!from) return;
  const ready = from.members.filter(idle), group = ready.slice(0, ready.length >= 3 ? 2 : 1), id = now + Math.random();
  for (const o of group) {
    o.efcPatrol = { id, to: i, stage: 'out', fails: 0 }; o.goal = null; o.path = null; o.holdT = 0;
    o.warnT = now + 25; // on alert: no casual walk
  }
  if (EFC_LOST.log) EFC_LOST.log.push({ k: 'send', t: now, post: i, from: from.i, n: group.length, who: group.map((o) => o.name) });
}
efcOn('tick', efcLostTick);
efcNetOnClient('rlc', (d) => {
  if (efcIsHost() || !d || !Number.isInteger(d.post) || typeof d.call !== 'string') return;
  efcEmit('radio:lostContact', { post: d.post, call: String(d.call).slice(0, 20), at: +d.at || 0, pos: Array.isArray(d.pos) ? d.pos.slice(0, 3).map(Number) : null });
});
function efcLostReset() { EFC_LOST.next = 0; EFC_LOST.calmSince = 0; EFC_LOST.pending.length = 0; for (const p of efcCall('warden:posts') || []) p.efcWiped = null; }
efcOn('raid:begin', efcLostReset);
efcOn('raid:over', efcLostReset);
efcOn('match:left', efcLostReset);
efcProvide('lost:call', efcPostCall);
