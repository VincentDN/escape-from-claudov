"""Bring the close-mic own-shot gun reports (ElevenLabs Sound Effects v3, 5 December 2026) into the realism_fire pack.

Usage (from the repository root):
  python3 tools/sfx/c21_gunshots.py <folder with <cue>-<generation id>.mp3>

Owner, 5 Dec 2026: the A2/A3 takes are "much more intense" than the game's firing sounds; the M4, AK and MP5 should sound like
them, louder and with more reverb. Cues (docs/audio/c21/gunshots.json holds every take's generation id, session and prompt):
G1 M4 open air, G2 M4 narrow street, G3 AK open air, G4 AK street, G5 MP5 open air, G6 MP5 street. Each take keeps its long
tail: leading silence under -45 dBFS removed, cut at the cue's length with a 120 ms fade, then levelled to -22 LUFS with a fast
limiter (0.5 ms attack) holding the crack under -1.5 dBFS. encode_capped keeps the MP3 at or under -1 dBTP. Keys are c21_g<n>-<take>; the
ledger source is elevenlabs-gunshots in assets/sfx/credits.json (entries are only added or refreshed, never dropped). Played
as the player's own shot by src/efc/77-efc-own-shot.js; listen on the #c21 page.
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

PACK = 'realism_fire'
SOURCE = 'elevenlabs-gunshots'
DOCS = encoder.ROOT / 'docs' / 'audio' / 'c21'
TARGET_LUFS, CEILING = -22.0, -1.2
# Takes that needed over 14 dB to reach the target: thin, distant-sounding reports, not the intense close shot asked for
SKIP = {'b4aqqtnVjF2W1M5XSz8Z', 'MQQjDseULckijtXbosEa', 'a2z30W7KUlnKj3knCyCx', '8WktHv6dPccX3vdrRWon'}
CAP = {'G1': 3.2, 'G2': 2.6, 'G3': 3.2, 'G4': 2.6, 'G5': 2.6, 'G6': 2.2}  # seconds kept per cue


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
                f'atrim=0:{cap},afade=t=out:st={max(0.0, cap - 0.12):.3f}:d=0.12')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-ac', '1', '-ar', '48000', '-af', trim,
                        '-c:a', 'pcm_s24le', str(cut)], check=True)
        lufs, peak = measure(cut)
        gain = TARGET_LUFS - lufs  # takes vary by 10 dB; a fast limiter holds the crack under the ceiling instead of the take staying quiet
        lim = 10 ** ((CEILING - 0.3) / 20)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(cut), '-af',
                        f'volume={gain:.2f}dB,alimiter=limit={lim:.4f}:attack=0.5:release=40:level=disabled',
                        '-c:a', 'pcm_s24le', str(dst)], check=True)
    return gain


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder', type=pathlib.Path)
    folder = parser.parse_args().folder
    takes = json.loads((DOCS / 'gunshots.json').read_text(encoding='utf-8'))
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(
        nom='Own-shot gun reports, M4 AK MP5', auteur='ElevenLabs for Escape From Claudov',
        licence='ElevenLabs generated-output terms', url='https://elevenlabs.io/app/flows/gOgAtO1tgojA3S1eBzX4',
        preuve='Owner asked for louder, more intense M4, AK and MP5 shots in the style of the C21 A2/A3 takes on 5 December 2026 '
               '(ElevenLabs credits approved the same day). Generation IDs and prompts in docs/audio/c21/gunshots.json')
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    for old in (encoder.OUT / PACK).glob('c21_g*.mp3'):
        old.unlink()  # a re-run renumbers the takes
    meta['s'] = {k: v for k, v in meta['s'].items() if not re.match(r'c21_g\d', k)}
    counts, entries, rows = {}, [], []
    with tempfile.TemporaryDirectory() as tmp:
        for row in takes:
            cue = row['cue']
            if row['id'] in SKIP:
                continue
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
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys and not (e.get('source') == SOURCE and e['id'] not in keys)] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(DOCS / 'gunshots-levels.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f'{len(rows)} takes encoded into {PACK}')


if __name__ == '__main__':
    main()
