"""Synthesise the raid hit-marker sounds (5 December 2026) into the realism_body pack. Pure synthesis, no recordings.

Usage (from the repository root):
  python3 tools/sfx/c21_hitmarker.py

Cues: H1 hit tick (a dry, bright click with a short metal ping), H2 headshot tick (the click with a higher, ringing ping),
H3 kill confirm (a heavier, lower thock with a sub punch under the click). Three takes each (different seeds and small pitch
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


def click(rng, n, k):
    """The tick: a 2 ms bright noise burst, a short metal ping and a tiny body knock."""
    t = np.arange(n) / SR
    burst = band_noise(rng, n, 2500, 9000) * env(n, 0.0002, 0.0025)
    metal = ping(n, [(3150, 1.0, 1.0), (4720, 0.55, 0.7), (7900, 0.25, 0.4)], 0.012, k)
    knock = np.sin(2 * np.pi * 210 * k * t) * env(n, 0.0005, 0.008)
    return 0.9 * burst + 0.45 * metal + 0.35 * knock


def h1(rng, k):
    n = int(0.09 * SR)
    return click(rng, n, k)


def h2(rng, k):
    n = int(0.22 * SR)
    ring = ping(n, [(5200, 1.0, 1.0), (6930, 0.6, 0.8), (9050, 0.3, 0.5)], 0.045, k) * env(n, 0.0004, 1.0)
    return click(rng, n, k * 1.08) + 0.4 * ring


def h3(rng, k):
    n = int(0.42 * SR)
    t = np.arange(n) / SR
    sweep = 150 * k * np.exp(-t / 0.05) + 52 * k  # sub punch falling 200 -> 52 Hz
    sub = np.sin(2 * np.pi * np.cumsum(sweep) / SR) * env(n, 0.001, 0.11)
    thock = band_noise(rng, n, 250, 1600) * env(n, 0.0006, 0.022)
    body = ping(n, [(380, 1.0, 1.0), (610, 0.5, 0.6)], 0.05, k)
    tick = click(rng, n, k * 0.92)
    x = 0.95 * sub + 0.6 * thock + 0.35 * body + 0.7 * tick
    return np.tanh(1.6 * x) / np.tanh(1.6)  # a little saturation for weight


CUES = {'H1': (h1, 'hit tick: bright click with a short metal ping'),
        'H2': (h2, 'headshot tick: the click with a higher ringing ping'),
        'H3': (h3, 'kill confirm: heavy low thock with a falling sub punch under the click')}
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
