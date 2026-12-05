/* C21-11: the "Scenes" part of the #c21 listening page (46-efc-c21-audition.js). Each button stages one raid moment through the
   game's own sound code, so what plays is what a raid plays: a rifle shot at 5 to 650 m, each band a real recording of the gun at
   that distance (C21-1), with the speed-of-sound delay and
   the supersonic crack when aimed at you), the same shot in each of the six spaces with our impulse responses, a shot behind
   no, one and two walls, and the wound reactions. The page is a menu, so each scene briefly sets the match mode to raid while
   it calls the sound functions, then puts it back. */
const EFC_C21_SCENES = [
  ['Distance (rifle, open ground; aimed at you unless noted)', [
    ['d5', '5 m (near take)'], ['d80', '80 m (mid band)'], ['d150', '150 m (far band): crack, then the report'],
    ['d230', '230 m: crack, then the report 0.7 s later'], ['d230a', '230 m, aimed away: no crack'],
    ['d400', '400 m (very far): the report 1.2 s late'], ['d650', '650 m (very far), aimed away: 1.9 s late']]],
  ['Spaces (rifle at 15 m, the listener in each space)', [
    ['s_room_s', 'Small room'], ['s_corridor', 'Corridor: flutter'], ['s_hall', 'Hall or warehouse'], ['s_concrete', 'Basement or bunker'],
    ['s_urban', 'Street: façade slaps'], ['s_open', 'Open ground: rolling tail']]],
  ['Walls between (rifle at 30 m, street)', [['w0', 'Clear line'], ['w1', 'Behind one wall'], ['w2', 'Behind two walls']]],
  ['Wounds (an enemy 6 m to your right)', [
    ['h_light', 'Light hit'], ['h_hard', 'Hard hit: scream'], ['h_die', 'Killed: cry cut short, body falls'], ['h_head', 'Headshot kill: silence'],
    ['h_fem', 'Woman hit'], ['h_mud', 'Body falls on mud']]],
];
const EFC_C21_SCENE = { shooter: { yaw: 0, pitch: 0 } };

function efcC21ScenesHtml() {
  let h = '<h1 style="margin-top:28px">Scenes</h1><p>Raid moments through the game\'s own sound code: distance, rooms, walls and wounds. '
    + 'Press Start audio first and wait for every pack to say ready.</p>';
  for (const [title, rows] of EFC_C21_SCENES) {
    h += `<h2>${title}</h2><p>` + rows.map(([id, label]) => `<button data-a="sc:${id}">${label}</button>`).join(' ') + '</p>';
  }
  return h;
}

/* A point d metres in front of the camera (flat), and the shooter's aim at the listener (or turned away) */
function efcC21ScenePoint(d, side = 0) {
  const f = new V3(); camera.getWorldDirection(f); f.y = 0; f.normalize();
  const r = new V3(-f.z, 0, f.x), p = camera.position;
  return new V3(p.x + f.x * d + r.x * side, p.y, p.z + f.z * d + r.z * side);
}
function efcC21SceneAim(from, away) {
  const l = camera.position, dx = l.x - from.x, dy = l.y - from.y, dz = l.z - from.z;
  EFC_C21_SCENE.shooter.yaw = Math.atan2(-dx, -dz) + (away ? 0.6 : 0);
  EFC_C21_SCENE.shooter.pitch = Math.atan2(dy, Math.hypot(dx, dz));
}

/* Run fn as if in a raid, with the listener's space set (indoor spaces turn the engine's indoor reverb up) */
function efcC21SceneRaid(space, fn) {
  const mode = MATCH.mode, sky = VM.sky, indoor = space !== 'urban' && space !== 'open';
  MATCH.mode = 'raid'; VM.sky = indoor ? 0 : 1;
  try {
    efcSpaceApply(space);
    const t = AU.ctx.currentTime;
    AU.verbOutG.gain.setValueAtTime(indoor ? 0.3 : 1, t); AU.verbInG.gain.setValueAtTime(indoor ? 1.1 : 0, t);
    fn();
  } finally { MATCH.mode = mode; VM.sky = sky; }
}

function efcC21Shot(d, space, opts = {}) {
  const at = efcC21ScenePoint(d);
  efcC21SceneAim(at, opts.away);
  efcC21SceneRaid(space, () => {
    if (opts.walls !== undefined) EFC_OCCL.cache.set(EFC_C21_SCENE.shooter, { n: opts.walls, t: AU.ctx.currentTime });
    sfxGun('ak', at, EFC_C21_SCENE.shooter);
  });
}

function efcC21Wound(v, g, cut, fall) {
  const p = efcC21ScenePoint(0.01, 6);
  efcC21SceneRaid('urban', () => efcNetRun(EFC.netClient, 'c21w', { x: p.x, y: p.y, z: p.z, v, g, c: cut || 0, d: 0.05 }));
  if (fall) setTimeout(() => efcC21Fall(p, fall), 700);
}

/* The page has no map to read the ground from, so the fall bank is chosen here (C6 concrete, C7 mud and leaves) */
function efcC21Fall(p, ground) { sfxAt(ground === 'mud' ? 'c21_c7' : 'c21_c6', p, 0.55, { ref: 4, roll: 1.2, verb: 0.08 }); }

function efcC21Scene(id) {
  if (!AU.ready || !sfxReady('realism_space') || !sfxReady('realism_body') || !sfxReady('realism_fire') || !AU.verbReal) {
    efcC21Start(); return efcC21Status('still loading: press again when every pack is ready');
  }
  EFC_OCCL.cache = new WeakMap();
  const S = { d5: [5], d80: [80], d150: [150], d230: [230], d230a: [230, 'open', { away: true }], d400: [400], d650: [650, 'open', { away: true }] };
  if (S[id]) efcC21Shot(S[id][0], S[id][1] || 'open', S[id][2]);
  else if (id.startsWith('s_')) efcC21Shot(15, id.slice(2));
  else if (id[0] === 'w') efcC21Shot(30, 'urban', { walls: +id[1] });
  else if (id === 'h_light') efcC21Wound('c21_b1', 'c21_c1');
  else if (id === 'h_hard') efcC21Wound('c21_b2', 'c21_c1');
  else if (id === 'h_die') efcC21Wound('c21_b4', 'c21_c1', 0.7, 'concrete');
  else if (id === 'h_head') efcC21Wound(null, 'c21_c3', 0, 'concrete');
  else if (id === 'h_fem') efcC21Wound('c21_b7', 'c21_c1');
  else if (id === 'h_mud') efcC21Fall(efcC21ScenePoint(4, 2), 'mud');
  efcC21Status('scene ' + id + (EFC_GUNFIRE.log.length ? ' | last crack ' + JSON.stringify(EFC_GUNFIRE.log[EFC_GUNFIRE.log.length - 1]) : ''));
}
