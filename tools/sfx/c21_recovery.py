"""Rebuild the level-adjusted C21 banks (realism_fire, realism_body) from the recovered ElevenLabs export.

Usage (from the repository root):
  python3 tools/sfx/c21_recovery.py <recovery folder>

The recovery folder holds manifest.json (cue, generation id, session, prompt), levels.csv and masters/<cue>-<id>.wav
(48 kHz mono, already levelled: -1.2 dBTP peak ceiling, vocals at -18 LUFS). This script encodes each master into its pack,
keeps every encoded take at or under -1 dBTP (MP3 encoding can push peaks up by about 1 dB, so a take that overshoots is
re-encoded with the gain trimmed), writes the pack meta.json, copies the batch records into docs/audio/c21 with exact
durations, and writes the elevenlabs-c21 ledger entries in assets/sfx/credits.json. Run it again after any retake.
"""
import argparse
import collections
import csv
import json
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import build_sfx as encoder  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/gOgAtO1tgojA3S1eBzX4'
SOURCE = 'elevenlabs-c21'
DOCS = encoder.ROOT / 'docs' / 'audio' / 'c21'
PEAK_CEILING = -1.0  # dBTP, plan section 4.3 / C21-5
EXPECTED_TAKES, EXPECTED_CUES = 85, 32


def true_peak(path):
    """True peak of an audio file in dBTP (ffmpeg ebur128)."""
    out = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    peaks = re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', out)
    return float(peaks[-1]) if peaks and peaks[-1] != '-inf' else -120.0


def encode_capped(wav, dst, rate, quality):
    """Encode like build_sfx.encode, then trim the gain until the MP3's true peak is at or under PEAK_CEILING."""
    encoder.encode(wav, dst, rate, quality)
    trim = 0.0
    for _ in range(4):
        over = true_peak(dst) - PEAK_CEILING
        if over <= 0:
            return trim
        trim -= over + 0.1
        with tempfile.TemporaryDirectory() as tmp:
            quieter = pathlib.Path(tmp) / 'trim.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-af', f'volume={trim:.2f}dB',
                            '-c:a', 'pcm_s24le', str(quieter)], check=True)
            encoder.encode(quieter, dst, rate, quality)
    raise ValueError(f'{dst.name}: true peak still above {PEAK_CEILING} dBTP after trimming')


def seconds(wav):
    with wave.open(str(wav)) as w:
        return w.getnframes() / w.getframerate()


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('recovery', type=pathlib.Path)
    folder = parser.parse_args().recovery
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='C21 combat sound effects', auteur='ElevenLabs for Escape From Claudov',
                                     licence='ElevenLabs generated-output terms', url=FLOW,
                                     preuve='Owner approved the C21-4 pilot on 4 December 2026. Generation IDs and original prompts in docs/audio/c21/manifest.json; '
                                            'batch log in docs/audio/c21/README.md')
    takes = json.loads((folder / 'manifest.json').read_text(encoding='utf-8-sig'))
    if len({row['id'] for row in takes}) != EXPECTED_TAKES or len({row['cue'] for row in takes}) != EXPECTED_CUES:
        raise ValueError(f'Expected the complete recovery of {EXPECTED_TAKES} takes for {EXPECTED_CUES} cues')
    counts = collections.Counter()
    metadata = collections.defaultdict(dict)
    entries, durations, trims = [], [], []
    for row in takes:
        cue = row['cue']
        pack = 'realism_fire' if cue.startswith('A') else 'realism_body'
        counts[cue] += 1
        key = f"c21_{cue.lower()}-{counts[cue]}"
        wav = folder / 'masters' / f"{cue}-{row['id']}.wav"
        rate, quality = encoder.enc_of(pack)
        trim = encode_capped(wav, encoder.OUT / pack / (key + '.mp3'), rate, quality)
        if trim:
            trims.append((key, trim))
        metadata[pack][key] = encoder.meta_of(wav)
        durations.append(dict(cue=cue, id=row['id'], key=key, duration=f'{seconds(wav):.3f}'))
        entries.append(dict(id=key, pack=pack, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    for pack, samples in metadata.items():
        path = encoder.OUT / pack / 'meta.json'
        old = json.loads(path.read_text())['s'] if path.exists() else {}
        old.update(samples)
        path.write_text(json.dumps(dict(rate=48000, s=dict(sorted(old.items()))), separators=(',', ':')) + '\n')
    ledger['sons'] = [entry for entry in ledger['sons'] if entry['source'] != SOURCE] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    DOCS.mkdir(parents=True, exist_ok=True)
    for name in ('manifest.json', 'levels.csv', 'verification.json'):
        shutil.copyfile(folder / name, DOCS / name)
    with open(DOCS / 'durations.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['cue', 'id', 'key', 'duration'])
        writer.writeheader()
        writer.writerows(durations)
    print(f'{len(entries)} takes encoded; peak trims after MP3 encoding:',
          ', '.join(f'{k} {t:+.1f} dB' for k, t in trims) or 'none')


if __name__ == '__main__':
    main()
