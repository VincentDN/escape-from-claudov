"""Build the C16 bark voice pack (assets/sfx/barks) from the ElevenLabs batch downloaded on 5 December 2026.

Usage (from the repository root):
  python3 tools/sfx/c16_barks.py <download folder>

The download folder holds takes.json (cue, generation id, session, prompt, voice, credits, speech_start) and the raw takes as
<cue>-<generation id>.mp3. Raw takes stay out of git (copy them to assets-incoming/barks/ to keep them).

Each take goes through a short radio chain: trim the spoken direction tag and the silences, band-pass 300 Hz to 3.4 kHz,
compress, light tanh saturation, a squelch burst at key-up and key-down, then one loudness for all takes (-16 LUFS) and a
true-peak cap of -1 dBTP after MP3 encoding (same rule as the C21 pipeline). Keys are bark_<group>_<kind>-<n>, so the game's
bank is bark_<group>_<kind> (see src/efc/45d-efc-bark-voice.js). The script writes the pack meta.json, docs/audio/c16
(manifest and durations) and the elevenlabs-c16 ledger entries in assets/sfx/credits.json; other ledger entries are untouched.
"""
import argparse
import collections
import csv
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import c21_recovery as c21  # noqa: E402
import common  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/NHO6gNtb2WRoVt5GmgGy'
SOURCE = 'elevenlabs-c16'
PACK = 'barks'
DOCS = encoder.ROOT / 'docs' / 'audio' / 'c16'
MASTERS = encoder.ROOT / 'assets-incoming' / 'barks' / 'masters'
TARGET_LUFS = -16.0
EXPECTED_TAKES = 204
RADIO = ('highpass=f=300:p=2,highpass=f=300:p=2,lowpass=f=3400:p=2,lowpass=f=3400:p=2,'
         'acompressor=threshold=-22dB:ratio=4:attack=4:release=70:makeup=5,'
         'volume=5dB,asoftclip=type=tanh,volume=-5dB,'
         'areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse')


def loudness(path):
    out = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    vals = re.findall(r'I:\s+(-?[\d.]+|-inf)\s+LUFS', out)
    return float(vals[-1]) if vals and vals[-1] != '-inf' else -70.0


def squelch(n, rng, level):
    """Band-limited noise burst with a fast attack and a short tail: the radio key-up or key-down."""
    noise = rng.standard_normal(n)
    noise = np.convolve(noise, np.ones(6) / 6, mode='same')  # soften the top end
    env = np.minimum(1.0, np.arange(n) / 48.0) * np.exp(-np.arange(n) / (n * 0.45))
    return noise / (np.abs(noise).max() + 1e-9) * env * level


def master(raw, start, dst, seed):
    """Radio-processed 48 kHz mono master of one raw take; returns its length in seconds."""
    with tempfile.TemporaryDirectory() as tmp:
        mid = pathlib.Path(tmp) / 'radio.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{max(0.0, start - 0.04):.3f}', '-i', str(raw), '-ac', '1',
                        '-ar', str(common.SR), '-af', RADIO, '-c:a', 'pcm_f32le', str(mid)], check=True)
        voice = common.load(mid, mono=True)
    fade = int(0.004 * common.SR)
    voice[:fade] *= np.linspace(0, 1, fade)
    voice[-fade * 6:] *= np.linspace(1, 0, fade * 6)
    rng = np.random.default_rng(seed)
    peak = np.abs(voice).max() + 1e-9
    head = squelch(int(0.035 * common.SR), rng, 0.30 * peak)
    tail = squelch(int(0.07 * common.SR), rng, 0.22 * peak)
    gap = np.zeros(int(0.01 * common.SR))
    out = np.concatenate([head, gap, voice, gap, tail]).astype(np.float32)
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        f32 = pathlib.Path(tmp) / 'out.f32'
        out.tofile(f32)
        gain = 0.0
        for _ in range(2):  # loudness to the common target, then a limiter so the master peaks near -1.5 dBFS
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(common.SR), '-ac', '1', '-i', str(f32),
                            '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=1:release=30:level=0',
                            '-c:a', 'pcm_s24le', str(dst)], check=True)
            gain += TARGET_LUFS - loudness(dst)
    return len(out) / common.SR


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('download', type=pathlib.Path)
    folder = parser.parse_args().download
    takes = json.loads((folder / 'takes.json').read_text(encoding='utf-8-sig'))
    if len({row['id'] for row in takes}) != EXPECTED_TAKES:
        raise ValueError(f'Expected {EXPECTED_TAKES} takes, found {len(takes)}')
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='C16 enemy radio barks', auteur='ElevenLabs for Escape From Claudov',
                                     licence='ElevenLabs generated-output terms', url=FLOW,
                                     preuve='Owner approved the five-line sample sheet on 5 December 2026. Generation IDs, voices and '
                                            'prompts in docs/audio/c16/manifest.json; batch log in docs/barks.md')
    rate, quality = encoder.enc_of(PACK)
    meta, entries, durations, trims = {}, [], [], []
    for row in sorted(takes, key=lambda r: r['cue']):
        m = re.fullmatch(r'(bark_[wsx]_[a-z_]+)_(\d)', row['cue'])
        key = f'{m.group(1)}-{m.group(2)}'
        raw = folder / f"{row['cue']}-{row['id']}.mp3"
        wav = MASTERS / f'{key}.wav'
        seconds = master(raw, row.get('speech_start') or 0.0, wav, seed=int(m.group(2)) * 7919 + len(key))
        trim = c21.encode_capped(wav, encoder.OUT / PACK / f'{key}.mp3', rate, quality)
        if trim:
            trims.append((key, trim))
        meta[key] = encoder.meta_of(wav)
        durations.append(dict(cue=row['cue'], id=row['id'], key=key, duration=f'{seconds:.3f}',
                              lufs=f'{loudness(wav):.1f}', peak=f"{c21.true_peak(encoder.OUT / PACK / f'{key}.mp3'):.1f}"))
        entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    (encoder.OUT / PACK / 'meta.json').write_text(
        json.dumps(dict(rate=48000, s=dict(sorted(meta.items()))), separators=(',', ':')) + '\n')
    ledger['sons'] = [e for e in ledger['sons'] if e['source'] != SOURCE] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    DOCS.mkdir(parents=True, exist_ok=True)
    manifest = [{k: row[k] for k in ('cue', 'id', 'session', 'voice', 'prompt', 'credits')} for row in sorted(takes, key=lambda r: r['cue'])]
    (DOCS / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(DOCS / 'durations.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['cue', 'id', 'key', 'duration', 'lufs', 'peak'])
        writer.writeheader()
        writer.writerows(durations)
    per = collections.Counter(e['id'].rsplit('-', 1)[0] for e in entries)
    print(f'{len(entries)} takes in {len(per)} banks, {sum(r["credits"] for r in takes)} credits; peak trims:',
          ', '.join(f'{k} {t:+.1f} dB' for k, t in trims) or 'none')


if __name__ == '__main__':
    main()
