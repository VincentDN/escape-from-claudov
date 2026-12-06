/* C28-6 Two rooms of the same size behind the spawn end of the shooting range, each through its own doorway in the back wall
   (owner, 5 December 2026):
   - Combat room (west): Wardens that move, take cover and shoot like in a raid, but their rounds do no harm to the player and they
     never leave the room. Concrete cover all over the floor, a baffle wall inside the door. A red button by each side of the door
     brings every Warden back to life and back to its post (they never come back on their own while a human is this close).
   - Movement room (east): low walls to vault (0.5 to 1.2 m), ledges to mount (1.0 to 2.2 m), a wall with a window to climb through,
     a high platform with a ramp, and steel plates up high; for the vaulting and mounting tests to come. Each obstacle has its height
     painted on it.
   Wall prompts in the Yantis script explain each room and decode to English when looked at (66-efc-range-script.js). */
const EFC_ROOMS = {
  z0: -21.5, z1: -3.5, // inner faces of the south and north walls (the north wall is the range's back wall)
  combat: { x0: -14, x1: -0.25, z0: -28.7, door: [-4.6, -2.6] }, // owner 6 Dec: the combat room runs 40 % deeper than the movement room
  perch: { x0: -13.9, x1: -10.6, z0: -28.6, z1: -25.4, h: 2.4 }, // the Marksman's raised firing spot at the back
  move: { x0: 0.25, x1: 14, door: [2.6, 4.6] },
  post: { x: -7.5, z: -14, r: 6 },
  buttons: [], wardens: [],
};
const EFC_ROOMS_TINT = {
  conc: [0.55, 0.55, 0.53], cover: [0.62, 0.6, 0.56], floor: [0.42, 0.42, 0.41], red: [0.75, 0.08, 0.06],
  wood: [0.62, 0.48, 0.32], steel: [0.4, 0.42, 0.44], plate: [0.78, 0.78, 0.74], vault: [0.66, 0.6, 0.48], ledge: [0.5, 0.56, 0.6],
};

/* ---------- Geometry ---------- */
/* Shell: the range's back wall with two doorways, the outer walls, the divider, a concrete floor */
function efcRoomsShell() {
  const T = EFC_ROOMS_TINT, R = EFC_ROOMS, H = 4.6, t = 0.5, X = 14;
  const north = [[-X - t, R.combat.door[0]], [R.combat.door[1], R.move.door[0]], [R.move.door[1], X + t]];
  for (const [a, b] of north) box('concrete', a, b, 0, H, R.z1, R.z1 + t, { tint: EFC_RANGE_TINT.wall, m: 'concrete' });
  for (const d of [R.combat.door, R.move.door]) box('concrete', d[0], d[1], 2.6, H, R.z1, R.z1 + t, { tint: EFC_RANGE_TINT.wall, m: 'concrete' }); // lintels
  const zc = R.combat.z0; // the combat room's own south wall, deeper than the movement room's
  box('concrete', -X - t, 0.25, 0, H, zc - t, zc, { tint: T.conc, m: 'concrete' });
  box('concrete', 0.25, X + t, 0, H, R.z0 - t, R.z0, { tint: T.conc, m: 'concrete' });
  box('concrete', -X - t, -X, 0, H, zc, R.z1, { tint: T.conc, m: 'concrete' });
  box('concrete', X, X + t, 0, H, R.z0, R.z1, { tint: T.conc, m: 'concrete' });
  box('concrete', -0.25, 0.25, 0, H, zc, R.z1, { tint: T.conc, m: 'concrete' });
  box('concrete', -X, 0, 0, 0.02, zc, R.z1 + t, { tint: T.floor, m: 'concrete' });
  box('concrete', 0, X, 0, 0.02, R.z0, R.z1 + t, { tint: T.floor, m: 'concrete' });
  for (const d of [R.combat.door, R.move.door]) box('steel', d[0], d[1], 0.02, 0.024, R.z1 - 0.1, R.z1 + t + 0.1, { tint: EFC_RANGE_TINT.stripe, collide: false, ao: false }); // yellow threshold
}
/* Combat room: low walls (crouch cover), tall pillars and walls (standing cover), crates, a baffle inside the door */
function efcRoomsCombat() {
  const T = EFC_ROOMS_TINT, c = 'concrete';
  box(c, -5.6, -1.6, 0, 2.4, -6.2, -5.8, { tint: T.cover, m: 'concrete' }); // baffle: no line from the range into the room
  for (const [x0, x1, z0, z1, h] of [
    [-12.5, -9.5, -9.2, -8.8, 1.1], [-5.2, -2.4, -13.2, -12.8, 1.1], [-4.4, -1.2, -19.2, -18.8, 1.1], [-12.8, -10.4, -15.6, -15.2, 1.1],
    [-9.2, -8.8, -18.5, -15, 2.2], [-6.5, -5.5, -10.5, -9.5, 3.0], [-12.9, -11.9, -20.4, -19.4, 3.0], [-2.2, -1.2, -9.6, -8.6, 3.0],
  ]) box(c, x0, x1, 0, h, z0, z1, { tint: T.cover, m: 'concrete' });
  // the deeper half (owner, 6 Dec 2026): more cover between the old back wall line and the new one
  for (const [x0, x1, z0, z1, h] of [
    [-8.6, -5.4, -22.7, -22.3, 1.1], [-3.6, -1.0, -24.2, -23.8, 1.1], [-10.2, -9.2, -25.0, -24.0, 3.0], [-6.4, -5.4, -27.4, -26.4, 3.0],
    [-13.9, -12.4, -23.2, -22.8, 1.1], [-2.6, -2.2, -28.6, -26.2, 2.2],
  ]) box(c, x0, x1, 0, h, z0, z1, { tint: T.cover, m: 'concrete' });
  // the Marksman's perch: a concrete block 2.4 m high in the back west corner with a parapet towards the door
  const P = EFC_ROOMS.perch;
  box(c, P.x0, P.x1, 0, P.h, P.z0, P.z1, { tint: T.conc, m: 'concrete' });
  box(c, P.x0, P.x1, P.h, P.h + 0.9, P.z1 - 0.3, P.z1, { tint: T.cover, m: 'concrete' });
  box(c, P.x1 - 0.3, P.x1, P.h, P.h + 0.9, P.z0, P.z1 - 0.3, { tint: T.cover, m: 'concrete' });
  for (const [x, z, s, y0, y1] of [[-8, -7.5, 1.2, 0, 1.2], [-7, -20, 1.4, 0, 1.4], [-3.2, -16, 1.2, 0, 1.2], [-3.2, -16, 0.9, 1.2, 2.1], [-8.2, -26.6, 1.2, 0, 1.2], [-1.6, -21.2, 1.2, 0, 1.2]]) {
    box('crate', x - s / 2, x + s / 2, y0, y1, z - s / 2, z + s / 2, { tint: T.wood, m: 'wood' });
  }
  // the reset buttons: a red box on a yellow plate, on the range side of the door and inside the room by the door
  const by = 1.3;
  for (const [x, z, face] of [[EFC_ROOMS.combat.door[0] - 0.7, EFC_ROOMS.z1 + 0.5, 1], [EFC_ROOMS.combat.door[1] + 0.6, EFC_ROOMS.z1, -1]]) {
    const zf = z;
    box('steel', x - 0.22, x + 0.22, by - 0.22, by + 0.22, face > 0 ? zf : zf - 0.03, face > 0 ? zf + 0.03 : zf, { tint: EFC_RANGE_TINT.stripe, collide: false });
    box('steel', x - 0.1, x + 0.1, by - 0.1, by + 0.1, face > 0 ? zf + 0.03 : zf - 0.11, face > 0 ? zf + 0.11 : zf - 0.03, { tint: T.red, collide: false });
    EFC_ROOMS.buttons.push({ x, y: by, z: face > 0 ? zf + 0.07 : zf - 0.07 });
  }
}
/* Movement room: a vault lane, a mount lane, a window wall, a high platform with a ramp, steel plates up high */
function efcRoomsMove() {
  const T = EFC_ROOMS_TINT, L = EFC_ROOMS_LABELS;
  L.length = 0;
  // vault lane: walls 0.3 m thick across the lane, rising from the door
  [[4.6, 0.5], [7.2, 0.8], [9.8, 1.0], [12.4, 1.2]].forEach(([x, h]) => {
    box('concrete', x - 0.15, x + 0.15, 0, h, -9.4, -7.0, { tint: T.vault, m: 'concrete' });
    L.push({ text: h.toFixed(1) + ' M', pos: [x - 0.16, h / 2, -8.2], rotY: -Math.PI / 2, w: 0.9 });
  });
  // mount lane: 2 m blocks, each higher
  [[2.4, 1.0], [5.4, 1.4], [8.4, 1.8], [11.4, 2.2]].forEach(([x, h]) => {
    box('concrete', x - 1, x + 1, 0, h, -14, -12, { tint: T.ledge, m: 'concrete' });
    L.push({ text: h.toFixed(1) + ' M', pos: [x, Math.min(h - 0.25, 0.75), -11.98], rotY: 0, w: 1.0 });
  });
  // window wall: 3 m high, a window 1.2 m wide from 0.9 to 2.0 m
  const wz0 = -17.2, wz1 = -16.9;
  box('concrete', 0.25, 3.4, 0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box('concrete', 4.6, 7.4, 0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box('concrete', 3.4, 4.6, 0, 0.9, wz0, wz1, { tint: T.conc, m: 'concrete' });
  box('concrete', 3.4, 4.6, 2.0, 3, wz0, wz1, { tint: T.conc, m: 'concrete' });
  L.push({ text: 'WINDOW 0.9 M', pos: [4, 2.3, wz1 + 0.01], rotY: 0, w: 1.6 });
  // high platform in the far corner, a ramp up to it along the south wall, a rail on its open sides
  const px0 = 9.6, ph = 2.4;
  box('steel', px0, 14, 0, ph, -21.5, -17.5, { tint: T.steel, m: 'metal' });
  ramp(5.2, px0, -21.4, -19.6, 'x', 0, ph, 'steel', T.steel, { mat: 'metal' });
  box('steel', px0, px0 + 0.06, ph, ph + 1.0, -19.5, -17.5, { tint: EFC_RANGE_TINT.stripe, m: 'metal' });
  box('steel', px0, 14, ph, ph + 1.0, -17.56, -17.5, { tint: EFC_RANGE_TINT.stripe, m: 'metal' });
  L.push({ text: '2.4 M', pos: [11.8, 1.2, -17.49], rotY: 0, w: 1.0 });
  // crates and boxes to climb on and to hide behind
  box('crate', 1.0, 2.2, 0, 1.2, -20.6, -19.4, { tint: T.wood, m: 'wood' });
  box('crate', 1.0, 2.2, 1.2, 2.0, -20.4, -19.6, { tint: T.wood, m: 'wood' });
  box('cardboard', 6.5, 7.3, 0, 0.6, -6.0, -5.2, { tint: EFC_RANGE_TINT.box });
  // steel plates up high: on the south wall, on the platform, on the window wall
  const plate = (x, y, z, s, dz) => box('steel', x - s / 2, x + s / 2, y, y + s, dz > 0 ? z : z - 0.03, dz > 0 ? z + 0.03 : z, { tint: T.plate, m: 'metal' });
  plate(3.5, 3.3, EFC_ROOMS.z0, 0.5, 1); plate(7.5, 3.6, EFC_ROOMS.z0, 0.5, 1);
  plate(12.8, 3.9, EFC_ROOMS.z0, 0.4, 1);
  plate(1.5, 3.4, wz0, 0.4, -1); plate(6.4, 3.4, wz0, 0.4, -1);
  box('steel', 13.2, 13.28, ph, ph + 1.4, -20.8, -20.72, { tint: EFC_RANGE_TINT.post, m: 'metal' });
  plate(13.24, ph + 1.4, -20.76, 0.35, 1);
}
const EFC_ROOMS_LABELS = [];
function efcRoomsLevel() {
  EFC_ROOMS.buttons.length = 0;
  efcRoomsShell();
  efcRoomsCombat();
  efcRoomsMove();
}

/* ---------- Wall prompts (Yantis, decoding), height labels ---------- */
function efcRoomsTexts() {
  const R = EFC_ROOMS, out = [];
  const zr = R.z1 + 0.52; // range side of the back wall
  out.push(efcWallText({ lines: ['COMBAT ROOM'], s: 16, style: 'painted', color: 'rgb(150,36,28)', w: 4.6, pos: [(R.combat.door[0] + R.combat.door[1]) / 2, 3.35, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['MOVEMENT ROOM'], s: 16, style: 'painted', color: 'rgb(214,206,192)', w: 5.2, pos: [(R.move.door[0] + R.move.door[1]) / 2, 3.35, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['RED BUTTON:', 'RESET ENEMIES'], s: 12, style: 'painted', color: 'rgb(214,206,192)', w: 1.7, pos: [R.combat.door[0] - 0.7, 1.95, zr], rotY: 0 }));
  out.push(efcWallText({ lines: ['COMBAT ROOM', 'THEY MOVE, TAKE COVER AND SHOOT BACK.', 'THEIR ROUNDS CANNOT HURT YOU.', 'THEY NEVER LEAVE THIS ROOM.', 'RED BUTTON BY THE DOOR: RESET THEM.'],
    s: 9, style: 'projected', color: 'rgb(255,238,206)', w: 9, pos: [R.combat.x0 + 0.03, 2.6, -12.5], rotY: Math.PI / 2 }));
  out.push(efcWallText({ lines: ['MOVEMENT ROOM', 'VAULT THE LOW WALLS: 0.5 TO 1.2 M.', 'MOUNT THE LEDGES: 1.0 TO 2.2 M.', 'CLIMB THROUGH THE WINDOW.', 'SHOOT THE PLATES FROM UP HIGH.'],
    s: 9, style: 'projected', color: 'rgb(255,238,206)', w: 8, pos: [R.move.x1 - 0.03, 2.7, -9.5], rotY: -Math.PI / 2 }));
  for (const L of EFC_ROOMS_LABELS) out.push(efcWallText({ lines: [L.text], s: 12, style: 'painted', color: 'rgb(30,30,30)', w: L.w, pos: L.pos, rotY: L.rotY }));
  return out;
}

/* ---------- Wardens of the combat room ---------- */
function efcRoomsIn(e, m = 0.45) { const C = EFC_ROOMS.combat; return e.pos.x > C.x0 + m && e.pos.x < C.x1 - m && e.pos.z > C.z0 + m && e.pos.z < EFC_ROOMS.z1 - m; }
/* The Wardens of the room's post, after the raid placed them (every other bot was taken out of play by the range) */
function efcRoomsWardens() {
  const post = EFC.wd && EFC.wd.posts && EFC.wd.posts[0];
  return post ? post.members.filter((e) => e && !e.efcOff) : [];
}
/* Every logic step: no grenades, nobody outside the room (pushed back in, goal dropped so the path is planned again) */
function efcRoomsTick() {
  const C = EFC_ROOMS.combat, m = 0.45;
  if (!EFC_ROOMS.mk || (EFC_ROOMS.mk.alive && !EFC_ROOMS.mk.efcMarksman)) efcRoomsRoles();
  const mk = EFC_ROOMS.mk; // the Marksman holds his perch (no nav node up there: he would walk off it)
  if (mk && mk.alive && mk.efcMarksman) { const S = efcRoomsPerchSpot(); mk.pos.x = S[0]; mk.pos.z = S[2]; if (mk.pos.y < S[1]) mk.pos.y = S[1]; mk.vel.x = 0; mk.vel.z = 0; }
  for (const e of EFC_ROOMS.wardens) {
    e.nadeOn = false; e.nades = 0;
    if (!e.alive || efcRoomsIn(e, m)) continue;
    e.pos.x = clamp(e.pos.x, C.x0 + m, C.x1 - m); e.pos.z = clamp(e.pos.z, C.z0 + m, EFC_ROOMS.z1 - m - 0.3);
    e.vel.set(0, 0, 0); e.path = null; e.goal = null;
  }
}
/* The reset button: every Warden of the room alive again, full health, at a fresh spot of its post */
/* Where the reset puts each Warden: deep in the combat room, behind cover, facing the door (x, z, yaw; facing is (-sin yaw, -cos yaw)) */
const EFC_ROOMS_SPOTS = [[-11, -18.3, Math.PI + 0.4], [-7, -18.2, Math.PI], [-3, -17.8, Math.PI - 0.3], [-9.6, -13.8, Math.PI + 0.2], [-5, -14, Math.PI], [-7, -23.6, Math.PI]];
/* The Shield Warden starts in the deep half, in the open lane towards the door; the Marksman on his perch */
const EFC_ROOMS_SHIELD_SPOT = [-4.8, -25.2, Math.PI - 0.15];
function efcRoomsPerchSpot() {
  const P = EFC_ROOMS.perch, x = (P.x0 + P.x1) / 2 - 0.3, z = (P.z0 + P.z1) / 2 - 0.3, dx = -3.6 - x, dz = EFC_ROOMS.z1 - z;
  return [x, P.h, z, Math.atan2(-dx, -dz)]; // facing the door
}
/* Roles of the room (owner, 6 Dec 2026: every enemy type in action): one Shield Warden, one Marksman on the perch, the rest plain.
   Called after each (re)spawn: the Marksman's own spawn finds no roof here and clears him, so he is made again on his perch. */
function efcRoomsRoles() {
  const all = EFC_ROOMS.wardens, W = all.filter((e) => e.alive);
  if (!W.length || !efcIsHost()) return;
  let sh = all.find((e) => e.efcShwMade);
  if (!sh) { sh = W.find((e) => !e.efcMarksman && e !== EFC_ROOMS.mk); if (sh) efcCall('shield:make', sh); }
  if (!EFC_ROOMS.mk) EFC_ROOMS.mk = W.find((e) => e !== sh && !e.efcShwMade) || null;
  const mk = EFC_ROOMS.mk;
  if (mk && mk.alive && !mk.efcMarksman) {
    const S = efcRoomsPerchSpot();
    mk.pos.set(S[0], S[1], S[2]); mk.vel.set(0, 0, 0); mk.vy = 0; mk.yaw = mk.lookYaw = S[3]; mk.path = null; mk.goal = null;
    if (efcCall('mk:make', mk) && !/^Marksman /.test(mk.name)) mk.name = 'Marksman ' + mk.name.replace(/^(Shield )?Warden /, '');
  }
}
function efcRoomsReset() {
  let k = 0;
  EFC_ROOMS.wardens.forEach((e) => {
    const S = e.efcShwMade ? EFC_ROOMS_SHIELD_SPOT : e === EFC_ROOMS.mk ? efcRoomsPerchSpot().filter((_, j) => j !== 1) : EFC_ROOMS_SPOTS[k++ % EFC_ROOMS_SPOTS.length];
    const v = new THREE.Vector3(S[0], 0, S[1]); v.yaw = S[2];
    e.off = false; e.efcOff = false; e.respawnT = Infinity; e.efcSpot = v; e.efcWaitAt = 0;
    if (e.model) e.model.rag = null;
    spawnEntity(e); initTactics(e);
    e.respawnT = Infinity;
  });
  efcRoomsRoles();
  if (typeof sfxUi === 'function') sfxUi('click');
  return EFC_ROOMS.wardens.filter((e) => e.alive).length;
}

/* Enemy radio stays in the combat room: their bark voices and captions only reach a player standing inside it (filter 'bark:audible') */
efcOn('bark:audible', (ok) => (EFC_RANGE.active && PL.ent && !efcRoomsIn(PL.ent, 0) ? false : undefined));
