"""Distant, garbled radio chain for the lost-contact intercept (owner, 6 December 2026): "much stronger distant garbled radio,
more quiet, as if you are picking up a distant transmission". Used by tools/sfx/c16_barks_x4.py for the radio_* keys.

Steps on a dry voice take: trim silences; narrow band 550 Hz to 2.2 kHz (steep); hard compression and drive; 8 kHz sample-rate
crush and 7-bit grit; slow fading (the signal drifting in and out) plus short random dropouts; a static bed with crackle under the
whole line; a faint drifting heterodyne whistle; squelch bursts at key-up and key-down; then -28 LUFS (the near barks sit at
-16 LUFS) with the usual limiter. Deterministic per seed.
"""
import pathlib
import subprocess
import tempfile

import numpy as np

import c16_barks as c16
import common

TARGET_LUFS = -28.0
BAND = ('highpass=f=550:p=2,highpass=f=550:p=2,highpass=f=550:p=2,lowpass=f=2200:p=2,lowpass=f=2200:p=2,lowpass=f=2200:p=2,'
        'acompressor=threshold=-28dB:ratio=8:attack=2:release=60:makeup=8,volume=8dB,asoftclip=type=tanh,volume=-6dB,'
        'aresample=8000,aresample=48000,acrusher=bits=7:mix=0.35:mode=log:aa=1,'
        'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02,'
        'areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse')


def band(x, lo, hi):
    """Crude FFT band-pass for the noise layers."""
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / common.SR)
    f[(hz < lo) | (hz > hi)] = 0
    return np.fft.irfft(f, len(x))


def smooth_noise(n, rng, rate_hz):
    """Slow random curve in 0..1 changing at about rate_hz."""
    pts = max(2, int(n / common.SR * rate_hz) + 2)
    return np.interp(np.arange(n), np.linspace(0, n, pts), rng.random(pts))


def garble(voice, rng):
    n = len(voice)
    fade = 0.35 + 0.65 * smooth_noise(n, rng, 2.5) ** 0.7  # signal drifting in and out
    gate = np.ones(n)
    t = int(rng.uniform(0.15, 0.5) * common.SR)
    while t < n:  # short dropouts, a few per second
        w = int(rng.uniform(0.03, 0.14) * common.SR)
        ramp = min(w // 2, 96)
        seg = np.full(w, rng.uniform(0.0, 0.15))
        seg[:ramp] = np.linspace(1, seg[ramp], ramp)
        seg[-ramp:] = np.linspace(seg[-ramp - 1], 1, ramp)
        gate[t:t + w] = seg[:len(gate[t:t + w])]
        t += w + int(rng.uniform(0.25, 0.9) * common.SR)
    return voice * fade * gate


def bed(n, rng, level):
    """Static hiss, crackle and a faint drifting whistle, all inside the radio band."""
    hiss = band(rng.standard_normal(n), 400, 3000)
    hiss *= (0.6 + 0.4 * smooth_noise(n, rng, 4)) / (np.abs(hiss).max() + 1e-9)
    crackle = np.zeros(n)
    for at in rng.integers(0, n, int(n / common.SR * 18)):
        k = int(rng.integers(20, 160))
        crackle[at:at + k] += rng.standard_normal(len(crackle[at:at + k])) * rng.uniform(0.3, 1.0)
    crackle = band(crackle, 600, 4000)
    crackle /= np.abs(crackle).max() + 1e-9
    f0 = rng.uniform(1100, 1700)
    freq = f0 + 120 * (smooth_noise(n, rng, 0.8) - 0.5)
    whistle = np.sin(2 * np.pi * np.cumsum(freq) / common.SR) * (0.2 + 0.8 * smooth_noise(n, rng, 1.5))
    return level * (0.55 * hiss + 0.35 * crackle + 0.06 * whistle)


def master(raw, dst, seed):
    """Distant-radio 48 kHz mono master of one take; returns its length in seconds."""
    with tempfile.TemporaryDirectory() as tmp:
        mid = pathlib.Path(tmp) / 'band.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1', '-ar', str(common.SR), '-af', BAND,
                        '-c:a', 'pcm_f32le', str(mid)], check=True)
        voice = common.load(mid, mono=True)
    rng = np.random.default_rng(seed)
    voice = voice / (np.abs(voice).max() + 1e-9)
    lead, tail = int(0.25 * common.SR), int(0.3 * common.SR)
    body = np.concatenate([np.zeros(lead), garble(voice, rng), np.zeros(tail)])
    out = body + bed(len(body), rng, 0.32)
    edge = int(0.06 * common.SR)
    out[:edge] *= np.linspace(0, 1, edge)
    out[-edge:] *= np.linspace(1, 0, edge)
    head = c16.squelch(int(0.05 * common.SR), rng, 0.55)
    end = c16.squelch(int(0.09 * common.SR), rng, 0.45)
    out = np.concatenate([head, out, end]).astype(np.float32)
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        f32 = pathlib.Path(tmp) / 'out.f32'
        out.tofile(f32)
        gain = 0.0
        for _ in range(2):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(common.SR), '-ac', '1', '-i', str(f32),
                            '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=1:release=30:level=0',
                            '-c:a', 'pcm_s24le', str(dst)], check=True)
            gain += TARGET_LUFS - c16.loudness(dst)
    return len(out) / common.SR
