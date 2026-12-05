"""Synthesise the raid hit-marker sounds (5 December 2026) into the realism_body pack. Pure synthesis, no recordings.

Usage (from the repository root):
  python3 tools/sfx/c21_hitmarker.py

Cues (v2, 5 December 2026, shaped after the owner's references, measured not sampled): H1 hit (snap, dense crunch, body,
low tail), H2 headshot (the hit plus a ringing armour tink), H3 kill (held heavy crunch, sub, rumble tail, second knock). Three takes each (different seeds and small pitch
spreads) so repeated hits never sound machine-gunned. Each take is peak-levelled to -3 dBFS, then encoded like the other C21
takes (encode_capped keeps the MP3 at or under -1 dBTP). Keys are c21_h<n>-<take>; ledger source efc-synth-hitmarker in
assets/sfx/credits.json (entries are only ever added or refreshed, never dropped). Played by src/efc/75-efc-hitmarker.js;
listen on the #c21 page.
"""
import json
import pathlib
import sys
import tempfile
import wave

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
from c21_recovery import encode_capped  # noqa: E402

PACK = 'realism_body'
SOURCE = 'efc-synth-hitmarker'
SR = 48000


def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1.0, t / max(attack, 1e-5)) * np.exp(-t / decay)


def band_noise(rng, n, lo, hi):
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    spec[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(spec, n)
    return x / (np.abs(x).max() + 1e-9)


def ping(n, freqs, decay, k=1.0):
    t = np.arange(n) / SR
    return sum(a * np.sin(2 * np.pi * f * k * t) * np.exp(-t / (decay * d)) for f, a, d in freqs)


def grains(rng, n, lo, hi, span, count, gl=(0.0008, 0.003)):
    """Crunch: `count` short band-limited noise grains, dense at the start and thinning out over `span` seconds."""
    x = np.zeros(n)
    src = band_noise(rng, n, lo, hi)
    for _ in range(count):
        at = int(span * SR * rng.random() ** 2)  # most grains early
        g = int(SR * rng.uniform(*gl))
        if at + g >= n: continue
        amp = rng.uniform(0.4, 1.0) * np.exp(-at / SR / (span * 0.6))
        x[at:at + g] += amp * src[at:at + g] * np.hanning(g)
    return x


def thump(n, k, parts, decay):
    """Body of the hit: low partials under a quick attack."""
    return ping(n, [(f * k, a, d) for f, a, d in parts], decay) * env(n, 0.0008, 10)


def sub(n, k, f0, f1, fall, decay):
    t = np.arange(n) / SR
    sweep = (f0 - f1) * k * np.exp(-t / fall) + f1 * k
    return np.sin(2 * np.pi * np.cumsum(sweep) / SR) * env(n, 0.001, decay)


def click(rng, n, k):
    """Front edge: a 1.5 ms bright snap."""
    return band_noise(rng, n, 2000, 9000) * env(n, 0.0001, 0.0015)


def hit_core(rng, n, k):
    """The hit (owner reference: a modern shooter's hit marker, measured 5 Dec): a snap, about 80 ms of dense crunch from 2 to
    7.5 kHz, a body at about 330 and 520 Hz, and a low 80 Hz tail that is gone by a third of a second."""
    crunch = grains(rng, n, 1800, 7500, 0.085, 90)
    body = thump(n, k, [(330, 1.0, 1.0), (520, 0.6, 0.7), (790, 0.3, 0.5)], 0.035)
    low = sub(n, k, 140, 78, 0.02, 0.07)
    return 1.0 * click(rng, n, k) + 0.75 * crunch + 0.55 * body + 0.6 * low


def h1(rng, k):
    n = int(0.34 * SR)
    x = hit_core(rng, n, k)
    return np.tanh(1.4 * x) / np.tanh(1.4)


def h2(rng, k):
    """Headshot: the hit with a bright armour tink on top (inharmonic plate partials ringing 0.2 s) and a second snap 22 ms later."""
    n = int(0.42 * SR)
    x = hit_core(rng, n, k)
    t = np.arange(n) / SR
    tink = ping(n, [(2870, 1.0, 1.0), (4610, 0.8, 0.8), (6390, 0.5, 0.6), (8120, 0.3, 0.4)], 0.07, k) * env(n, 0.0003, 10)
    tink *= 1 + 0.25 * np.sin(2 * np.pi * 11 * t)  # a slight wobble, like a struck plate
    snap2 = np.roll(click(rng, n, k), int(0.022 * SR)); snap2[:int(0.022 * SR)] = 0
    x = x + 0.65 * tink + 0.6 * snap2
    return np.tanh(1.3 * x) / np.tanh(1.3)


def h3(rng, k):
    """Kill confirm (owner reference measured 5 Dec): a heavy crunch held for about 180 ms over a 94 Hz sub and mid body at
    280, 560 and 730 Hz, then half a second of low rumble with a softer second knock at 0.45 s."""
    n = int(0.72 * SR)
    t = np.arange(n) / SR
    crunch = grains(rng, n, 250, 3200, 0.18, 260, (0.001, 0.004)) + 0.5 * grains(rng, n, 2500, 7800, 0.1, 80)
    body = ping(n, [(280 * k, 0.8, 1.0), (560 * k, 1.0, 1.0), (730 * k, 0.7, 0.8), (1170 * k, 0.4, 0.6)], 0.09) * env(n, 0.001, 10)
    low = sub(n, k, 170, 92, 0.04, 0.22)
    rumble = band_noise(rng, n, 60, 1400) * np.exp(-t / 0.28) * np.minimum(1, t / 0.12) * 0.35
    knock2 = np.zeros(n); i2 = int(0.45 * SR)
    knock2[i2:] = (0.5 * sub(n - i2, k, 120, 80, 0.02, 0.08) + 0.3 * grains(rng, n - i2, 300, 2500, 0.05, 25))
    hold = np.where(t < 0.18, 1.0, np.exp(-(t - 0.18) / 0.12))  # the dense part holds, then falls into the tail
    x = 1.0 * click(rng, n, k) + 0.8 * crunch * hold + 0.6 * body + 0.9 * low + rumble + knock2
    return np.tanh(1.8 * x) / np.tanh(1.8)


CUES = {'H1': (h1, 'hit: snap, short dense crunch, body thump and a low tail (v2, 5 Dec)'),
        'H2': (h2, 'headshot: the hit with a ringing armour tink and a second snap (v2, 5 Dec)'),
        'H3': (h3, 'kill: heavy held crunch over a sub, low rumble tail and a second knock (v2, 5 Dec)')}
TAKES = [(1, 1.0), (2, 0.97), (3, 1.03)]  # (seed, pitch factor)


def write_wav(path, x):
    x = x * (10 ** (-3 / 20) / (np.abs(x).max() + 1e-9))
    fade = int(0.004 * SR)
    x[-fade:] *= np.linspace(1, 0, fade)
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def main():
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(
        nom='Hit marker and kill confirm sounds', auteur='Escape From Claudov (synthesised in tools/sfx/c21_hitmarker.py)',
        licence='Own work', url='https://github.com/VincentDN/escape-from-claudov/blob/beta/tools/sfx/c21_hitmarker.py',
        preuve='Owner asked for a hit marker with a hit sound and a kill sound on 5 December 2026. Generated from code only: '
               'filtered noise, sine partials and a pitch sweep; no recordings or samples.')
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    entries = []
    with tempfile.TemporaryDirectory() as tmp:
        for cue, (fn, detail) in CUES.items():
            for take, k in TAKES:
                key = f'c21_{cue.lower()}-{take}'
                wav = pathlib.Path(tmp) / f'{key}.wav'
                write_wav(wav, fn(np.random.default_rng(take * 17 + ord(cue[1])), k))
                encode_capped(wav, encoder.OUT / PACK / f'{key}.mp3', rate, quality)
                meta['s'][key] = encoder.meta_of(wav)
                entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier='tools/sfx/c21_hitmarker.py', detail=detail))
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(f'{len(entries)} takes encoded into {PACK}')


if __name__ == '__main__':
    main()
