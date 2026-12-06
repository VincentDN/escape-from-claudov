// C16-7: bark voice playback rules, without a browser. Banks per voice group, the same take on every machine, one line per speaker
// at a time, warnings always play, and nothing plays when the setting is off or the speaker is out of range.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const src = (f) => readFileSync(new URL('../../../src/efc/' + f, import.meta.url), 'utf8');
const V3 = class { constructor(x, y, z) { Object.assign(this, { x, y, z }); } distanceTo(o) { return Math.hypot(this.x - o.x, this.y - o.y, this.z - o.z); } };

function fixture() {
  const hooks = new Map(), played = [];
  const takes = [{ d: 1.2 }, { d: 1.4 }, { d: 1.3 }, { d: 1.5 }];
  const ctx = {
    MATCH: { time: 0 }, Settings: {}, V3, camera: { position: new V3(0, 1.6, 0) }, SFX_PACKS: {}, raid: true,
    AU: { ready: true, ctx: { currentTime: 0 }, bus: 'bus', hud: 'hud' },
    SFX: { bank: new Map() },
    efcRaidMode: () => ctx.raid, efcRaidLive: () => ctx.raid, efcIsHost: () => true, efcIsHumanEnt: () => false, entities: [],
    efcOn: (k, f) => hooks.set(k, [...(hooks.get(k) || []), f]), efcEmit: () => {}, efcProvide: () => {},
    sfxHas: (b) => ctx.SFX.bank.has(b), sfxLoad: () => {},
    auOut: (pos, a, b, c, d, bus) => ({ pos, bus }),
    sfxPlay: (bank, dest, t, o) => { played.push({ bank, bus: dest.bus, t, e: o.e }); return {}; },
  };
  for (const g of 'wsx') for (const k of ['spot', 'reload', 'frag', 'execute_final']) ctx.SFX.bank.set(`bark_${g}_${k}`, takes);
  runInNewContext(src('45b-efc-barks.js') + src('45d-efc-bark-voice.js') + '\nthis.EFC_BARKV = EFC_BARKV;', ctx);
  const bark = (b) => { for (const f of hooks.get('bark')) f(b); };
  return { ctx, hooks, played, bark, takes };
}
const at = (id, kind, x = 10, voice = 'w', t = 0) => ({ id, kind, voice, line: '', pos: [x, 0, 0], at: t });

test('banks follow the voice group and every kind of the catalogue has a recorded bank', () => {
  const { ctx } = fixture();
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 'w')), 'bark_w_spot');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 's')), 'bark_s_spot');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, 'x')), 'bark_x_spot');
  assert.equal(ctx.efcBarkVoiceBank(at(1, 'spot', 0, undefined)), 'bark_w_spot');
  const meta = JSON.parse(readFileSync(new URL('../../../assets/sfx/barks/meta.json', import.meta.url), 'utf8'));
  const files = readdirSync(new URL('../../../assets/sfx/barks/', import.meta.url));
  const kinds = runInNewContext(src('45b-efc-barks.js') + '\nObject.keys(EFC_BARKS)', { efcOn() {}, efcProvide() {} });
  for (const g of 'wsx') for (const k of kinds) {
    const n = files.filter((f) => f.startsWith(`bark_${g}_${k}-`)).length;
    assert.equal(n, 16, `bark_${g}_${k}: 16 takes (x4 batch, 6 Dec 2026)`);
    for (let i = 1; i <= 16; i++) assert.ok(meta.s[`bark_${g}_${k}-${i}`], `meta for bark_${g}_${k}-${i}`);
  }
});

test('the take depends only on the bark, so host and guests hear the same one', () => {
  const { ctx } = fixture();
  const b = at(7, 'spot', 10, 'w', 12.34);
  assert.equal(ctx.efcBarkVoiceTake(b, 4), ctx.efcBarkVoiceTake({ ...b, relayed: true }, 4));
  const seen = new Set(); for (let i = 0; i < 40; i++) seen.add(ctx.efcBarkVoiceTake(at(i, 'spot', 0, 'w', i * 0.7), 4));
  assert.ok(seen.size >= 3, 'takes vary across barks');
});

test('one line per speaker at a time; warnings always play on the HUD bus', () => {
  const { ctx, played, bark } = fixture();
  bark(at(1, 'spot')); assert.equal(played.length, 1); assert.equal(played[0].bus, 'bus');
  ctx.MATCH.time = 0.5; bark(at(1, 'reload', 10, 'w', 0.5)); assert.equal(played.length, 1, 'same speaker still talking');
  bark(at(2, 'reload', 10, 'w', 0.5)); assert.equal(played.length, 2, 'another speaker may talk');
  bark(at(1, 'frag', 10, 'w', 0.5)); assert.equal(played.length, 3, 'a grenade warning always plays');
  assert.equal(played[2].bus, 'hud');
  ctx.MATCH.time = 3; bark(at(1, 'reload', 10, 'w', 3)); assert.equal(played.length, 4, 'free again once the line ended');
  assert.ok(played[0].t > 0 && played[0].t <= 0.15, 'sound travel delay, capped');
});

test('nothing plays out of range, outside a raid, with the voices off, or when the bank is missing', () => {
  const { ctx, played, bark } = fixture();
  bark(at(1, 'spot', 60)); assert.equal(played.length, 0, 'beyond 45 m');
  ctx.raid = false; bark(at(2, 'spot')); ctx.raid = true;
  ctx.Settings.efcBarkVoice = false; bark(at(3, 'spot')); delete ctx.Settings.efcBarkVoice;
  bark(at(4, 'lost')); assert.equal(played.length, 0);
  ctx.AU.ready = false; bark(at(5, 'spot')); assert.equal(played.length, 0);
});

test('raid start clears who is talking', () => {
  const { ctx, played, bark, hooks } = fixture();
  bark(at(1, 'spot')); ctx.MATCH.time = 0.2;
  for (const f of hooks.get('raid:begin')) f();
  bark(at(1, 'reload', 10, 'w', 0.2)); assert.equal(played.length, 2);
});
