/* RAID: distinguish a tap of the bound Reload key from a held magazine check.
   Box-magazine guns play the slow check (EFC_WEAPON_CHECK_TIMELINES.magHeld, 10-efc-weapon-check.js) with loud close-mic
   ElevenLabs foley (realism_body cues c21_m1..m7, tools/sfx/c21_magcheck.py): glove rustle, release click, the magazine dragged
   out, rounds shifting, a thumb on the top round while it is held up to the lens, then reseat, latch and a hard palm slap.
   The opening check of a raid (auto) runs the same gesture by itself and cannot be cancelled. Bolt, SKS and pump guns keep the
   short 1.55 s timeline. */
const EFC_MAG_CHECK_HOLD = 0.30;
const EFC_MAG_CHECK_VIEW = 0.76;
const EFC_MAG_CHECK_RETURN = 0.42;
/* Slow check, pose seconds: release pressed, view reached (held there), readout shown, magazine latched; auto: hold at the view */
const EFC_MAG_SLOW = { release: 0.9, view: 2.3, readout: 2.1, seat: 2.9, autoHold: 1.7 };
/* [pose time, cue, gain, kick]: fired once as the pose clock passes them (the return starts at the view) */
const EFC_MAG_FOLEY = [
  [0.02, 'm7', 0.6], [0.86, 'm1', 1.0, 'release'], [1.0, 'm2', 1.0, 'pull'], [1.75, 'm3', 0.75],
  [2.32, 'm5', 1.0], [3.03, 'm6', 1.15, 'slap'],
];
let efcRaidMagCheck = null;
Settings.efcMagCount ??= 'rough';

function efcRaidMagCheckReady() {
  return MATCH.state === 'playing' && pointerActive() && !CHAT.open && !KS.map.open &&
    !efcCall('ui:busy') && !busy() && !efcMedHolding() && !PL.ent.efcDowned;
}

function efcRaidMagCheckPress() {
  if (!efcRaidMagCheckReady() || efcWeaponCheckLocked()) return;
  efcRaidMagCheck = { weapon: curW(), start: MATCH.time, active: false };
}

function efcRaidMagCheckPose() {
  return VM.action === 'raidCheck' && VM.actionData.magazine ? VM.actionData : null;
}

function efcRaidMagCheckSend(on, kind, stow = false) {
  const event = { k: 'weaponCheck', held: true, on, kind, stow };
  efcWeaponCheckRemote(PL.ent, event);
  if (MATCH.online) netEvent(event);
}

/* Starts the check now: hold-R once past the tap threshold, or the opening check (auto) */
function efcRaidMagCheckBegin(check) {
  efcWeaponCheckCancel();
  check.active = true;
  const kind = efcWeaponCheckKind(check.weapon.def);
  vmStartAction('raidCheck', Infinity, { kind: kind === 'mag' ? 'magHeld' : kind, magazine: true, auto: !!check.auto });
  efcRaidMagCheckSend(true, kind);
  if (typeof sfxLoad === 'function' && AU.ctx && SFX_PACKS.realism_body && !sfxReady('realism_body')) sfxLoad('realism_body');
}

/* The opening check of a raid (10-efc-weapon-check.js): plays the whole slow check by itself, no key held */
function efcRaidMagCheckAuto() {
  if (!efcRaidMagCheckReady()) return false;
  efcRaidMagCheck = { weapon: curW(), start: MATCH.time, active: false, auto: true };
  efcRaidMagCheckBegin(efcRaidMagCheck);
  return true;
}

/* Pose time where the return starts: the view, or for an early release the matching point on the way back */
function efcRaidMagCheckReturnFrom(t) {
  const S = EFC_MAG_SLOW;
  if (t >= S.view) return S.view;
  return S.view + ((S.view - t) / (S.view - S.release)) * (S.seat - S.view);
}

function efcRaidMagCheckCancel(putBack = false) {
  const pose = efcRaidMagCheckPose();
  if (efcRaidMagCheck?.active) efcEmit('mag:readout', null);
  const slow = pose?.kind === 'magHeld', t = pose ? Math.min(VM.actionT, slow ? EFC_MAG_SLOW.view : EFC_MAG_CHECK_VIEW) : 0;
  const stow = putBack === true && pose && pose.returnStart === undefined && (slow ? t >= EFC_MAG_SLOW.release : VM.actionT >= 0.58);
  if (efcRaidMagCheck?.active || pose) efcRaidMagCheckSend(false, undefined, !!stow);
  efcRaidMagCheck = null;
  if (!pose) return;
  if (stow) {
    pose.returnStart = VM.actionT;
    if (slow) {
      pose.returnFrom = efcRaidMagCheckReturnFrom(t);
      pose.cueAt = Math.min(pose.cueAt ?? 0, EFC_MAG_SLOW.view); // cues on the way back still play after an early release
      VM.actionDur = VM.actionT + EFC_WEAPON_CHECK_TIMELINES.magHeld.dur - pose.returnFrom;
    } else VM.actionDur = VM.actionT + EFC_MAG_CHECK_RETURN;
  } else efcWeaponCheckResetPose();
}

function efcRaidMagCheckRelease() {
  const check = efcRaidMagCheck;
  if (!check || check.auto) return;
  efcRaidMagCheckCancel(check.active);
  if (!check.active && MATCH.time - check.start < EFC_MAG_CHECK_HOLD &&
    efcRaidMagCheckReady() && check.weapon === curW()) startReload();
}

/* Close-mic foley of the slow check: plays the cue through the player's own mix, louder than any handling sound */
function efcRaidMagCheckCue(cue, gain, kick) {
  if (typeof AU !== 'undefined' && AU.ready && typeof sfxReady === 'function' && sfxReady('realism_body') && SFX.bank.get('c21_' + cue)) {
    sfxPlay('c21_' + cue, uiOut(gain), AU.ctx.currentTime, { rate: rand(0.97, 1.03) });
  } else if (cue === 'm1') sfxMech('magout');
  else if (cue === 'm5') sfxMech('magin');
  else if (cue === 'm6') sfxMech('slap');
  if (!kick || typeof vmaCfg !== 'function' || !VM.curDef) return;
  const C = vmaCfg(VM.curDef).recharge, I = C && C.ev[kick === 'slap' ? 'insert' : 'magout'];
  if (!I) return;
  const k = kick === 'slap' ? 1.6 : kick === 'pull' ? 0.45 : 0.3;
  vmChoc(I.vm.map((v) => v * k), C);
  vmCamKick(I.cam, I.fov, C.cam * k);
}

/* Fires the cues the pose clock passed since the last frame, and the held cues (thumb on the top round, rounds settling) */
function efcRaidMagCheckFoley(data, ts) {
  const from = data.cueAt ?? -1;
  for (const [t, cue, gain, kick] of EFC_MAG_FOLEY) if (t > from && t <= ts) efcRaidMagCheckCue(cue, gain, kick);
  data.cueAt = Math.max(from, ts);
  if (data.returnStart !== undefined || VM.actionT <= EFC_MAG_SLOW.view) return;
  const held = VM.actionT - EFC_MAG_SLOW.view;
  if (!data.thumb && held >= 0.4) { data.thumb = 1; efcRaidMagCheckCue('m4', 0.95); }
  if (held >= (data.shift ?? 3.2)) { data.shift = held + 3.4; efcRaidMagCheckCue('m3', 0.55); }
}

/* Pose clock of a held check (06d-reload.js vmChoreo): runs to the view and stays there while held, then plays the return */
function efcRaidMagCheckPoseTime(data, duration) {
  if (data.kind === 'magHeld') {
    const S = EFC_MAG_SLOW;
    let ts;
    if (data.returnStart === undefined) {
      ts = Math.min(VM.actionT, S.view);
      if (VM.actionT > S.view) { // held up to the lens: breathing, and the magazine dips as the thumb presses the top round
        const h = VM.actionT - S.view;
        ts -= 0.06 * env(h, 0.4, 0.5, 0.7, 1.0) + 0.018 * (1 - Math.cos(h * 2.2));
      }
    } else ts = Math.min(duration, data.returnFrom + (VM.actionT - data.returnStart));
    data.old = ts >= 0.92 && ts < S.seat + 0.01 ? 1 : 0; // the magazine is out, in the hand (vmAttachMags)
    efcRaidMagCheckFoley(data, ts);
    return ts;
  }
  if (data.returnStart === undefined) return Math.min(VM.actionT, EFC_MAG_CHECK_VIEW);
  const start = Math.min(data.returnStart, EFC_MAG_CHECK_VIEW);
  return lerp(start, duration, clamp((VM.actionT - data.returnStart) / EFC_MAG_CHECK_RETURN, 0, 1));
}

function efcRaidMagCheckTick(input, hold) {
  const check = efcRaidMagCheck;
  const pose = efcRaidMagCheckPose();
  if (!check && !pose) return;
  const auto = !!(check?.auto || pose?.auto);
  if (!efcRaidMagCheckReady() || (check && ((!auto && !KEYS.KeyR) || check.weapon !== curW() || (check.active && !pose)))) {
    efcRaidMagCheckCancel();
    return;
  }
  if (auto) {
    efcWeaponCheckLockInput(input);
    if (check && VM.actionT >= EFC_MAG_SLOW.view + EFC_MAG_SLOW.autoHold) efcRaidMagCheckCancel(true);
    else if (check && (VM.rlS || 0) >= EFC_MAG_SLOW.readout) efcEmit('mag:readout', check.weapon);
    return;
  }
  if (check && MATCH.time - check.start < EFC_MAG_CHECK_HOLD) return;
  if (hold || input.ads || input.fire || input.firePressed || input.sprint || PL.sprinting ||
    PL.reload || PL.boltT > 0 || PL.knifeOut) {
    efcRaidMagCheckCancel();
    return;
  }
  if (!check) return;
  if (!check.active) efcRaidMagCheckBegin(check);
  else if (pose.kind === 'magHeld' ? (VM.rlS || 0) >= EFC_MAG_SLOW.readout : VM.actionT >= 0.62) efcEmit('mag:readout', check.weapon);
}

efcOn('ui:panel', (open) => { if (open) efcRaidMagCheckCancel(); });
efcOn('died', (victim) => { if (victim === PL.ent) efcRaidMagCheckCancel(); });
efcOn('raid:over', () => efcRaidMagCheckCancel());
efcOn('match:left', efcRaidMagCheckCancel);
addEventListener('blur', () => efcRaidMagCheckCancel());
