/* Escape From Claudov Warden firefights (owner, 6 Dec 2026): less of the engine's side-to-side strafing under fire (a Riposte arena
   habit), more of what a soldier does: get into cover, lean out of it to shoot, and move to another cover for a new angle. Raid only;
   the engine keeps its own behaviour elsewhere. Seams in src/07b-tactics.js (WARDEN):
   - decideTactic -> efcWcWant: a Warden that is hit or under fire goes for cover, and one in the open at range often does; pushes
     are rarer.
   - 'fight' moves -> efcWcFightMove: mostly hold still, crouch at range, now and then one slow side step; no jiggle.
   - 'push': no side wiggle while advancing (seam in place).
   - 'cover' behind a low wall: the engine's own rise to shoot, counted by efcWcPeek for the move to a new angle.
   - 'cover' behind a full wall -> efcWcPeek: instead of stepping 1.15 m out, the Warden edges 0.5 m to the side that can see the
     threat and leans out (e.leanX, the same lean as the player's, 42-efc-lean.js: hit volumes, eye and the published state follow).
     After a few peeks, or when hit while leaning out, it moves to another cover at least EFC_WC.moveMin m away, a new angle.
   - every Warden step -> efcWcLeanTick eases the lean in and out.
   Telegraphing: going to cover barks fall_back, the move to a new angle barks flank_left or flank_right (0.6 s and more before
   it moves, efcBarkAction), and every burst from cover still waits for its suppress bark (efcBarkFireReady). */
const EFC_WC = {
  coverHit: 1.6,    // s after a hit during which a Warden wants cover
  coverOpen: 0.55,  // chance per decision that a Warden in the open at range goes for cover
  openDist: 10,     // range (m) from which standing in the open is worth leaving
  coverR: 14,       // cover search radius (m)
  peekOff: 0.5,     // sideways step out from a full wall before leaning (m)
  peeks: [2, 4],    // peeks from one cover before moving to another
  moveMin: 3.5,     // a new angle: the next cover at least this far (m)
  ease: 0.18,       // s from upright to full lean
  log: null,
};

function efcWcOn(b) { return efcRaidMode() && !!b && b.squad === 'w'; }

/* decideTactic: [wantCover, wantPush] */
function efcWcWant(b, now, vis, dist, wantCover, wantPush, targetWeak, justLeft) {
  if (!efcWcOn(b) || !vis) return [wantCover, wantPush];
  const hurt = now - b.lastHitT < EFC_WC.coverHit, pinned = b.suppr > 0.35;
  let cover = wantCover || hurt || pinned || (!justLeft && dist > EFC_WC.openDist && Math.random() < EFC_WC.coverOpen);
  const push = !cover && ((targetWeak && Math.random() < 0.5) || Math.random() < b.aggr * 0.12);
  return [cover, push];
}
function efcWcCoverR(b, r) { return efcWcOn(b) ? Math.max(r, EFC_WC.coverR) : r; }

/* 'fight' move choice: hold, crouch, or one slow step aside */
function efcWcFightMove(b, dist, faceYaw) {
  const r = Math.random(), def = b.weapon;
  if (def.ai.sniper || dist > 18 ? r < 0.55 : r < 0.3) { b.move = 'crouch'; b.moveT = rand(1.2, 2.6); }
  else if (r < 0.82) { b.move = 'stop'; b.moveT = rand(0.9, 2); }
  else {
    const sd = botSide(b, faceYaw, Math.random() < 0.5 ? -1 : 1);
    if (sd) { b.move = 'step'; b.moveT = rand(0.35, 0.6); b.strafeDir = sd; } else { b.move = 'stop'; b.moveT = rand(0.8, 1.6); }
  }
  b.fwdOk = botRoom(b, -Math.sin(faceYaw), -Math.cos(faceYaw), 1.4) >= 1.2; b.backOk = botRoom(b, Math.sin(faceYaw), Math.cos(faceYaw), 1.4) >= 1.2;
}

/* The threat's eye: the target in view, else where it was last seen */
function efcWcThreat(b, out) {
  const T = b.target;
  return b.visible && T && T.alive ? entEye(T, out) : out.set(b.lastKnown.x, b.lastKnown.y + 1.5, b.lastKnown.z);
}
const _efcWcA = new V3(), _efcWcB = new V3();
/* The side of a full-wall cover from which a lean sees the threat (-1, 1), or 0 for neither */
function efcWcOpenSide(b, C) {
  const th = efcWcThreat(b, _efcWcA), y = C.y + 1.5, out = EFC_WC.peekOff + 0.35, sides = [];
  for (const s of [-1, 1]) if (lineClear(_efcWcB.set(C.x - C.nz * s * out, y, C.z + C.nx * s * out), th)) sides.push(s);
  return sides.length === 2 ? (Math.random() < 0.5 ? -1 : 1) : sides[0] || 0;
}
/* 'cover' behind a full wall: called each step with whether the Warden is peeking; returns the side offset (m) to stand at */
function efcWcPeek(b, C, now) {
  if (!efcWcOn(b)) return 1.15;
  if (b.efcPeekCover !== C) { b.efcPeekCover = C; b.efcPeekOn = false; b.efcPeeks = 0; b.efcPeekMax = 0; } // a new cover: count again
  if (b.peeking && !b.efcPeekOn) { // a new peek: the side that sees, counted
    b.efcPeekOn = true; b.efcPeekAt = now; b.efcPeeks = (b.efcPeeks || 0) + 1;
    const s = efcWcOpenSide(b, C); if (s) b.peekSide = s;
  }
  if (!b.peeking && b.efcPeekOn) { // back behind the wall: enough from here? then a new angle
    b.efcPeekOn = false;
    const hit = b.lastHitT > b.efcPeekAt;
    if (hit || b.efcPeeks >= (b.efcPeekMax || (b.efcPeekMax = randi(EFC_WC.peeks[0], EFC_WC.peeks[1])))) efcWcRelocate(b, C);
  }
  if (C.low) { b.efcLeanWant = 0; return 0; } // a low wall: it rises over it to shoot (the engine's own), and still moves on after a few
  // lean towards the peek side: its sign in the Warden's own right-hand frame
  const ox = -C.nz * b.peekSide, oz = C.nx * b.peekSide, right = ox * Math.cos(b.yaw) - oz * Math.sin(b.yaw);
  b.efcLeanWant = b.peeking ? Math.sign(right) || b.peekSide : 0;
  return EFC_WC.peekOff;
}
/* Another cover, away from this one, for a new angle (telegraphed with a flank bark) */
function efcWcRelocate(b, C) {
  b.efcPeeks = 0; b.efcPeekMax = 0;
  const bad = C.badT; C.badT = MATCH.time; // not this one again for a while (findCover skips it)
  const c = findCover(b, efcWcThreat(b, _efcWcA), EFC_WC.coverR);
  if (!c || hyp(c.x - C.x, c.z - C.z) < EFC_WC.moveMin) { C.badT = bad; return false; }
  const right = (c.x - b.pos.x) * Math.cos(b.yaw) - (c.z - b.pos.z) * Math.sin(b.yaw);
  if (EFC_WC.log) EFC_WC.log.push({ k: 'move', t: MATCH.time, b: b.name, d: +hyp(c.x - C.x, c.z - C.z).toFixed(1) });
  efcBarkAction(b, right < 0 ? 'flank_left' : 'flank_right', () => setCover(b, c), () => b.tactic === 'cover' && b.alive, 'tactic');
  return true;
}
/* Every Warden step: ease the lean in (peeking from a full wall) and out (anything else), clipped against walls */
function efcWcLeanTick(b, dt) {
  if (!efcWcOn(b)) return;
  const want = b.tactic === 'cover' && b.cover && !b.cover.low && b.peeking && b.atCover ? b.efcLeanWant || 0 : 0;
  const w = b.efcLeanW || 0, step = dt / EFC_WC.ease;
  b.efcLeanW = w < want ? Math.min(want, w + step) : Math.max(want, w - step);
  if (!b.efcLeanW) { b.leanX = 0; return; }
  b.leanX = efcLeanClip(b, Math.sign(b.efcLeanW) * smoothstep(0, 1, Math.abs(b.efcLeanW)) * efcLeanMax(b));
  if (EFC_WC.log && Math.abs(b.efcLeanW) === 1 && !b.efcLeanLogged) { b.efcLeanLogged = true; EFC_WC.log.push({ k: 'lean', t: MATCH.time, b: b.name, x: +b.leanX.toFixed(2) }); }
  if (Math.abs(b.efcLeanW) < 1) b.efcLeanLogged = false;
}
