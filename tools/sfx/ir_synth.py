"""C21-2: our own synthetic impulse responses for the six spaces of the C21 plan (section 3.2), wholly generated here, so they
carry no licence question. Each IR is exponentially decaying noise with its own decay per band (dark spaces lose highs fast) plus
early reflections from a simple image-source box model of the space, so a small room sounds boxy, a corridor flutters and a
hall rings long. Outdoor IRs have no box: sparse façade slaps for the street, a long low-passed roll for open ground.

Usage (from the repository root):  python3 tools/sfx/ir_synth.py
Writes assets/sfx/realism_space/<id>.mp3 and meta.json (48 kHz stereo masters encoded like every pack), and the ledger
source 'efc-ir-synth' in assets/sfx/credits.json. Deterministic: the same seed gives the same files.
"""
import json
import pathlib
import sys
import tempfile
import wave

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import build_sfx as encoder  # noqa: E402

SR = 48000
PACK = 'realism_space'
SOURCE = 'efc-ir-synth'
# Bands: (low edge Hz, high edge Hz). Decay times per space are RT60 seconds per band.
BANDS = [(20, 200), (200, 800), (800, 3000), (3000, 8000), (8000, 20000)]

# id: room size (m, x y z) or None outdoors, RT60 per band, early reflection gain, absorption per bounce, length s, label
SPACES = {
    'ir_room_s': dict(box=(3.2, 2.6, 3.8), rt=(0.45, 0.42, 0.38, 0.3, 0.2), er=1.0, absorb=0.82, dur=0.8,
                      label='small room, walls under 4 m: boxy, painful, strong early reflections'),
    'ir_corridor': dict(box=(1.8, 2.6, 22.0), rt=(0.8, 0.75, 0.7, 0.55, 0.35), er=1.0, absorb=0.9, dur=1.2, flutter=(1.8, 0.85),
                        label='concrete corridor, two near walls: flutter echo'),
    'ir_hall': dict(box=(26.0, 9.0, 34.0), rt=(1.9, 1.7, 1.6, 1.25, 0.8), er=0.55, absorb=0.88, dur=2.6,
                    label='hall or warehouse, walls over 12 m: long tail'),
    'ir_concrete': dict(box=(8.0, 2.5, 11.0), rt=(1.5, 1.15, 1.0, 0.7, 0.4), er=0.8, absorb=0.86, dur=1.8, low_boost=4.0,
                        label='basement or bunker: dense, dark, boomy below 200 Hz'),
    'ir_urban': dict(box=None, rt=(1.3, 1.2, 1.1, 0.8, 0.5), er=0.0, absorb=0.0, dur=1.8, slaps=[(0.07, 0.55), (0.16, 0.42), (0.31, 0.3), (0.52, 0.2), (0.8, 0.12)],
                     diffuse=0.35, label='street, no roof, façades 5 to 60 m: sharp slaps'),
    'ir_open': dict(box=None, rt=(2.8, 2.5, 1.6, 0.8, 0.4), er=0.0, absorb=0.0, dur=3.2, roll=True, diffuse=0.6,
                    label='open ground or forest, no walls: rolling thunder, trees soften the highs'),
}


def band_noise(rng, n, lo, hi):
    """White noise band-limited to [lo, hi) Hz by an FFT mask with soft edges."""
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    edge = lambda x, c, w: 1 / (1 + np.exp(-(x - c) / w))  # noqa: E731
    mask = edge(f, lo, max(5.0, lo * 0.15)) * (1 - edge(f, hi, max(20.0, hi * 0.15)))
    return np.fft.irfft(spec * mask, n)


def lowpass(x, hz):
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(spec / np.sqrt(1 + (f / hz) ** 4), len(x))


def early_reflections(box, absorb, n, ear):
    """Image sources up to order 3 in a box, source and listener 1 m apart near the middle; returns an impulse train for one ear."""
    out = np.zeros(n)
    lx, ly, lz = box
    src = np.array([lx * 0.5, 1.4, lz * 0.5 - 0.5])
    lis = np.array([lx * 0.5 + ear * 0.09, 1.5, lz * 0.5 + 0.5])
    direct = np.linalg.norm(src - lis)
    for i in range(-3, 4):
        for j in range(-2, 3):
            for k in range(-3, 4):
                order = abs(i) + abs(j) + abs(k)
                if order == 0 or order > 3:
                    continue
                img = np.array([(i * lx + (src[0] if i % 2 == 0 else lx - src[0])),
                                (j * ly + (src[1] if j % 2 == 0 else ly - src[1])),
                                (k * lz + (src[2] if k % 2 == 0 else lz - src[2]))])
                d = np.linalg.norm(img - lis)
                t = int((d - direct) / 343 * SR)
                if 0 < t < n:
                    out[t] += (absorb ** order) * direct / d
    return out


def synth(sid, s, seed):
    rng = np.random.default_rng(seed)
    n = int(s['dur'] * SR)
    t = np.arange(n) / SR
    chans = []
    for ear in (-1, 1):
        tail = np.zeros(n)
        for (lo, hi), rt in zip(BANDS, s['rt']):
            env = np.exp(-6.91 * t / rt)  # -60 dB at rt
            g = s.get('low_boost', 1.0) if lo < 200 else 1.0
            tail += band_noise(rng, n, lo, hi) * env * g
        onset = np.clip(t / (0.004 if s['box'] else 0.03), 0, 1)  # build-up: fast in a room, slow outside
        tail *= onset * s.get('diffuse', 1.0)
        if s['box']:
            er = early_reflections(s['box'], s['absorb'], n, ear)
            er = np.convolve(er, np.hanning(24) / 6, mode='same')  # smear each reflection a little
            tail = tail / (np.abs(tail).max() + 1e-9) * 0.6 + er / (np.abs(er).max() + 1e-9) * s['er']
        if s.get('flutter'):
            period, fb = s['flutter']  # metres between the two near walls -> flutter repeats
            dly = int(2 * period / 343 * SR)
            imp = np.zeros(n)
            for m in range(1, 60):
                if m * dly >= n:
                    break
                imp[m * dly] = fb ** m
            tail = tail + np.convolve(tail[:n // 4], imp, mode='full')[:n] * 0.5
        for dt, g in s.get('slaps', []):  # outdoor façades: discrete slaps, dark, slightly different per ear
            i = int((dt + ear * 0.0015 * rng.random()) * SR)
            burst = band_noise(rng, int(0.012 * SR), 300, 2500) * np.hanning(int(0.012 * SR))
            if i + len(burst) < n:
                tail[i:i + len(burst)] += burst / (np.abs(burst).max() + 1e-9) * g
        if s.get('roll'):
            rumble = lowpass(rng.standard_normal(n), 400) * np.exp(-t / 0.9) * (0.6 + 0.4 * np.sin(2 * np.pi * 1.7 * t + ear))
            tail = tail / (np.abs(tail).max() + 1e-9) + rumble / (np.abs(rumble).max() + 1e-9) * 0.7
        fade = int(0.1 * SR)
        tail[-fade:] *= np.linspace(1, 0, fade)
        chans.append(tail)
    x = np.stack(chans, 1)
    return x / (np.abs(x).max() + 1e-9) * 0.89  # -1 dBFS peak


def write_wav(path, x):
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2')
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(x.shape[1]); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())


def main():
    out = encoder.OUT / PACK
    out.mkdir(parents=True, exist_ok=True)
    meta, entries = {}, []
    rate, quality = encoder.enc_of(PACK)
    with tempfile.TemporaryDirectory() as tmp:
        for i, (sid, s) in enumerate(SPACES.items()):
            wav = pathlib.Path(tmp) / f'{sid}.wav'
            write_wav(wav, synth(sid, s, 2112 + i))
            encoder.encode(wav, out / f'{sid}-1.mp3', rate, quality)
            meta[f'{sid}-1'] = encoder.meta_of(wav)
            entries.append(dict(id=f'{sid}-1', pack=PACK, source=SOURCE, fichier='tools/sfx/ir_synth.py',
                                detail=f"{s['label']}; RT60 {s['rt'][1]} s mid, {s['dur']} s long"))
    (out / 'meta.json').write_text(json.dumps(dict(rate=48000, s=dict(sorted(meta.items()))), separators=(',', ':')) + '\n')
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='Synthetic impulse responses (C21 spaces)', auteur='Escape From Claudov (generated by tools/sfx/ir_synth.py)',
                                     licence='Own work, generated by our code (no third-party material)', url='tools/sfx/ir_synth.py',
                                     preuve='Filtered noise and an image-source box model computed by tools/sfx/ir_synth.py; no recording used')
    ledger['sons'] = [e for e in ledger['sons'] if e['source'] != SOURCE] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    print(len(entries), 'impulse responses in', out)


if __name__ == '__main__':
    main()
