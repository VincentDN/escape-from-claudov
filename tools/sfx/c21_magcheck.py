"""Bring the close-mic magazine check foley (ElevenLabs Sound Effects v3, 5 December 2026) into the realism_body pack.

Usage (from the repository root):
  python3 tools/sfx/c21_magcheck.py <folder with <cue>-<generation id>.mp3>

Cues M1 to M7 (docs/audio/c21/magcheck.json holds every take's generation id, session and prompt): M1 magazine release
button, M2 magazine dragged out of the well, M3 rounds shifting in the magazine, M4 thumb pressing the top round, M5 magazine
guided back in until the latch, M6 palm slap seating it, M7 glove and sling rustle as the rifle rolls over.

Each take is cut to its sound (leading silence under -45 dBFS removed, 10 ms kept, tail cut at the cue's length with a
60 ms fade), levelled to -20 LUFS with a -1.2 dBTP ceiling, then encoded like the other C21 takes (encode_capped keeps the
MP3 at or under -1 dBTP). Keys are c21_m<n>-<take>; the ledger source is elevenlabs-magcheck in assets/sfx/credits.json
(entries are only ever added or refreshed, never dropped). Used by src/efc/10-efc-raid-magcheck.js (hold-R check and the
opening check) and src/efc/45-efc-sounds.js (reload layers); listen on the #c21 page.
"""
import argparse
import csv
import json
import pathlib
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
from c21_recovery import encode_capped, seconds  # noqa: E402

PACK = 'realism_body'
SOURCE = 'elevenlabs-magcheck'
DOCS = encoder.ROOT / 'docs' / 'audio' / 'c21'
TARGET_LUFS, CEILING = -20.0, -1.2
CAP = {'M1': 1.2, 'M2': 2.6, 'M3': 2.6, 'M4': 2.2, 'M5': 2.4, 'M6': 1.4, 'M7': 2.4}  # seconds kept per cue


def measure(path):
    out = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])
    peak = re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', out)
    return lufs, float(peak[-1]) if peak and peak[-1] != '-inf' else -120.0


def master(src, dst, cap):
    """Trimmed, faded 48 kHz mono WAV at the target loudness under the peak ceiling. Returns the gain applied (dB)."""
    with tempfile.TemporaryDirectory() as tmp:
        cut = pathlib.Path(tmp) / 'cut.wav'
        trim = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.01,'
                f'atrim=0:{cap},afade=t=out:st={max(0.0, cap - 0.06):.3f}:d=0.06')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-ac', '1', '-ar', '48000', '-af', trim,
                        '-c:a', 'pcm_s24le', str(cut)], check=True)
        lufs, peak = measure(cut)
        gain = min(TARGET_LUFS - lufs, CEILING - peak)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(cut), '-af', f'volume={gain:.2f}dB',
                        '-c:a', 'pcm_s24le', str(dst)], check=True)
    return gain


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder', type=pathlib.Path)
    folder = parser.parse_args().folder
    takes = json.loads((DOCS / 'magcheck.json').read_text(encoding='utf-8'))
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(
        nom='Magazine check and reload foley', auteur='ElevenLabs for Escape From Claudov',
        licence='ElevenLabs generated-output terms', url='https://elevenlabs.io/app/flows/gOgAtO1tgojA3S1eBzX4',
        preuve='Owner asked for loud close-mic magazine check foley and approved ElevenLabs credits on 5 December 2026. '
               'Generation IDs and prompts in docs/audio/c21/magcheck.json')
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    counts, entries, rows = {}, [], []
    with tempfile.TemporaryDirectory() as tmp:
        for row in takes:
            cue = row['cue']
            counts[cue] = counts.get(cue, 0) + 1
            key = f'c21_{cue.lower()}-{counts[cue]}'
            wav = pathlib.Path(tmp) / f'{key}.wav'
            gain = master(folder / f"{cue}-{row['id']}.mp3", wav, CAP[cue])
            trim = encode_capped(wav, encoder.OUT / PACK / f'{key}.mp3', rate, quality)
            meta['s'][key] = encoder.meta_of(wav)
            rows.append(dict(cue=cue, id=row['id'], key=key, duration=f'{seconds(wav):.3f}', gain_db=f'{gain:.1f}',
                             mp3_trim_db=f'{trim:.1f}'))
            entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(DOCS / 'magcheck-levels.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f'{len(rows)} takes encoded into {PACK}')


if __name__ == '__main__':
    main()
